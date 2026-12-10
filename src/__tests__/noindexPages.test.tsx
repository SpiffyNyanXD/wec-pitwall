import { TextEncoder, TextDecoder } from 'util';
import type { ComponentType } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';

if (typeof globalThis.TextEncoder === 'undefined') {
  Object.assign(globalThis, { TextEncoder, TextDecoder });
}

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));

jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      exchangeCodeForSession: jest.fn(() => new Promise(() => {})),
    },
  },
}));

jest.mock('react-toastify', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

describe('noindex metadata on utility and error pages', () => {
  let MemoryRouter: typeof import('react-router-dom').MemoryRouter;
  let Dsar: ComponentType;
  let NotFound: ComponentType;
  let AuthCallback: ComponentType;

  beforeAll(async () => {
    ({ MemoryRouter } = await import('react-router-dom'));
    ({ default: Dsar } = await import('@/pages/Dsar'));
    ({ default: NotFound } = await import('@/pages/NotFound'));
    ({ default: AuthCallback } = await import('@/pages/AuthCallback'));
  });

  it('renders Dsar with noindex, nofollow robots meta tag', async () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/data-request']}>
          <Dsar />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByText('Data Subject Access Request')).toBeInTheDocument();

    await waitFor(() => {
      const robotsMeta = document.head.querySelector('meta[name="robots"]');
      expect(robotsMeta).not.toBeNull();
      expect(robotsMeta).toHaveAttribute('content', 'noindex, nofollow');
    });
  });

  it('renders NotFound without ReferenceError and outputs noindex, nofollow robots meta tag', async () => {
    expect(() =>
      render(
        <HelmetProvider>
          <MemoryRouter initialEntries={['/nonexistent-seo-test-404']}>
            <NotFound />
          </MemoryRouter>
        </HelmetProvider>
      )
    ).not.toThrow();

    expect(screen.getByText('Off the Racing Line')).toBeInTheDocument();
    expect(screen.getByText('/nonexistent-seo-test-404')).toBeInTheDocument();

    await waitFor(() => {
      const robotsMeta = document.head.querySelector('meta[name="robots"]');
      expect(robotsMeta).not.toBeNull();
      expect(robotsMeta).toHaveAttribute('content', 'noindex, nofollow');
      expect(document.title).toBe('Page Not Found | WEC Pitwall');
    });
  });

  it('renders AuthCallback with noindex, nofollow robots meta tag', async () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/auth/callback?code=test-code']}>
          <AuthCallback />
        </MemoryRouter>
      </HelmetProvider>
    );

    await waitFor(() => {
      const robotsMeta = document.head.querySelector('meta[name="robots"]');
      expect(robotsMeta).not.toBeNull();
      expect(robotsMeta).toHaveAttribute('content', 'noindex, nofollow');
      expect(document.title).toBe('Signing In | WEC Pitwall');
    });
  });
});
