import * as React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useDriverProfileSummaries } from '@/hooks/useDriverProfile';
import { useTeamProfileSummaries } from '@/hooks/useTeamProfile';
import Drivers from '@/pages/Drivers';
import Teams from '@/pages/Teams';
import { drivers2024, teams2025 } from '@/data/wecData';

let mockSupabase: unknown = null;

jest.mock('react-router-dom', () => ({
  __esModule: true,
  Link: ({
    to,
    children,
    ...props
  }: {
    to: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useSearchParams: () => [new URLSearchParams(), jest.fn()],
}));

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));

jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/integrations/supabase/client', () => ({
  __esModule: true,
  get supabase() {
    return mockSupabase;
  },
}));

type MockQueryCall = {
  table: string;
  selectColumns: string;
  method: 'in' | 'eq';
  column: string;
  value: unknown;
};

function createSupabaseMock(
  responses: Record<string, Record<string, unknown>[]>,
) {
  const calls: MockQueryCall[] = [];

  const mockClient = {
    from: jest.fn((table: string) => ({
      select: jest.fn((selectColumns: string) => ({
        in: jest.fn(async (column: string, values: string[]) => {
          calls.push({ table, selectColumns, method: 'in', column, value: values });
          const rows = (responses[table] ?? []).filter((row) =>
            values.includes(String(row[column])),
          );
          return { data: rows, error: null };
        }),
        eq: jest.fn((column: string, value: string) => ({
          maybeSingle: jest.fn(async () => {
            calls.push({ table, selectColumns, method: 'eq', column, value });
            const row =
              (responses[table] ?? []).find((r) => r[column] === value) ?? null;
            return { data: row, error: null };
          }),
        })),
      })),
    })),
  };

  return { mockClient, calls };
}

function setMockSupabase(client: unknown) {
  mockSupabase = client;
}

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

function renderWithProviders(
  ui: React.ReactElement,
  queryClient: QueryClient = createTestQueryClient(),
) {
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
    ),
  };
}

describe('Batch profile summary hooks', () => {
  afterEach(() => {
    setMockSupabase(null);
    jest.clearAllMocks();
  });

  it('skips Supabase queries when the input list is empty', async () => {
    const { mockClient, calls } = createSupabaseMock({});
    setMockSupabase(mockClient);

    const Probe = () => {
      const { data, fetchStatus } = useDriverProfileSummaries([]);
      return (
        <div>
          <span data-testid="fetch-status">{fetchStatus}</span>
          <span data-testid="has-data">{data ? 'yes' : 'no'}</span>
        </div>
      );
    };

    renderWithProviders(<Probe />);

    await waitFor(() => {
      expect(screen.getByTestId('fetch-status')).toHaveTextContent('idle');
    });
    expect(calls).toHaveLength(0);
    expect(mockClient.from).not.toHaveBeenCalled();
  });

  it('skips Supabase queries gracefully when supabase client is null', async () => {
    setMockSupabase(null);

    const Probe = () => {
      const { data, fetchStatus } = useTeamProfileSummaries(['Ferrari AF Corse']);
      return (
        <div>
          <span data-testid="fetch-status">{fetchStatus}</span>
          <span data-testid="has-data">{data ? 'yes' : 'no'}</span>
        </div>
      );
    };

    renderWithProviders(<Probe />);

    await waitFor(() => {
      expect(screen.getByTestId('fetch-status')).toHaveTextContent('idle');
    });
    expect(screen.getByTestId('has-data')).toHaveTextContent('no');
  });

  it('deduplicates and sorts names, shares cache entries, and maps missing rows gracefully', async () => {
    const { mockClient, calls } = createSupabaseMock({
      driver_profiles: [
        { full_name: 'Nicklas Nielsen', nationality_code: 'DK', total_wec_starts: 42 },
      ],
    });
    setMockSupabase(mockClient);

    const queryClient = createTestQueryClient();

    const Probe = ({ names }: { names: string[] }) => {
      const { data } = useDriverProfileSummaries(names);
      return (
        <div>
          <span data-testid="nielsen-starts">
            {data?.['Nicklas Nielsen']?.total_wec_starts ?? 'none'}
          </span>
          <span data-testid="missing-driver">
            {data?.['Missing Driver'] ? 'found' : 'missing'}
          </span>
        </div>
      );
    };

    const { rerender } = renderWithProviders(
      <Probe names={['Nicklas Nielsen', 'Missing Driver', 'Nicklas Nielsen', '']} />,
      queryClient,
    );

    await waitFor(() => {
      expect(screen.getByTestId('nielsen-starts')).toHaveTextContent('42');
    });
    expect(screen.getByTestId('missing-driver')).toHaveTextContent('missing');
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual({
      table: 'driver_profiles',
      selectColumns: 'full_name,nationality_code,total_wec_starts',
      method: 'in',
      column: 'full_name',
      value: ['Missing Driver', 'Nicklas Nielsen'],
    });

    // Reordering/duplicating the same names should reuse the cached query
    rerender(
      <QueryClientProvider client={queryClient}>
        <Probe names={['Missing Driver', 'Nicklas Nielsen', 'Missing Driver']} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('nielsen-starts')).toHaveTextContent('42');
    });
    expect(calls).toHaveLength(1);
  });
});

