import { useState, type FormEvent } from 'react';
import { ReportResultsTable } from '../components/report/ReportResultsTable';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { FormField } from '../components/common/FormField';
import { useCalculateResolutionTime } from '../hooks/useResolutionReport';
import { datetimeLocalToIso } from '../utils/dateTimeInput';
import { getApiErrorMessage } from '../utils/apiError';

interface FieldErrors {
  startTime?: string;
  endTime?: string;
}

export function ResolutionTimeReportPage() {
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const mutation = useCalculateResolutionTime();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const errors: FieldErrors = {};
    const startIso = datetimeLocalToIso(startTime);
    const endIso = datetimeLocalToIso(endTime);

    if (!startIso) {
      errors.startTime = 'Ticket start time is required';
    }
    if (!endIso) {
      errors.endTime = 'Ticket end time is required';
    }
    if (startIso && endIso && new Date(endIso) <= new Date(startIso)) {
      errors.endTime = 'End time must be after start time';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0 || !startIso || !endIso) {
      return;
    }

    mutation.mutate({ startTime: startIso, endTime: endIso });
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Resolution Time Report</h1>
        <p className="mt-1 text-sm text-slate-500">
          Calculate the actual business hours each agent spent on a ticket between its open and
          close time, based on their assigned working schedule — not raw wall-clock duration.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6 sm:flex-row sm:items-end"
      >
        <FormField label="Ticket Start Time" htmlFor="report-start-time" error={fieldErrors.startTime}>
          <input
            id="report-start-time"
            type="datetime-local"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm sm:w-56"
          />
        </FormField>

        <FormField label="Ticket End Time" htmlFor="report-end-time" error={fieldErrors.endTime}>
          <input
            id="report-end-time"
            type="datetime-local"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm sm:w-56"
          />
        </FormField>

        <Button type="submit" loading={mutation.isPending}>
          Calculate
        </Button>
      </form>

      {mutation.isError && <ErrorBanner message={getApiErrorMessage(mutation.error)} />}

      {mutation.isSuccess &&
        (mutation.data.results.length === 0 ? (
          <EmptyState
            title="No results"
            description="No agents currently have a schedule assigned, so no business hours could be calculated."
          />
        ) : (
          <ReportResultsTable report={mutation.data} />
        ))}
    </div>
  );
}
