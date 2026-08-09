import { useState, type FormEvent } from 'react';
import { Calculator } from 'lucide-react';
import { ReportResultsTable } from '../components/report/ReportResultsTable';
import { Button } from '../components/ui/Button';
import { Card, CardBody } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { InlineAlert } from '../components/ui/ErrorState';
import { FormField } from '../components/ui/FormField';
import { Input } from '../components/ui/Input';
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
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Resolution Time Report</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Calculate the actual business hours each agent spent on a ticket between its open and
          close time, based on their assigned working schedule — not raw wall-clock duration.
        </p>
      </div>

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:flex-wrap">
            <FormField label="Ticket Start Time" htmlFor="report-start-time" error={fieldErrors.startTime}>
              <Input
                id="report-start-time"
                type="datetime-local"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                invalid={Boolean(fieldErrors.startTime)}
                disabled={mutation.isPending}
                className="sm:w-56"
              />
            </FormField>

            <FormField label="Ticket End Time" htmlFor="report-end-time" error={fieldErrors.endTime}>
              <Input
                id="report-end-time"
                type="datetime-local"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                invalid={Boolean(fieldErrors.endTime)}
                disabled={mutation.isPending}
                className="sm:w-56"
              />
            </FormField>

            <Button
              type="submit"
              loading={mutation.isPending}
              icon={<Calculator className="h-4 w-4" aria-hidden="true" />}
            >
              Calculate
            </Button>
          </form>
        </CardBody>
      </Card>

      {mutation.isError && <InlineAlert message={getApiErrorMessage(mutation.error)} />}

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
