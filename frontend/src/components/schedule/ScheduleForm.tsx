import { useState, type FormEvent } from 'react';
import { useAgents, useAssignAgentSchedule } from '../../hooks/useAgents';
import { useCreateSchedule, useUpdateSchedule } from '../../hooks/useSchedules';
import type { Schedule, ScheduleDayPayload } from '../../types/schedule';
import { getApiErrorMessage } from '../../utils/apiError';
import { createDefaultDays, DISPLAY_DAY_ORDER } from '../../utils/dayOfWeek';
import { COMMON_TIMEZONES } from '../../utils/timezones';
import { Button } from '../common/Button';
import { ErrorBanner } from '../common/ErrorBanner';
import { FormField } from '../common/FormField';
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-slate-900">
        {isEditing ? 'Edit Schedule' : 'New Schedule'}
      </h2>

      {submitError && <ErrorBanner message={submitError} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Schedule Name" htmlFor="schedule-name" error={fieldErrors.name}>
          <input
            id="schedule-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. India Support"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </FormField>

        <FormField label="Timezone" htmlFor="schedule-timezone" error={fieldErrors.timezone}>
          <input
            id="schedule-timezone"
            list="timezone-options"
            type="text"
            value={timezone}
            onChange={(event) => setTimezone(event.target.value)}
            placeholder="e.g. Asia/Kolkata"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <datalist id="timezone-options">
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz} />
            ))}
          </datalist>
        </FormField>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-700">Working Hours</h3>
        <div className="mt-2 divide-y divide-slate-100">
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
        <h3 className="text-sm font-semibold text-slate-700">Agent Assignment</h3>
        {agentsLoading ? (
          <p className="mt-2 text-sm text-slate-500">Loading agents...</p>
        ) : agents.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No agents exist yet.</p>
        ) : (
          <div className="mt-2 flex flex-col gap-2">
            {agents.map((agent) => {
              const assignedElsewhere =
                agent.schedule && agent.schedule.id !== schedule?.id ? agent.schedule.name : null;
              return (
                <label key={agent.id} className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={selectedAgentIds.has(agent.id)}
                    onChange={() => toggleAgent(agent.id)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  <span>
                    {agent.name}{' '}
                    <span className="text-slate-400">({agent.email})</span>
                    {assignedElsewhere && (
                      <span className="ml-2 text-xs text-amber-600">
                        currently on &quot;{assignedElsewhere}&quot; — checking will move them here
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={isSaving}>
          Save
        </Button>
      </div>
    </form>
  );
}
