import React from 'react';
import { TextEncoder, TextDecoder } from 'util';
import { render, screen, fireEvent } from '@testing-library/react';
import * as Sentry from '@sentry/react';

if (typeof globalThis.TextEncoder === 'undefined') {
  Object.assign(globalThis, { TextEncoder, TextDecoder });
}

jest.mock('@sentry/react', () => ({
  captureException: jest.fn(),
}));

let MemoryRouter: typeof import('react-router-dom').MemoryRouter;
let Route: typeof import('react-router-dom').Route;
let Routes: typeof import('react-router-dom').Routes;
let useLocation: typeof import('react-router-dom').useLocation;
let useNavigate: typeof import('react-router-dom').useNavigate;
let RouteErrorBoundary: typeof import('@/components/RouteErrorBoundary').RouteErrorBoundary;

const ThrowingComponent = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Simulated route failure');
  }
  return <div>Healthy Route Content</div>;
};

describe('RouteErrorBoundary', () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeAll(async () => {
    const router = await import('react-router-dom');
    MemoryRouter = router.MemoryRouter;
    Route = router.Route;
    Routes = router.Routes;
    useLocation = router.useLocation;
    useNavigate = router.useNavigate;

    const boundaryModule = await import('@/components/RouteErrorBoundary');
    RouteErrorBoundary = boundaryModule.RouteErrorBoundary;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('renders children when no error is thrown', () => {
    render(
      <MemoryRouter>
        <RouteErrorBoundary>
          <ThrowingComponent shouldThrow={false} />
        </RouteErrorBoundary>
      </MemoryRouter>
    );

    expect(screen.getByText('Healthy Route Content')).toBeInTheDocument();
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('catches render errors, renders fallback UI, and reports to Sentry', () => {
    render(
      <MemoryRouter>
        <RouteErrorBoundary>
          <ThrowingComponent shouldThrow={true} />
        </RouteErrorBoundary>
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/');

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Simulated route failure' }),
      expect.objectContaining({
        extra: expect.objectContaining({
          componentStack: expect.any(String),
        }),
      })
    );
  });

  it('resets error state when Try Again is clicked', () => {
    let shouldThrow = true;

    const ToggleThrow = () => {
      if (shouldThrow) {
        throw new Error('Transient error');
      }
      return <div>Recovered Content</div>;
    };

    render(
      <MemoryRouter>
        <RouteErrorBoundary>
          <ToggleThrow />
        </RouteErrorBoundary>
      </MemoryRouter>
    );

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(screen.getByText('Recovered Content')).toBeInTheDocument();
  });

  it('resets automatically when keyed on location.pathname and navigating away', () => {
    const NavWrapper = ({ children }: { children: React.ReactNode }) => {
      const location = useLocation();
      const navigate = useNavigate();
      return (
        <div>
          <button type="button" onClick={() => navigate('/safe')}>
            Go Safe
          </button>
          <RouteErrorBoundary key={location.pathname}>
            {children}
          </RouteErrorBoundary>
        </div>
      );
    };

    render(
      <MemoryRouter initialEntries={['/broken']}>
        <NavWrapper>
          <Routes>
            <Route path="/broken" element={<ThrowingComponent shouldThrow={true} />} />
            <Route path="/safe" element={<div>Safe Route</div>} />
          </Routes>
        </NavWrapper>
      </MemoryRouter>
    );

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Go Safe' }));

    expect(screen.getByText('Safe Route')).toBeInTheDocument();
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
  });
});