describe('Drivers listing page batch loading and card stability', () => {
  afterEach(() => {
    setMockSupabase(null);
    jest.clearAllMocks();
  });

  it('issues 1 column-scoped batch query, handles missing rows, and preserves mounted cards during search', async () => {
    const firstHypercar = drivers2024.find((d) => d.class === 'HYPERCAR')!;
    const secondHypercar = drivers2024.find(
      (d) => d.class === 'HYPERCAR' && d.id !== firstHypercar.id,
    )!;

    const { mockClient, calls } = createSupabaseMock({
      driver_profiles: [
        {
          full_name: firstHypercar.name,
          nationality_code: 'IT',
          total_wec_starts: 37,
        },
      ],
    });
    setMockSupabase(mockClient);

    renderWithProviders(<Drivers />);

    await waitFor(() => {
      expect(screen.getByText('37 WEC starts')).toBeInTheDocument();
    });

    // Exactly 1 batch query, 0 per-card .eq() queries, no bio/career_highlights
    expect(calls).toHaveLength(1);
    expect(calls[0].table).toBe('driver_profiles');
    expect(calls[0].method).toBe('in');
    expect(calls[0].selectColumns).toBe('full_name,nationality_code,total_wec_starts');
    expect(calls[0].selectColumns).not.toContain('*');
    expect(calls[0].selectColumns).not.toContain('bio');
    expect(calls[0].selectColumns).not.toContain('career_highlights');

    // Missing profile row renders driver card with fallback flag and without WEC starts
    expect(screen.getByText(secondHypercar.name)).toBeInTheDocument();

    // Capture the DOM link element before typing into search
    const cardLinkBefore = screen
      .getByText(firstHypercar.name)
      .closest('a');
    expect(cardLinkBefore).not.toBeNull();

    const searchInput = screen.getByPlaceholderText(
      'Search drivers, teams, car numbers...',
    );
    fireEvent.change(searchInput, {
      target: { value: firstHypercar.name.split(' ')[0] },
    });

    const cardLinkAfter = screen
      .getByText(firstHypercar.name)
      .closest('a');

    // Card must not unmount when searchQuery updates, and 0 extra requests should fire
    expect(cardLinkAfter).toBe(cardLinkBefore);
    expect(calls).toHaveLength(1);
  });
});

describe('Teams listing page batch loading and card stability', () => {
  afterEach(() => {
    setMockSupabase(null);
    jest.clearAllMocks();
  });

  it('issues 1 column-scoped batch query and preserves mounted cards during search', async () => {
    const firstHypercarTeam = teams2025.find((t) => t.class === 'HYPERCAR')!;
    const secondHypercarTeam = teams2025.find(
      (t) => t.class === 'HYPERCAR' && t.name !== firstHypercarTeam.name,
    )!;

    const { mockClient, calls } = createSupabaseMock({
      team_profiles: [
        {
          team_name: secondHypercarTeam.name,
          founded_year: 1995,
          headquarters: 'Maranello, Italy',
        },
      ],
    });
    setMockSupabase(mockClient);

    renderWithProviders(<Teams />);

    await waitFor(() => {
      expect(screen.getAllByText('Est. 1995').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Maranello, Italy').length).toBeGreaterThan(0);
    });

    // Exactly 1 batch query, 0 per-card .eq() queries, no bio/career_highlights
    expect(calls).toHaveLength(1);
    expect(calls[0].table).toBe('team_profiles');
    expect(calls[0].method).toBe('in');
    expect(calls[0].selectColumns).toBe('team_name,founded_year,headquarters');
    expect(calls[0].selectColumns).not.toContain('*');
    expect(calls[0].selectColumns).not.toContain('bio');
    expect(calls[0].selectColumns).not.toContain('career_highlights');

    // Missing profile row still renders the team card gracefully
    expect(screen.getAllByText(firstHypercarTeam.name).length).toBeGreaterThan(0);

    // Filtering out the first team shifts the second team's array index;
    // with key={team.id}, the second team's card DOM node must remain mounted.
    const secondCardBefore = document.querySelector(
      `a[href="/teams/${secondHypercarTeam.id}"]`,
    );
    expect(secondCardBefore).not.toBeNull();

    const searchInput = screen.getByPlaceholderText(
      'Search teams, manufacturers, car numbers...',
    );
    fireEvent.change(searchInput, {
      target: { value: secondHypercarTeam.name },
    });

    const secondCardAfter = document.querySelector(
      `a[href="/teams/${secondHypercarTeam.id}"]`,
    );

    expect(secondCardAfter).toBe(secondCardBefore);
    expect(calls).toHaveLength(1);
  });
});
