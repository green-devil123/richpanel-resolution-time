import { useState, type FormEvent } from 'react';
import { useAgents, useAssignAgentSchedule } from '../../hooks/useAgents';
import { useCreateSchedule, useUpdateSchedule } from '../../hooks/useSchedules';
import type { Schedule, ScheduleDayPayload } from '../../types/schedule';
import { getApiErrorMessage } from '../../utils/apiError';
import { createDefaultDays, DISPLAY_DAY_ORDER } from '../../utils/dayOfWeek';
import { COMMON_TIMEZONES } from '../../utils/timezones';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { InlineAlert } from '../ui/ErrorState';
import { FormField } from '../ui/FormField';
import { Input } from '../ui/Input';
import { Skeleton } from '../ui/Skeleton';
import { ScheduleDayRow } from './ScheduleDayRow';

interface ScheduleFormProps {
  schedule?: Schedule;
  onSuccess: (message: string) => void;
  onCancel: () => void;
}

export function ScheduleForm({ schedule, onSuccess, onCancel }: ScheduleFormProps) {
  const isEditing = Boolean(schedule);

  const [name, setName] = useState(schedule?.name ?? '');
  const [timezone, setTimezone] = useState(schedule?.timezone ?? 'UTC');
  const [days, setDays] = useState<ScheduleDayPayload[]>(
    () =>
      schedule?.days.map((day) => ({
        dayOfWeek: day.dayOfWeek,
        startTime: day.startTime,
        endTime: day.endTime,
        isWorkingDay: day.isWorkingDay,
      })) ?? createDefaultDays()
  );
  const [selectedAgentIds, setSelectedAgentIds] = useState<Set<number>>(
    () => new Set(schedule?.agents.map((agent) => agent.id) ?? [])
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; timezone?: string }>({});

  const { data: agents = [], isLoading: agentsLoading } = useAgents();
  const createMutation = useCreateSchedule();
  const updateMutation = useUpdateSchedule();
  const assignMutation = useAssignAgentSchedule();

  const isSaving = createMutation.isPending || updateMutation.isPending || assignMutation.isPending;

  function updateDay(dayOfWeek: number, next: ScheduleDayPayload) {
    setDays((prev) => prev.map((day) => (day.dayOfWeek === dayOfWeek ? next : day)));
  }

  function toggleAgent(agentId: number) {
    setSelectedAgentIds((prev) => {
      const next = new Set(prev);
      if (next.has(agentId)) {
        next.delete(agentId);
      } else {
        next.add(agentId);
      }
      return next;
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitError(null);

    const nextFieldErrors: { name?: string; timezone?: string } = {};
    if (!name.trim()) {
      nextFieldErrors.name = 'Schedule name is required';
    }
    if (!timezone.trim()) {
      nextFieldErrors.timezone = 'Timezone is required';
    }
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) {
      return;
    }

    try {
      let scheduleId: number;
      const previousAgentIds = new Set(schedule?.agents.map((agent) => agent.id) ?? []);

      if (schedule) {
        const updated = await updateMutation.mutateAsync({
          id: schedule.id,
          payload: { name: name.trim(), timezone: timezone.trim(), days },
        });
        scheduleId = updated.id;
      } else {
        const created = await createMutation.mutateAsync({
          name: name.trim(),
          timezone: timezone.trim(),
          days,
        });
        scheduleId = created.id;
      }

      const toAssign = [...selectedAgentIds].filter((id) => !previousAgentIds.has(id));
      const toUnassign = [...previousAgentIds].filter((id) => !selectedAgentIds.has(id));

      await Promise.all([
        ...toAssign.map((agentId) => assignMutation.mutateAsync({ agentId, scheduleId })),
        ...toUnassign.map((agentId) => assignMutation.mutateAsync({ agentId, scheduleId: null })),
      ]);

      onSuccess(isEditing ? 'Schedule updated successfully.' : 'Schedule created successfully.');
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="flex flex-col">
        <CardHeader title={isEditing ? 'Edit Schedule' : 'New Schedule'} />

        <CardBody className="flex flex-col gap-6">
          {submitError && <InlineAlert message={submitError} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Schedule Name" htmlFor="schedule-name" error={fieldErrors.name}>
              <Input
                id="schedule-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. India Support"
                invalid={Boolean(fieldErrors.name)}
                disabled={isSaving}
              />
            </FormField>

            <FormField label="Timezone" htmlFor="schedule-timezone" error={fieldErrors.timezone}>
              <Input
                id="schedule-timezone"
                list="timezone-options"
                type="text"
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
                placeholder="e.g. Asia/Kolkata"
                invalid={Boolean(fieldErrors.timezone)}
                disabled={isSaving}
              />
              <datalist id="timezone-options">
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz} />
                ))}
              </datalist>
            </FormField>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Working Hours</h3>
            <p className="mt-0.5 text-sm text-slate-500">Set the hours worked for each day of the week.</p>
            <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-100 px-3">
              {DISPLAY_DAY_ORDER.map((dayOfWeek) => {
                const day = days.find((d) => d.dayOfWeek === dayOfWeek);
                if (!day) return null;
                return (
                  <ScheduleDayRow key={dayOfWeek} day={day} onChange={(next) => updateDay(dayOfWeek, next)} />
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Agent Assignment</h3>
            <p className="mt-0.5 text-sm text-slate-500">Choose which agents follow this schedule.</p>

            {agentsLoading ? (
              <div className="mt-3 flex flex-col gap-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-11 w-full" />
                ))}
              </div>
            ) : agents.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No agents exist yet.</p>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                {agents.map((agent) => {
                  const assignedElsewhere =
                    agent.schedule && agent.schedule.id !== schedule?.id ? agent.schedule.name : null;
                  const checked = selectedAgentIds.has(agent.id);
                  return (
                    <label
                      key={agent.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors duration-150 ${
                        checked ? 'border-indigo-200 bg-indigo-50/60' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAgent(agent.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/40"
                      />
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
                        {agent.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-slate-900">{agent.name}</span>
                        <span className="block truncate text-xs text-slate-400">{agent.email}</span>
                      </span>
                      {assignedElsewhere && (
                        <Badge variant="warning" className="shrink-0">
                          on &quot;{assignedElsewhere}&quot;
                        </Badge>
                      )}
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </CardBody>

        <div className="flex justify-end gap-3 border-t border-slate-100 px-5 py-4">
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={isSaving}>
            Save
          </Button>
        </div>
      </form>
    </Card>
  );
}
