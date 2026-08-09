import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResolutionReport } from '../types/report';
import { ResolutionTimeReportPage } from './ResolutionTimeReportPage';

vi.mock('../services/reportsApi');

import * as reportsApi from '../services/reportsApi';

const mockedCalculate = vi.mocked(reportsApi.calculateResolutionTime);

const sampleReport: ResolutionReport = {
  startTime: '2024-01-01T00:00:00.000Z',
  endTime: '2024-01-05T00:00:00.000Z',
  results: [
    {
      agentId: 1,
      agentName: 'Alice',
      scheduleName: 'India Support',
      businessMinutes: 1170,
      businessHours: 19.5,
    },
  ],
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ResolutionTimeReportPage />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('ResolutionTimeReportPage', () => {
  it('shows a validation error when submitting without dates', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Calculate' }));

    expect(await screen.findByText('Ticket start time is required')).toBeInTheDocument();
    expect(screen.getByText('Ticket end time is required')).toBeInTheDocument();
    expect(mockedCalculate).not.toHaveBeenCalled();
  });

  it('shows a validation error when end time is before start time', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Ticket Start Time'), '2024-01-05T09:00');
    await user.type(screen.getByLabelText('Ticket End Time'), '2024-01-01T09:00');
    await user.click(screen.getByRole('button', { name: 'Calculate' }));

    expect(await screen.findByText('End time must be after start time')).toBeInTheDocument();
    expect(mockedCalculate).not.toHaveBeenCalled();
  });

  it('calculates and renders the resolution report on submit', async () => {
    const user = userEvent.setup();
    mockedCalculate.mockResolvedValue(sampleReport);
    renderPage();

    await user.type(screen.getByLabelText('Ticket Start Time'), '2024-01-01T00:00');
    await user.type(screen.getByLabelText('Ticket End Time'), '2024-01-05T00:00');
    await user.click(screen.getByRole('button', { name: 'Calculate' }));

    await waitFor(() => expect(mockedCalculate).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('India Support')).toBeInTheDocument();
    expect(screen.getByText('19h 30m')).toBeInTheDocument();
  });

  it('shows an empty state when no agents have an assigned schedule', async () => {
    const user = userEvent.setup();
    mockedCalculate.mockResolvedValue({ ...sampleReport, results: [] });
    renderPage();

    await user.type(screen.getByLabelText('Ticket Start Time'), '2024-01-01T00:00');
    await user.type(screen.getByLabelText('Ticket End Time'), '2024-01-05T00:00');
    await user.click(screen.getByRole('button', { name: 'Calculate' }));

    expect(await screen.findByText('No results')).toBeInTheDocument();
  });

  it('shows an error banner when the API call fails', async () => {
    const user = userEvent.setup();
    mockedCalculate.mockRejectedValue(new Error('Network error'));
    renderPage();

    await user.type(screen.getByLabelText('Ticket Start Time'), '2024-01-01T00:00');
    await user.type(screen.getByLabelText('Ticket End Time'), '2024-01-05T00:00');
    await user.click(screen.getByRole('button', { name: 'Calculate' }));

    expect(await screen.findByText('Network error')).toBeInTheDocument();
  });
});
