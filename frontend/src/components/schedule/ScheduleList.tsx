import { useMemo, useState } from 'react';
import { ArrowUpDown, Loader2, Pencil, Search, Trash2, Users } from 'lucide-react';
import type { Schedule } from '../../types/schedule';
import { summarizeWorkingDays } from '../../utils/scheduleSummary';
import { Badge } from '../ui/Badge';
import { Button, iconButtonClasses } from '../ui/Button';
import { CardHeader } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';

interface ScheduleListProps {
  schedules: Schedule[];
  onEdit: (schedule: Schedule) => void;
  onDelete: (schedule: Schedule) => void;
  isRefreshing?: boolean;
}

type SortKey = 'name' | 'timezone' | 'agents';
type SortDirection = 'asc' | 'desc';

function compareSchedules(a: Schedule, b: Schedule, key: SortKey): number {
  if (key === 'agents') return a.agents.length - b.agents.length;
  return a[key].localeCompare(b[key]);
}

export function ScheduleList({ schedules, onEdit, onDelete, isRefreshing = false }: ScheduleListProps) {
  const [search, setSearch] = useState('');
  const [timezoneFilter, setTimezoneFilter] = useState('all');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const timezones = useMemo(
    () => [...new Set(schedules.map((schedule) => schedule.timezone))].sort(),
    [schedules]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return schedules
      .filter((schedule) => timezoneFilter === 'all' || schedule.timezone === timezoneFilter)
      .filter((schedule) => {
        if (!query) return true;
        const haystack = [schedule.name, schedule.timezone, ...schedule.agents.map((agent) => agent.name)]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      })
      .sort((a, b) => compareSchedules(a, b, sortKey) * (sortDirection === 'asc' ? 1 : -1));
  }, [schedules, search, timezoneFilter, sortKey, sortDirection]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  }

  function clearFilters() {
    setSearch('');
    setTimezoneFilter('all');
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            All Schedules
            {isRefreshing && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" aria-hidden="true" />}
          </span>
        }
        description={`${schedules.length} schedule${schedules.length === 1 ? '' : 's'} configured`}
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search schedules or agents"
                aria-label="Search schedules"
                className="pl-8 sm:w-56"
              />
            </div>
            <Select
              value={timezoneFilter}
              onChange={(event) => setTimezoneFilter(event.target.value)}
              aria-label="Filter by timezone"
              className="sm:w-44"
            >
              <option value="all">All timezones</option>
              {timezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </div>
        }
      />

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-900">No schedules match your filters</p>
          <p className="text-sm text-slate-500">Try adjusting your search or timezone filter.</p>
          <Button variant="secondary" size="sm" className="mt-2" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-2.5 py-3 font-medium sm:px-5">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 transition-colors hover:text-slate-900"
                  >
                    Schedule Name
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-2.5 py-3 font-medium sm:px-5">
                  <button
                    type="button"
                    onClick={() => toggleSort('timezone')}
                    className="inline-flex items-center gap-1 transition-colors hover:text-slate-900"
                  >
                    Timezone
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="hidden px-5 py-3 font-medium sm:table-cell">Working Days</th>
                <th className="hidden px-5 py-3 font-medium sm:table-cell">
                  <button
                    type="button"
                    onClick={() => toggleSort('agents')}
                    className="inline-flex items-center gap-1 transition-colors hover:text-slate-900"
                  >
                    Assigned Agents
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-2 py-3 text-right font-medium sm:px-5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((schedule) => (
                <tr key={schedule.id} className="transition-colors hover:bg-slate-50/80">
                  <td className="px-2.5 py-3.5 font-medium text-slate-900 sm:px-5">{schedule.name}</td>
                  <td className="px-2.5 py-3.5 sm:px-5">
                    <Badge variant="brand" className="whitespace-nowrap">
                      {schedule.timezone}
                    </Badge>
                  </td>
                  <td className="hidden px-5 py-3.5 text-slate-600 sm:table-cell">
                    {summarizeWorkingDays(schedule.days)}
                  </td>
                  <td className="hidden px-5 py-3.5 text-slate-600 sm:table-cell">
                    {schedule.agents.length === 0 ? (
                      <Badge variant="neutral">Unassigned</Badge>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span className="truncate">{schedule.agents.map((agent) => agent.name).join(', ')}</span>
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-3.5 sm:px-5">
                    <div className="flex justify-end gap-0.5 sm:gap-1">
                      <Tooltip label="Edit schedule">
                        <button
                          type="button"
                          onClick={() => onEdit(schedule)}
                          className={iconButtonClasses}
                          aria-label="Edit"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </Tooltip>
                      <Tooltip label="Delete schedule">
                        <button
                          type="button"
                          onClick={() => onDelete(schedule)}
                          className={`${iconButtonClasses} hover:bg-red-50 hover:text-red-600`}
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </Tooltip>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
