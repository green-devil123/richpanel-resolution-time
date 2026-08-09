import { useEffect, useState } from 'react';
import { DeleteScheduleDialog } from '../components/schedule/DeleteScheduleDialog';
import { ScheduleForm } from '../components/schedule/ScheduleForm';
import { ScheduleList } from '../components/schedule/ScheduleList';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Spinner } from '../components/common/Spinner';
import { SuccessBanner } from '../components/common/SuccessBanner';
import { useSchedules } from '../hooks/useSchedules';
import type { Schedule } from '../types/schedule';
import { getApiErrorMessage } from '../utils/apiError';

type ViewMode = { kind: 'list' } | { kind: 'create' } | { kind: 'edit'; schedule: Schedule };

export function ScheduleConfigurationPage() {
  const { data: schedules, isLoading, isError, error } = useSchedules();
  const [view, setView] = useState<ViewMode>({ kind: 'list' });
  const [scheduleToDelete, setScheduleToDelete] = useState<Schedule | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  function handleSuccess(message: string) {
    setFeedback(message);
    setView({ kind: 'list' });
    setScheduleToDelete(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Schedule Configuration</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage agent working schedules, timezones, and assignments.
          </p>
        </div>
        {view.kind === 'list' && (
          <Button onClick={() => setView({ kind: 'create' })}>+ New Schedule</Button>
        )}
      </div>

      {feedback && <SuccessBanner message={feedback} />}

      {view.kind === 'create' && (
        <ScheduleForm onSuccess={handleSuccess} onCancel={() => setView({ kind: 'list' })} />
      )}

      {view.kind === 'edit' && (
        <ScheduleForm
          schedule={view.schedule}
          onSuccess={handleSuccess}
          onCancel={() => setView({ kind: 'list' })}
        />
      )}

      {view.kind === 'list' && (
        <>
          {isLoading && <Spinner label="Loading schedules..." />}
          {isError && <ErrorBanner message={getApiErrorMessage(error)} />}
          {!isLoading && !isError && schedules && schedules.length === 0 && (
            <EmptyState
              title="No schedules yet"
              description="Create your first schedule to start assigning agents."
              action={<Button onClick={() => setView({ kind: 'create' })}>+ New Schedule</Button>}
            />
          )}
          {!isLoading && !isError && schedules && schedules.length > 0 && (
            <ScheduleList
              schedules={schedules}
              onEdit={(schedule) => setView({ kind: 'edit', schedule })}
              onDelete={(schedule) => setScheduleToDelete(schedule)}
            />
          )}
        </>
      )}

      {scheduleToDelete && (
        <DeleteScheduleDialog
          schedule={scheduleToDelete}
          onSuccess={handleSuccess}
          onClose={() => setScheduleToDelete(null)}
        />
      )}
    </div>
  );
}
