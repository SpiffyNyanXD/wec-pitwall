import { TextEncoder, TextDecoder } from 'util';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from '@/contexts/AuthContext';
import * as useDriverProfileModule from '@/hooks/useDriverProfile';

jest.mock('@/integrations/supabase/client', () => ({
  supabase: null,
}));

if (typeof globalThis.TextEncoder === 'undefined') {
  Object.assign(globalThis, { TextEncoder, TextDecoder });
}

let MemoryRouter: typeof import('react-router-dom').MemoryRouter;
let Route: typeof import('react-router-dom').Route;
let Routes: typeof import('react-router-dom').Routes;
let DriverProfile: typeof import('@/pages/DriverProfile').default;

beforeAll(async () => {
  const router = await import('react-router-dom');
  MemoryRouter = router.MemoryRouter;
  Route = router.Route;
  Routes = router.Routes;
  const page = await import('@/pages/DriverProfile');
  DriverProfile = page.default;
});

function renderDriverProfile(initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
              <Route path="/drivers/:id" element={<DriverProfile />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('DriverProfile', () => {
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders profile details for a valid driver ID when supabase is null', async () => {
    renderDriverProfile('/drivers/buemi');

    expect(screen.getByText('Sébastien')).toBeInTheDocument();
    expect(screen.getByText('Buemi')).toBeInTheDocument();
    expect(screen.getByText('Toyota Gazoo Racing')).toBeInTheDocument();
    expect(screen.getByText('Swiss')).toBeInTheDocument();
    expect(screen.getByText('Extended profile coming soon.')).toBeInTheDocument();

    await waitFor(() => {
      expect(document.title).toBe('Sébastien Buemi — WEC Pitwall');
    });
  });

  it('renders NotFound for an invalid driver ID without throwing', async () => {
    renderDriverProfile('/drivers/non-existent-driver');

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText('Off the Racing Line')).toBeInTheDocument();
    expect(screen.getByText('/drivers/non-existent-driver')).toBeInTheDocument();

    await waitFor(() => {
      expect(document.title).toBe('Page Not Found | WEC Pitwall');
    });
  });

  it('handles partial profile data where bio is null without throwing', async () => {
    jest.spyOn(useDriverProfileModule, 'useDriverProfile').mockReturnValue({
      data: {
        full_name: 'Sébastien Buemi',
        bio: null,
        total_wec_starts: 85,
        total_wec_wins: 26,
      },
      isLoading: false,
    } as ReturnType<typeof useDriverProfileModule.useDriverProfile>);

    renderDriverProfile('/drivers/buemi');

    expect(screen.getByText('Sébastien')).toBeInTheDocument();
    expect(screen.getByText('85')).toBeInTheDocument();
    expect(screen.getByText('26')).toBeInTheDocument();

    await waitFor(() => {
      expect(document.title).toBe('Sébastien Buemi — WEC Pitwall');
    });
  });
});
