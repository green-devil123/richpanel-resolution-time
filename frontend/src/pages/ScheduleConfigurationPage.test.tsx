import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Agent } from '../types/agent';
import type { Schedule } from '../types/schedule';
import { ToastProvider } from '../components/ui/Toast';
import { ScheduleConfigurationPage } from './ScheduleConfigurationPage';

vi.mock('../services/schedulesApi');
vi.mock('../services/agentsApi');

import * as agentsApi from '../services/agentsApi';
import * as schedulesApi from '../services/schedulesApi';

const mockedFetchSchedules = vi.mocked(schedulesApi.fetchSchedules);
const mockedCreateSchedule = vi.mocked(schedulesApi.createSchedule);
const mockedDeleteSchedule = vi.mocked(schedulesApi.deleteSchedule);
const mockedFetchAgents = vi.mocked(agentsApi.fetchAgents);

function standardDays() {
  return [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    return {
      id: dayOfWeek + 1,
      dayOfWeek,
      startTime: isWeekday ? '09:00' : '00:00',
      endTime: isWeekday ? '18:00' : '00:00',
      isWorkingDay: isWeekday,
    };
  });
}

const sampleSchedule: Schedule = {
  id: 1,
  name: 'India Support',
  timezone: 'Asia/Kolkata',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  days: standardDays(),
  agents: [{ id: 1, name: 'Alice', email: 'alice@example.com' }],
};

const sampleAgents: Agent[] = [
  {
    id: 1,
    name: 'Alice',
    email: 'alice@example.com',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    schedule: { id: 1, name: 'India Support', timezone: 'Asia/Kolkata' },
  },
  {
    id: 2,
    name: 'Bob',
    email: 'bob@example.com',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    schedule: null,
  },
];

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ScheduleConfigurationPage />
      </ToastProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  mockedFetchAgents.mockResolvedValue(sampleAgents);
});

describe('ScheduleConfigurationPage', () => {
  it('shows an empty state when there are no schedules', async () => {
    mockedFetchSchedules.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText('No schedules yet')).toBeInTheDocument();
  });

  it('renders a list of schedules with their working-day summary and assigned agents', async () => {
    mockedFetchSchedules.mockResolvedValue([sampleSchedule]);
    renderPage();

    const row = (await screen.findByText('India Support')).closest('tr');
    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getByText('Asia/Kolkata')).toBeInTheDocument();
    expect(within(row as HTMLElement).getByText(/Mon-Fri 09:00-18:00/)).toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('creates a new schedule via the form and shows success feedback', async () => {
    const user = userEvent.setup();
    mockedFetchSchedules.mockResolvedValue([]);
    mockedCreateSchedule.mockResolvedValue({ ...sampleSchedule, id: 2, name: 'US Support' });

    renderPage();

    await user.click(await screen.findByRole('button', { name: 'New Schedule' }));

    await user.type(screen.getByLabelText('Schedule Name'), 'US Support');
    const timezoneInput = screen.getByLabelText('Timezone');
    await user.clear(timezoneInput);
    await user.type(timezoneInput, 'America/New_York');

    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(mockedCreateSchedule).toHaveBeenCalledTimes(1));
    expect(mockedCreateSchedule).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'US Support', timezone: 'America/New_York' })
    );
    expect(await screen.findByText('Schedule created successfully.')).toBeInTheDocument();
  });

  it('shows a validation error when saving without a name', async () => {
    const user = userEvent.setup();
    mockedFetchSchedules.mockResolvedValue([]);
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'New Schedule' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Schedule name is required')).toBeInTheDocument();
    expect(mockedCreateSchedule).not.toHaveBeenCalled();
  });

  it('deletes a schedule after confirming in the dialog', async () => {
    const user = userEvent.setup();
    mockedFetchSchedules.mockResolvedValue([sampleSchedule]);
    mockedDeleteSchedule.mockResolvedValue(undefined);

    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Delete' }));

    const dialog = await screen.findByRole('dialog', { name: 'Delete Schedule' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(mockedDeleteSchedule).toHaveBeenCalledWith(1));
    expect(await screen.findByText(/deleted successfully/)).toBeInTheDocument();
  });
});
