import type { ResolutionReport } from '../../types/report';
import { formatIsoForDisplay } from '../../utils/dateTimeInput';
import { formatMinutesAsDuration } from '../../utils/formatDuration';

interface ReportResultsTableProps {
  report: ResolutionReport;
}

export function ReportResultsTable({ report }: ReportResultsTableProps) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-500">
        Showing business hours between{' '}
        <span className="font-medium text-slate-700">{formatIsoForDisplay(report.startTime)}</span> and{' '}
        <span className="font-medium text-slate-700">{formatIsoForDisplay(report.endTime)}</span>
      </p>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Agent</th>
              <th className="px-4 py-3">Schedule</th>
              <th className="px-4 py-3">Business Hours</th>
              <th className="px-4 py-3">Business Minutes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {report.results.map((result) => (
              <tr key={result.agentId}>
                <td className="px-4 py-3 font-medium text-slate-900">{result.agentName}</td>
                <td className="px-4 py-3 text-slate-600">{result.scheduleName}</td>
                <td className="px-4 py-3 text-slate-600">
                  {formatMinutesAsDuration(result.businessMinutes)}
                </td>
                <td className="px-4 py-3 text-slate-400">{result.businessMinutes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
