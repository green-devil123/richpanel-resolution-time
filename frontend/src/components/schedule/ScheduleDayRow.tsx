import { DAY_LABELS } from '../../utils/dayOfWeek';
import type { ScheduleDayPayload } from '../../types/schedule';
import { Input } from '../ui/Input';

interface ScheduleDayRowProps {
  day: ScheduleDayPayload;
  onChange: (next: ScheduleDayPayload) => void;
}

export function ScheduleDayRow({ day, onChange }: ScheduleDayRowProps) {
  return (
    <div className="grid grid-cols-2 items-center gap-3 py-2.5 sm:grid-cols-[120px_110px_1fr_1fr]">
      <span className="text-sm font-medium text-slate-700">{DAY_LABELS[day.dayOfWeek]}</span>

      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={day.isWorkingDay}
          onChange={(event) => onChange({ ...day, isWorkingDay: event.target.checked })}
          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/40"
        />
        Working
      </label>

      <Input
        type="time"
        value={day.startTime}
        disabled={!day.isWorkingDay}
        onChange={(event) => onChange({ ...day, startTime: event.target.value })}
        aria-label={`${DAY_LABELS[day.dayOfWeek]} start time`}
      />

      <Input
        type="time"
        value={day.endTime}
        disabled={!day.isWorkingDay}
        onChange={(event) => onChange({ ...day, endTime: event.target.value })}
        aria-label={`${DAY_LABELS[day.dayOfWeek]} end time`}
      />
    </div>
  );
}
