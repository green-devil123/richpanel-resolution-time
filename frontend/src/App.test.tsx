import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from './App';

function renderApp(initialPath: string) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('App routing', () => {
  it('redirects root to schedules page', () => {
    renderApp('/');
    expect(screen.getByText('Schedule Configuration')).toBeInTheDocument();
  });

  it('renders reports page', () => {
    renderApp('/reports');
    expect(screen.getByText('Resolution Time Report')).toBeInTheDocument();
  });
});
