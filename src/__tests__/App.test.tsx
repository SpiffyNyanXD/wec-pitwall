import { TextEncoder, TextDecoder } from 'util';
import { render, screen } from '@testing-library/react';
import type { ComponentType } from 'react';

Object.assign(globalThis, { TextEncoder, TextDecoder });

jest.mock('@/lib/posthog', () => ({
  posthog: { capture: jest.fn() },
}));

jest.mock('@vercel/speed-insights/react', () => ({
  SpeedInsights: () => null,
}));

jest.mock('@/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ user: null, loading: false }),
}));

jest.mock('@/contexts/SeasonContext', () => ({
  SeasonProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/components/ui/sonner', () => ({
  Toaster: () => <div data-testid="sonner-toaster" />,
}));

jest.mock('@/components/ui/toaster', () => ({
  Toaster: () => <div data-testid="radix-toaster" />,
}));

jest.mock('@/pages/Index', () => ({
  __esModule: true,
  default: () => <div data-testid="index-page">Home Dashboard</div>,
}));

jest.mock('@/pages/Standings', () => ({
  __esModule: true,
  default: () => <div data-testid="standings-page">Standings Page</div>,
}));

jest.mock('@/pages/Notifications', () => ({
  __esModule: true,
  default: () => <div data-testid="notifications-page">Notifications Page</div>,
}));

describe('App routing and shell', () => {
  let App: ComponentType;

  beforeAll(async () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });

    const mod = await import('@/App');
    App = mod.default;
  });

  afterEach(() => {
    window.history.pushState({}, '', '/');
  });

  it('mounts the lazy Index route at / without rendering Radix Toaster', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(await screen.findByTestId('index-page')).toBeInTheDocument();
    expect(screen.getByTestId('sonner-toaster')).toBeInTheDocument();
    expect(screen.queryByTestId('radix-toaster')).not.toBeInTheDocument();
  });

  it('mounts non-dashboard routes like /standings and /notifications without Radix Toaster', async () => {
    window.history.pushState({}, '', '/standings');
    const { unmount } = render(<App />);

    expect(await screen.findByTestId('standings-page')).toBeInTheDocument();
    expect(screen.queryByTestId('radix-toaster')).not.toBeInTheDocument();
    unmount();

    window.history.pushState({}, '', '/notifications');
    render(<App />);

    expect(await screen.findByTestId('notifications-page')).toBeInTheDocument();
    expect(screen.queryByTestId('radix-toaster')).not.toBeInTheDocument();
  });
});
