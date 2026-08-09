import { useState } from 'react';
import type { Schedule } from '../../types/schedule';
import { getApiErrorMessage } from '../../utils/apiError';
import { Button } from '../ui/Button';
import { InlineAlert } from '../ui/ErrorState';
import { Modal } from '../ui/Modal';
import { useDeleteSchedule } from '../../hooks/useSchedules';

interface DeleteScheduleDialogProps {
  schedule: Schedule;
  onSuccess: (message: string) => void;
  onClose: () => void;
}

export function DeleteScheduleDialog({ schedule, onSuccess, onClose }: DeleteScheduleDialogProps) {
  const deleteMutation = useDeleteSchedule();
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    setError(null);
    try {
      await deleteMutation.mutateAsync(schedule.id);
      onSuccess(`Schedule "${schedule.name}" deleted successfully.`);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  return (
    <Modal title="Delete Schedule" onClose={onClose}>
      <div className="flex flex-col gap-4">
        {error && <InlineAlert message={error} />}
        <p className="text-sm text-slate-600">
          Are you sure you want to delete <strong className="font-medium text-slate-900">{schedule.name}</strong>?
          This will unassign it from{' '}
          {schedule.agents.length === 0
            ? 'no agents'
            : `${schedule.agents.length} agent${schedule.agents.length === 1 ? '' : 's'}`}
          . This action cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose} disabled={deleteMutation.isPending}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirm} loading={deleteMutation.isPending}>
            Delete
          </Button>
        </div>
      </div>
    </Modal>
  );
}
