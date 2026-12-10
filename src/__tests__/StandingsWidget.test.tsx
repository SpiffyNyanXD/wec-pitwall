import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import StandingsWidget from '@/components/widgets/StandingsWidget';
import { standings2026 } from '@/data/wecData';

jest.mock('react-router-dom', () => {
  const { TextEncoder, TextDecoder } = jest.requireActual('util');
  if (typeof globalThis.TextEncoder === 'undefined') {
    Object.assign(globalThis, { TextEncoder, TextDecoder });
  }
  return jest.requireActual('react-router-dom');
});

let mockAuthEnabled = false;
let mockUser: { id: string } | null = null;

jest.mock('@/lib/featureFlags', () => ({
  get AUTH_ENABLED() {
    return mockAuthEnabled;
  },
}));

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockUser,
    session: null,
    profile: null,
    loading: false,
    signUp: jest.fn(),
    signIn: jest.fn(),
    signOut: jest.fn(),
    refreshProfile: jest.fn(),
  }),
}));

const LocationDisplay = () => {
  const location = useLocation();
  return <div data-testid="current-location">{location.pathname}</div>;
};

const renderWidget = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<StandingsWidget />} />
        <Route path="/drivers/:id" element={<LocationDisplay />} />
        <Route path="/teams/:id" element={<LocationDisplay />} />
        <Route path="/standings" element={<LocationDisplay />} />
        <Route path="/auth" element={<LocationDisplay />} />
      </Routes>
    </MemoryRouter>,
  );

describe('StandingsWidget accessibility', () => {
  beforeEach(() => {
    mockAuthEnabled = false;
    mockUser = null;
  });

  it('renders each driver row as a focusable Link with expected href and activates via Enter when AUTH_ENABLED is false', async () => {
    const user = userEvent.setup();
    renderWidget();

    // Switch to Drivers tab
    await user.click(screen.getByRole('tab', { name: /drivers/i }));

    const tabPanel = screen.getByRole('tabpanel', { name: /drivers/i });
    const driverLinks = within(tabPanel).getAllByRole('link');
    expect(driverLinks.length).toBeGreaterThan(0);
    expect(driverLinks.length).toBeLessThanOrEqual(6);

    // Every driver link should point to /drivers/<slug> without -2025 suffix and include focus-visible styles
    driverLinks.forEach((link) => {
      const href = link.getAttribute('href');
      expect(href).toMatch(/^\/drivers\/.+$/);
      expect(href).not.toContain('-2025');
      expect(link).toHaveClass('focus-visible:ring-2');
    });

    // Decorative medal icons inside the tab panel should be hidden from assistive tech
    const decorativeIcons = tabPanel.querySelectorAll('svg[aria-hidden="true"]');
    expect(decorativeIcons.length).toBeGreaterThanOrEqual(3);

    // Tab until the first driver link receives focus, then activate via Enter
    const firstDriverLink = driverLinks[0];
    const expectedHref = firstDriverLink.getAttribute('href');

    let focusedFirstDriver = false;
    for (let i = 0; i < 20; i += 1) {
      await user.tab();
      if (document.activeElement === firstDriverLink) {
        focusedFirstDriver = true;
        break;
      }
    }
    expect(focusedFirstDriver).toBe(true);

    await user.keyboard('{Enter}');
    expect(screen.getByTestId('current-location')).toHaveTextContent(expectedHref!);
  });

  it('renders gated driver rows as native buttons that open AuthModal via Enter and Space when AUTH_ENABLED is true and user is signed out', async () => {
    mockAuthEnabled = true;
    mockUser = null;

    const user = userEvent.setup();
    renderWidget();

    await user.click(screen.getByRole('tab', { name: /drivers/i }));

    const tabPanel = screen.getByRole('tabpanel', { name: /drivers/i });
    expect(within(tabPanel).queryAllByRole('link')).toHaveLength(0);

    const driverButtons = within(tabPanel).getAllByRole('button');
    expect(driverButtons.length).toBeGreaterThan(0);
    driverButtons.forEach((button) => {
      expect(button).toHaveAttribute('type', 'button');
      expect(button).not.toBeDisabled();
      expect(button).toHaveClass('w-full', 'text-left', 'focus-visible:ring-2');
    });

    // Activate via Enter
    driverButtons[0].focus();
    expect(driverButtons[0]).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByText(/Sign in to access Driver Profiles/i)).toBeInTheDocument();

    // Close modal
    await user.click(screen.getByRole('button', { name: /close/i }));
    expect(screen.queryByText(/Sign in to access Driver Profiles/i)).not.toBeInTheDocument();

    // Activate via Space
    const refreshedDriverButtons = within(tabPanel).getAllByRole('button');
    refreshedDriverButtons[0].focus();
    expect(refreshedDriverButtons[0]).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByText(/Sign in to access Driver Profiles/i)).toBeInTheDocument();
  });

  it('renders a disabled button instead of a broken link when a driver has an empty id', async () => {
    const originalId = standings2026.hypercars.drivers[0].id;
    standings2026.hypercars.drivers[0].id = '';

    try {
      const user = userEvent.setup();
      renderWidget();

      await user.click(screen.getByRole('tab', { name: /drivers/i }));

      const tabPanel = screen.getByRole('tabpanel', { name: /drivers/i });
      const disabledButtons = within(tabPanel)
        .queryAllByRole('button')
        .filter((btn) => btn.hasAttribute('disabled'));

      expect(disabledButtons.length).toBe(1);
      expect(disabledButtons[0]).toHaveAttribute('type', 'button');
      expect(disabledButtons[0]).toBeDisabled();

      // Ensure no broken /drivers/ link was rendered
      const brokenLinks = within(tabPanel)
        .queryAllByRole('link')
        .filter((link) => link.getAttribute('href') === '/drivers/');
      expect(brokenLinks).toHaveLength(0);
    } finally {
      standings2026.hypercars.drivers[0].id = originalId;
    }
  });
});
