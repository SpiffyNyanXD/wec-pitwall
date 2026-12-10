import { render, screen, fireEvent } from '@testing-library/react';

jest.mock('react-router-dom', () => {
  if (typeof globalThis.TextEncoder === 'undefined') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const util = require('util');
    Object.assign(globalThis, { TextEncoder: util.TextEncoder, TextDecoder: util.TextDecoder });
  }
  return jest.requireActual('react-router-dom');
});

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    signOut: jest.fn(),
    loading: false,
  }),
}));

import { MemoryRouter, Routes, Route } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';

describe('AppLayout', () => {
  it('renders the sticky desktop sidebar alongside the Outlet content pane', () => {
    render(
      <MemoryRouter initialEntries={['/standings']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/standings" element={<main>Standings Content</main>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    const sidebar = screen.getByRole('complementary', { name: /sidebar navigation/i });
    const main = screen.getByRole('main');

    expect(sidebar).toBeInTheDocument();
    expect(main).toHaveTextContent('Standings Content');

    // Sidebar is an in-flow sticky flex child, not viewport-fixed
    expect(sidebar).toHaveClass('md:sticky', 'md:top-0', 'h-screen', 'shrink-0', 'w-20', 'lg:w-64', '3xl:w-72');
    expect(sidebar).not.toHaveClass('fixed');

    // Content pane is a flexible sibling beside the sidebar
    const contentPane = main.closest('.min-w-0.flex-1.flex.flex-col');
    expect(contentPane).toBeInTheDocument();
  });

  it('keeps the desktop sidebar mounted and updates active link highlights across route transitions', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<main>Dashboard Page</main>} />
            <Route path="/standings" element={<main>Standings Page</main>} />
            <Route path="/schedule" element={<main>Schedule Page</main>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    const sidebarBefore = screen.getByRole('complementary', { name: /sidebar navigation/i });
    expect(screen.getByRole('main')).toHaveTextContent('Dashboard Page');

    const standingsLink = sidebarBefore.querySelector('a[href="/standings"]');
    expect(standingsLink).not.toBeNull();
    fireEvent.click(standingsLink!);

    const sidebarAfterStandings = screen.getByRole('complementary', { name: /sidebar navigation/i });
    expect(sidebarAfterStandings).toBe(sidebarBefore);
    expect(screen.getByRole('main')).toHaveTextContent('Standings Page');
    expect(standingsLink).toHaveClass('bg-primary/20', 'text-primary');

    const scheduleLink = sidebarAfterStandings.querySelector('a[href="/schedule"]');
    expect(scheduleLink).not.toBeNull();
    fireEvent.click(scheduleLink!);

    const sidebarAfterSchedule = screen.getByRole('complementary', { name: /sidebar navigation/i });
    expect(sidebarAfterSchedule).toBe(sidebarBefore);
    expect(screen.getByRole('main')).toHaveTextContent('Schedule Page');
    expect(scheduleLink).toHaveClass('bg-primary/20', 'text-primary');
  });

  it('allows routes outside AppLayout (such as /auth) to render without the sidebar', () => {
    render(
      <MemoryRouter initialEntries={['/auth']}>
        <Routes>
          <Route path="/auth" element={<main>Auth Screen</main>} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<main>Dashboard Page</main>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('main')).toHaveTextContent('Auth Screen');
    expect(screen.queryByRole('complementary', { name: /sidebar navigation/i })).not.toBeInTheDocument();
  });
});
