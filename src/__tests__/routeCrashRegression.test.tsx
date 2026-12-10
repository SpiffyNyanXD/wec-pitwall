import { TextEncoder, TextDecoder } from 'util';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from '@/contexts/AuthContext';
import { races2026, drivers2024 } from '@/data/wecData';

Object.assign(globalThis, { TextEncoder, TextDecoder });

jest.mock('@/integrations/supabase/client', () => ({
  supabase: null,
}));

type RouterModule = typeof import('react-router-dom');
type RaceProfileComponent = typeof import('@/pages/RaceProfile').default;
type DriverProfileComponent = typeof import('@/pages/DriverProfile').default;
type NotFoundComponent = typeof import('@/pages/NotFound').default;
type ErrorFallbackComponent = typeof import('@/components/ErrorFallback').default;

let MemoryRouter: RouterModule['MemoryRouter'];
let Route: RouterModule['Route'];
let Routes: RouterModule['Routes'];
let RaceProfile: RaceProfileComponent;
let DriverProfile: DriverProfileComponent;
let NotFound: NotFoundComponent;
let ErrorFallback: ErrorFallbackComponent;

beforeAll(async () => {
  const router = await import('react-router-dom');
  MemoryRouter = router.MemoryRouter;
  Route = router.Route;
  Routes = router.Routes;

  RaceProfile = (await import('@/pages/RaceProfile')).default;
  DriverProfile = (await import('@/pages/DriverProfile')).default;
  NotFound = (await import('@/pages/NotFound')).default;
  ErrorFallback = (await import('@/components/ErrorFallback')).default;
});

function renderWithProviders(ui: React.ReactElement, initialEntries: string[] = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <HelmetProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </AuthProvider>
      </HelmetProvider>
    </QueryClientProvider>
  );
}

describe('Route crash regression tests', () => {
  beforeEach(() => {
    document.title = '';
  });

  it('renders RaceProfile cleanly for a valid race ID', () => {
    const validRace = races2026[0];
    renderWithProviders(
      <Routes>
        <Route path="/race/:id" element={<RaceProfile />} />
      </Routes>,
      [`/race/${validRace.id}`]
    );

    expect(screen.getByRole('heading', { name: validRace.name })).toBeInTheDocument();
    expect(screen.getByText(validRace.circuit)).toBeInTheDocument();
    expect(document.title).toBe(`${validRace.name} | Races | WEC Pitwall`);
  });

  it('renders NotFound fallback for an unknown race ID', () => {
    renderWithProviders(
      <Routes>
        <Route path="/race/:id" element={<RaceProfile />} />
      </Routes>,
      ['/race/nonexistent-race-id']
    );

    expect(screen.getByRole('heading', { name: /off the racing line/i })).toBeInTheDocument();
    expect(document.title).toBe('Page Not Found | WEC Pitwall');
  });

  it('renders DriverProfile cleanly for a valid driver ID', () => {
    const validDriver = drivers2024[0];
    renderWithProviders(
      <Routes>
        <Route path="/drivers/:id" element={<DriverProfile />} />
      </Routes>,
      [`/drivers/${validDriver.id}`]
    );

    expect(screen.getByText(validDriver.firstName)).toBeInTheDocument();
    expect(screen.getByText(validDriver.lastName)).toBeInTheDocument();
  });

  it('renders NotFound fallback for an unknown driver ID', () => {
    renderWithProviders(
      <Routes>
        <Route path="/drivers/:id" element={<DriverProfile />} />
      </Routes>,
      ['/drivers/nonexistent-driver-id']
    );

    expect(screen.getByRole('heading', { name: /off the racing line/i })).toBeInTheDocument();
    expect(document.title).toBe('Page Not Found | WEC Pitwall');
  });

  it('renders NotFound page directly and updates document.title', () => {
    renderWithProviders(<NotFound />, ['/missing-page']);

    expect(screen.getByRole('heading', { name: /off the racing line/i })).toBeInTheDocument();
    expect(screen.getByText('/missing-page')).toBeInTheDocument();
    expect(document.title).toBe('Page Not Found | WEC Pitwall');
  });

  it('renders ErrorFallback with noindex robots meta tag', async () => {
    renderWithProviders(<ErrorFallback error={new Error('Test crash')} />);

    expect(screen.getByRole('heading', { name: /pit lane closed/i })).toBeInTheDocument();
    await waitFor(() => {
      const robotsMeta = document.querySelector('meta[name="robots"]');
      expect(robotsMeta).toHaveAttribute('content', 'noindex, nofollow');
      expect(document.title).toBe('Pit Lane Closed | WEC Pitwall');
    });
  });
});
