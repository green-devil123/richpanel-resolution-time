import type { Schedule } from '../../types/schedule';
import { summarizeWorkingDays } from '../../utils/scheduleSummary';
import { Button } from '../common/Button';

interface ScheduleListProps {
  schedules: Schedule[];
  onEdit: (schedule: Schedule) => void;
  onDelete: (schedule: Schedule) => void;
}

export function ScheduleList({ schedules, onEdit, onDelete }: ScheduleListProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Schedule Name</th>
            <th className="px-4 py-3">Timezone</th>
            <th className="px-4 py-3">Working Days</th>
            <th className="px-4 py-3">Assigned Agents</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {schedules.map((schedule) => (
            <tr key={schedule.id}>
              <td className="px-4 py-3 font-medium text-slate-900">{schedule.name}</td>
              <td className="px-4 py-3 text-slate-600">{schedule.timezone}</td>
              <td className="px-4 py-3 text-slate-600">{summarizeWorkingDays(schedule.days)}</td>
              <td className="px-4 py-3 text-slate-600">
                {schedule.agents.length === 0 ? (
                  <span className="text-slate-400">None</span>
                ) : (
                  schedule.agents.map((agent) => agent.name).join(', ')
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" onClick={() => onEdit(schedule)}>
                    Edit
                  </Button>
                  <Button variant="danger" onClick={() => onDelete(schedule)}>
                    Delete
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
