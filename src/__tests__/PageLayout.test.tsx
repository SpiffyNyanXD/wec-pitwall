import { TextEncoder, TextDecoder } from 'util';

if (typeof globalThis.TextEncoder === 'undefined') {
  Object.assign(globalThis, { TextEncoder, TextDecoder });
}

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ReactRouterDom from 'react-router-dom';
import type PageLayoutType from '@/components/PageLayout';

// Load react-router-dom and PageLayout after TextEncoder polyfill is installed for jsdom
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { MemoryRouter, Route, Routes } = require('react-router-dom') as typeof ReactRouterDom;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PageLayout = (require('@/components/PageLayout') as { default: typeof PageLayoutType }).default;

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => (
    <header data-testid="mock-header">
      <a href="/standings">Standings</a>
    </header>
  ),
}));

jest.mock('@/components/Footer', () => ({
  __esModule: true,
  default: () => <footer data-testid="mock-footer">Footer content</footer>,
}));

const renderLayoutAt = (initialPath: string, showFooter?: boolean) =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<PageLayout showFooter={showFooter} />}>
          <Route
            path="/"
            element={
              <div>
                <h1>Dashboard</h1>
                <button type="button">Primary Action</button>
              </div>
            }
          />
          <Route
            path="/standings"
            element={
              <div>
                <h1>Standings</h1>
                <button type="button">Filter Season</button>
              </div>
            }
          />
          <Route
            path="/le-mans"
            element={
              <div>
                <h1>Le Mans</h1>
              </div>
            }
          />
        </Route>
      </Routes>
    </MemoryRouter>
  );

describe('PageLayout and SkipLink', () => {
  it('renders SkipLink as the first focusable element linking to #main-content', () => {
    renderLayoutAt('/standings');

    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink).toHaveAttribute('href', '#main-content');

    const allLinks = screen.getAllByRole('link');
    expect(allLinks[0]).toBe(skipLink);
  });

  it('renders exactly one main landmark with id="main-content" and tabIndex=-1', () => {
    const { container } = renderLayoutAt('/standings');

    const mains = container.querySelectorAll('main');
    expect(mains).toHaveLength(1);
    expect(mains[0]).toHaveAttribute('id', 'main-content');
    expect(mains[0]).toHaveAttribute('tabindex', '-1');
  });

  it('moves focus to #main-content when SkipLink is activated and next Tab enters main', async () => {
    const user = userEvent.setup();
    renderLayoutAt('/standings');

    // First Tab focuses SkipLink
    await user.tab();
    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink).toHaveFocus();

    // Activating SkipLink moves focus to <main id="main-content">
    await user.click(skipLink);
    const main = screen.getByRole('main');
    expect(main).toHaveFocus();

    // Next Tab moves focus to the first interactive element inside <main>
    await user.tab();
    expect(screen.getByRole('button', { name: 'Filter Season' })).toHaveFocus();
  });

  it('renders Footer as a sibling after <main> on / and /le-mans, and omits it on /standings', () => {
    const { unmount } = renderLayoutAt('/');
    const homeMain = screen.getByRole('main');
    const homeFooter = screen.getByRole('contentinfo');
    expect(homeMain.contains(homeFooter)).toBe(false);
    expect(homeMain.nextElementSibling).toBe(homeFooter);
    unmount();

    const { unmount: unmountLeMans } = renderLayoutAt('/le-mans');
    const leMansMain = screen.getByRole('main');
    const leMansFooter = screen.getByRole('contentinfo');
    expect(leMansMain.contains(leMansFooter)).toBe(false);
    expect(leMansMain.nextElementSibling).toBe(leMansFooter);
    unmountLeMans();

    renderLayoutAt('/standings');
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
  });
});
