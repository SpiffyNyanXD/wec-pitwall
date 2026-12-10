import '../__mocks__/testPolyfills';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import CircuitDetail from '@/pages/CircuitDetail';
import PrivacyPolicy from '@/pages/PrivacyPolicy';

jest.mock('@/integrations/supabase/client', () => ({
  supabase: null,
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    signOut: jest.fn(),
    loading: false,
  }),
}));

describe('CircuitDetail breadcrumb accessibility', () => {
  it('renders a labeled Breadcrumb nav with decorative separator and aria-current="page"', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/circuit/le-mans']}>
          <Routes>
            <Route path="/circuit/:id" element={<CircuitDetail />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(breadcrumb).toBeInTheDocument();

    const circuitsLink = within(breadcrumb).getByRole('link', { name: 'Circuits' });
    expect(circuitsLink).toHaveAttribute('href', '/circuits');

    const separator = breadcrumb.querySelector('[aria-hidden="true"]');
    expect(separator).not.toBeNull();
    expect(separator?.textContent).toContain('›');

    const currentItem = breadcrumb.querySelector('[aria-current="page"]');
    expect(currentItem).not.toBeNull();
    expect(currentItem?.textContent?.trim().length).toBeGreaterThan(0);
  });
});

describe('PrivacyPolicy table of contents accessibility', () => {
  it('renders a labeled Table of contents navigation landmark', () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/privacy']}>
          <PrivacyPolicy />
        </MemoryRouter>
      </HelmetProvider>
    );

    const tocNav = screen.getByRole('navigation', { name: 'Table of contents' });
    expect(tocNav).toBeInTheDocument();
  });
});
