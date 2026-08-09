import { Clock } from 'lucide-react';
import type { ResolutionReport } from '../../types/report';
import { formatIsoForDisplay } from '../../utils/dateTimeInput';
import { formatMinutesAsDuration } from '../../utils/formatDuration';
import { Badge } from '../ui/Badge';
import { CardHeader } from '../ui/Card';

interface ReportResultsTableProps {
  report: ResolutionReport;
}

export function ReportResultsTable({ report }: ReportResultsTableProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <CardHeader
        title="Results"
        description={
          <span className="inline-flex flex-wrap items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            Business hours between{' '}
            <span className="font-medium text-slate-700">{formatIsoForDisplay(report.startTime)}</span> and{' '}
            <span className="font-medium text-slate-700">{formatIsoForDisplay(report.endTime)}</span>
          </span>
        }
      />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Agent</th>
              <th className="px-5 py-3 font-medium">Schedule</th>
              <th className="px-5 py-3 font-medium">Business Hours</th>
              <th className="px-5 py-3 font-medium">Business Minutes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {report.results.map((result) => (
              <tr key={result.agentId} className="transition-colors hover:bg-slate-50/80">
                <td className="px-5 py-3.5 font-medium text-slate-900">{result.agentName}</td>
                <td className="px-5 py-3.5">
                  <Badge variant="brand">{result.scheduleName}</Badge>
                </td>
                <td className="px-5 py-3.5 font-medium text-slate-700">
                  {formatMinutesAsDuration(result.businessMinutes)}
                </td>
                <td className="px-5 py-3.5 text-slate-400">{result.businessMinutes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
