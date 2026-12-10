import '../__mocks__/testPolyfills';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Header from '@/components/Header';
import WecLogo from '@/components/WecLogo';

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    signOut: jest.fn(),
    loading: false,
  }),
}));

describe('WecLogo accessibility', () => {
  it('marks the decorative W mark with aria-hidden="true"', () => {
    const { container } = render(<WecLogo />);
    const logo = container.firstElementChild;
    expect(logo).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('Header accessibility', () => {
  const renderHeader = (initialRoute = '/standings') =>
    render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <Header />
      </MemoryRouter>
    );

  it('provides explicit accessible names for icon-only mobile header controls and brand links', () => {
    renderHeader('/');

    expect(
      screen.getByRole('button', { name: 'Open navigation menu' })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('link', { name: 'Notifications' })
    ).toBeInTheDocument();

    const homeLinks = screen.getAllByRole('link', { name: 'WEC Pitwall home' });
    expect(homeLinks.length).toBeGreaterThanOrEqual(2);
    homeLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', '/');
      expect(link).toHaveAccessibleName('WEC Pitwall home');
    });
  });

  it('exposes a semantic Primary navigation landmark in the desktop sidebar with sr-only tablet labels', () => {
    renderHeader('/standings');

    const primaryNav = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(primaryNav.tagName).toBe('NAV');

    const standingsLink = within(primaryNav).getByRole('link', { name: 'Standings' });
    expect(standingsLink).toHaveAttribute('aria-current', 'page');

    const dashboardLink = within(primaryNav).getByRole('link', { name: 'Dashboard' });
    expect(dashboardLink).not.toHaveAttribute('aria-current');

    // Label span uses sr-only lg:not-sr-only so tablet widths keep accessible names
    const labelSpan = within(standingsLink).getByText('Standings');
    expect(labelSpan).toHaveClass('sr-only', 'lg:not-sr-only');
  });

  it('marks decorative icons inside navigation controls with aria-hidden="true"', () => {
    const { container } = renderHeader('/standings');
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThan(0);
    svgs.forEach((svg) => {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
    });
  });

  it('labels the mobile drawer navigation landmark and sets aria-current="page" on the active route', async () => {
    const user = userEvent.setup();
    renderHeader('/circuits');

    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' });
    await user.click(menuButton);

    const mobileNav = screen.getByRole('navigation', { name: 'Mobile navigation' });
    expect(mobileNav).toBeInTheDocument();

    const circuitsLink = within(mobileNav).getByRole('link', { name: 'Circuits' });
    expect(circuitsLink).toHaveAttribute('aria-current', 'page');

    const teamsLink = within(mobileNav).getByRole('link', { name: 'Teams' });
    expect(teamsLink).not.toHaveAttribute('aria-current');

    // Every rendered nav landmark has a non-empty aria-label
    const allNavs = screen.getAllByRole('navigation');
    allNavs.forEach((nav) => {
      expect(nav.getAttribute('aria-label')).toBeTruthy();
    });
  });

  it('sets aria-current="page" on notifications link when on /notifications', () => {
    renderHeader('/notifications');
    const notificationsLink = screen.getByRole('link', { name: 'Notifications' });
    expect(notificationsLink).toHaveAttribute('aria-current', 'page');
  });
});
