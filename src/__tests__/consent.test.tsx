import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { CookieConsentListener } from '@/components/CookieConsentListener';
import Footer from '@/components/Footer';
import {
  CONSENT_STORAGE_KEY,
  CONSENT_VERSION,
  readStoredConsent,
  resetConsentStoreForTests,
} from '@/lib/consent';

jest.mock('react-router-dom', () => ({
  Link: ({
    to,
    children,
    ...props
  }: {
    to: string;
    children: ReactNode;
    onClick?: () => void;
    className?: string;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useInRouterContext: () => true,
}));

const mockOptInCapturing = jest.fn();
const mockOptOutCapturing = jest.fn();
const mockReset = jest.fn();
const mockCapture = jest.fn();
const mockSentryClose = jest.fn().mockResolvedValue(true);
const mockInstrumentLoaded = jest.fn();

jest.mock('@/lib/posthog', () => ({
  posthog: {
    opt_in_capturing: (...args: unknown[]) => mockOptInCapturing(...args),
    opt_out_capturing: (...args: unknown[]) => mockOptOutCapturing(...args),
    reset: (...args: unknown[]) => mockReset(...args),
    capture: (...args: unknown[]) => mockCapture(...args),
  },
}));

jest.mock('@/instrument', () => {
  mockInstrumentLoaded();
  return {};
});

jest.mock('@sentry/react', () => ({
  close: (...args: unknown[]) => mockSentryClose(...args),
}));

jest.mock('@vercel/analytics/react', () => ({
  Analytics: () => <div data-testid="vercel-analytics" />,
}));

jest.mock('@vercel/speed-insights/react', () => ({
  SpeedInsights: () => <div data-testid="vercel-speed-insights" />,
}));

describe('First-party cookie consent and telemetry gating', () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
    resetConsentStoreForTests();
  });

  it('starts pending with zero telemetry active when storage is empty', () => {
    render(<CookieConsentListener />);

    expect(screen.getByRole('region', { name: /cookie consent/i })).toBeInTheDocument();
    expect(mockOptInCapturing).not.toHaveBeenCalled();
    expect(mockOptOutCapturing).not.toHaveBeenCalled();
    expect(mockInstrumentLoaded).not.toHaveBeenCalled();
    expect(screen.queryByTestId('vercel-analytics')).not.toBeInTheDocument();
    expect(screen.queryByTestId('vercel-speed-insights')).not.toBeInTheDocument();
  });

  it('normalizes legacy localStorage values cleanly', () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, 'true');
    expect(readStoredConsent()).toEqual({
      status: 'pending',
      analytics: false,
      errorReporting: false,
    });
    expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toBeNull();

    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ status: 'accepted', version: CONSENT_VERSION, timestamp: 1 }),
    );
    expect(readStoredConsent()).toEqual({
      status: 'accepted',
      analytics: true,
      errorReporting: true,
    });

    window.localStorage.setItem(CONSENT_STORAGE_KEY, '{invalid-json');
    expect(readStoredConsent()).toEqual({
      status: 'pending',
      analytics: false,
      errorReporting: false,
    });
  });

  it('enables PostHog, Vercel telemetry, and Sentry on Accept All and persists choice', async () => {
    const user = userEvent.setup();

    render(<CookieConsentListener />);

    await user.click(screen.getByRole('button', { name: 'Accept All' }));

    expect(screen.queryByRole('region', { name: /cookie consent/i })).not.toBeInTheDocument();
    expect(mockOptInCapturing).toHaveBeenCalled();
    expect(screen.getByTestId('vercel-analytics')).toBeInTheDocument();
    expect(screen.getByTestId('vercel-speed-insights')).toBeInTheDocument();

    await waitFor(() => {
      expect(mockInstrumentLoaded).toHaveBeenCalledTimes(1);
    });

    const stored = JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) || '{}');
    expect(stored).toMatchObject({
      status: 'accepted',
      analytics: true,
      errorReporting: true,
      version: CONSENT_VERSION,
    });
  });

  it('opts PostHog out and resets on Reject All without enabling Vercel or Sentry', async () => {
    const user = userEvent.setup();

    render(<CookieConsentListener />);

    await user.click(screen.getByRole('button', { name: 'Reject All' }));

    expect(screen.queryByRole('region', { name: /cookie consent/i })).not.toBeInTheDocument();
    expect(mockOptInCapturing).not.toHaveBeenCalled();
    expect(mockOptOutCapturing).toHaveBeenCalled();
    expect(mockReset).toHaveBeenCalled();
    expect(mockInstrumentLoaded).not.toHaveBeenCalled();
    expect(screen.queryByTestId('vercel-analytics')).not.toBeInTheDocument();
    expect(screen.queryByTestId('vercel-speed-insights')).not.toBeInTheDocument();

    const stored = JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) || '{}');
    expect(stored).toMatchObject({
      status: 'rejected',
      analytics: false,
      errorReporting: false,
      version: CONSENT_VERSION,
    });
  });

  it('supports reopening preferences from Footer and revoking analytics consent', async () => {
    const user = userEvent.setup();

    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        status: 'accepted',
        analytics: true,
        errorReporting: true,
        version: CONSENT_VERSION,
        timestamp: Date.now(),
      }),
    );
    resetConsentStoreForTests();

    render(
      <>
        <CookieConsentListener />
        <Footer />
      </>,
    );

    expect(screen.getByTestId('vercel-analytics')).toBeInTheDocument();
    expect(mockOptInCapturing).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Consent Preferences' }));

    const analyticsSwitch = screen.getByRole('switch', {
      name: /toggle analytics and performance/i,
    });
    expect(analyticsSwitch).toHaveAttribute('aria-checked', 'true');

    await user.click(analyticsSwitch);
    expect(analyticsSwitch).toHaveAttribute('aria-checked', 'false');

    await user.click(screen.getByRole('button', { name: 'Save Preferences' }));

    expect(mockOptOutCapturing).toHaveBeenCalled();
    expect(mockReset).toHaveBeenCalled();
    expect(screen.queryByTestId('vercel-analytics')).not.toBeInTheDocument();
    expect(screen.queryByTestId('vercel-speed-insights')).not.toBeInTheDocument();

    const stored = JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) || '{}');
    expect(stored).toMatchObject({
      status: 'custom',
      analytics: false,
      errorReporting: true,
      version: CONSENT_VERSION,
    });
  });
});
