import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { useActiveSeasonId, useRaces } from '@/hooks/useWecData';

jest.mock('@/integrations/supabase/client', () => ({
  supabase: null,
}));

const Probe = () => {
  const { seasonId, loading: seasonLoading } = useActiveSeasonId();
  const { data: races, loading: racesLoading } = useRaces(seasonId);
  return (
    <div>
      <span data-testid="season-loading">{String(seasonLoading)}</span>
      <span data-testid="season-id">{String(seasonId)}</span>
      <span data-testid="races-loading">{String(racesLoading)}</span>
      <span data-testid="races-count">{races.length}</span>
    </div>
  );
};

describe('useWecData hooks when supabase is null', () => {
  it('settles loading state without throwing and returns empty races', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <Probe />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('season-loading')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('season-id')).toHaveTextContent('null');
    expect(screen.getByTestId('races-loading')).toHaveTextContent('false');
    expect(screen.getByTestId('races-count')).toHaveTextContent('0');
  });
});
