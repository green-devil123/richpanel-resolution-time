import { useState } from 'react';
import { Plus } from 'lucide-react';
import { DeleteScheduleDialog } from '../components/schedule/DeleteScheduleDialog';
import { ScheduleForm } from '../components/schedule/ScheduleForm';
import { ScheduleList } from '../components/schedule/ScheduleList';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { SkeletonTable } from '../components/ui/Skeleton';
import { useSchedules } from '../hooks/useSchedules';
import { useToast } from '../hooks/useToast';
import type { Schedule } from '../types/schedule';
import { getApiErrorMessage } from '../utils/apiError';

type ViewMode = { kind: 'list' } | { kind: 'create' } | { kind: 'edit'; schedule: Schedule };

export function ScheduleConfigurationPage() {
  const { data: schedules, isLoading, isError, error, refetch, isFetching } = useSchedules();
  const [view, setView] = useState<ViewMode>({ kind: 'list' });
  const [scheduleToDelete, setScheduleToDelete] = useState<Schedule | null>(null);
  const { showToast } = useToast();

  function handleSuccess(message: string) {
    showToast(message, 'success');
    setView({ kind: 'list' });
    setScheduleToDelete(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Schedule Configuration</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage agent working schedules, timezones, and assignments.
          </p>
        </div>
        {view.kind === 'list' && (
          <Button
            onClick={() => setView({ kind: 'create' })}
            icon={<Plus className="h-4 w-4" aria-hidden="true" />}
            className="self-start sm:self-auto"
          >
            New Schedule
          </Button>
        )}
      </div>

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
          {isLoading && <SkeletonTable rows={4} columns={5} />}
          {isError && <ErrorState description={getApiErrorMessage(error)} onRetry={() => refetch()} />}
          {!isLoading && !isError && schedules && schedules.length === 0 && (
            <EmptyState
              title="No schedules yet"
              description="Create your first schedule to start assigning agents."
              action={
                <Button onClick={() => setView({ kind: 'create' })} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
                  New Schedule
                </Button>
              }
            />
          )}
          {!isLoading && !isError && schedules && schedules.length > 0 && (
            <ScheduleList
              schedules={schedules}
              isRefreshing={isFetching}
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
