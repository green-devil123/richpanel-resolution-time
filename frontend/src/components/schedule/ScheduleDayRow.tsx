import { DAY_LABELS } from '../../utils/dayOfWeek';
import type { ScheduleDayPayload } from '../../types/schedule';

interface ScheduleDayRowProps {
  day: ScheduleDayPayload;
  onChange: (next: ScheduleDayPayload) => void;
}

export function ScheduleDayRow({ day, onChange }: ScheduleDayRowProps) {
  return (
    <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 py-2 sm:grid-cols-[140px_auto_1fr_1fr]">
      <span className="text-sm font-medium text-slate-700">{DAY_LABELS[day.dayOfWeek]}</span>

      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={day.isWorkingDay}
          onChange={(event) => onChange({ ...day, isWorkingDay: event.target.checked })}
          className="h-4 w-4 rounded border-slate-300"
        />
        Working
      </label>

      <input
        type="time"
        value={day.startTime}
        disabled={!day.isWorkingDay}
        onChange={(event) => onChange({ ...day, startTime: event.target.value })}
        aria-label={`${DAY_LABELS[day.dayOfWeek]} start time`}
        className="w-full rounded-md border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100 disabled:text-slate-400"
      />

      <input
        type="time"
        value={day.endTime}
        disabled={!day.isWorkingDay}
        onChange={(event) => onChange({ ...day, endTime: event.target.value })}
        aria-label={`${DAY_LABELS[day.dayOfWeek]} end time`}
        className="w-full rounded-md border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100 disabled:text-slate-400"
      />
    </div>
  );
}
