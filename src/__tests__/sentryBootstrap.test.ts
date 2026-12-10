import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import {
  __resetSentryLoaderForTests,
  scheduleSentryLoad,
} from '@/lib/sentryLoader';

const mockCaptureDeferredException = jest.fn();
const mockLoadSentryReplay = jest.fn(() => Promise.resolve());
let mockInstrumentImportCount = 0;

jest.mock('@vercel/speed-insights', () => ({
  injectSpeedInsights: jest.fn(),
}));

jest.mock('@vercel/analytics', () => ({
  inject: jest.fn(),
}));

jest.mock('@/components/ErrorFallback', () => {
  const reactMod = jest.requireActual<typeof import('react')>('react');
  return {
    __esModule: true,
    default: ({ error }: { error?: Error | null }) =>
      reactMod.createElement('div', { 'data-testid': 'error-fallback' }, error?.message ?? 'Error'),
  };
});

jest.mock('@/instrument', () => {
  mockInstrumentImportCount += 1;
  return {
    __esModule: true,
    captureDeferredException: (...args: unknown[]) => mockCaptureDeferredException(...args),
    loadSentryReplay: () => mockLoadSentryReplay(),
  };
});

jest.mock('@/App.tsx', () => {
  const reactMod = jest.requireActual<typeof import('react')>('react');
  return {
    __esModule: true,
    default: () => reactMod.createElement('div', { 'data-testid': 'mock-app' }, 'App Rendered'),
  };
});

import { BootErrorBoundary, bootstrap } from '@/main';

function CrashingComponent(): React.ReactElement {
  throw new Error('Early boot crash');
}

describe('Deferred Sentry bootstrap and BootErrorBoundary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    __resetSentryLoaderForTests();
    document.body.innerHTML = '<div id="root"></div>';
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete (window as { requestIdleCallback?: unknown }).requestIdleCallback;
    delete (window as { cancelIdleCallback?: unknown }).cancelIdleCallback;
  });

  it('does not await Sentry before rendering App and schedules Sentry after render', async () => {
    const idleCallbacks: Array<() => void> = [];
    window.requestIdleCallback = jest.fn((cb: IdleRequestCallback) => {
      idleCallbacks.push(() => cb({ didTimeout: false, timeRemaining: () => 50 }));
      return 1;
    });
    window.cancelIdleCallback = jest.fn();

    const importsBefore = mockInstrumentImportCount;

    await act(async () => {
      await bootstrap();
    });

    // App renders without waiting for Sentry instrumentation
    await waitFor(() => {
      expect(screen.getByTestId('mock-app')).toBeInTheDocument();
    });
    expect(mockInstrumentImportCount).toBe(importsBefore);
    expect(window.requestIdleCallback).toHaveBeenCalledTimes(1);

    // Once idle callback fires, Sentry instrumentation loads
    idleCallbacks[0]();
    await waitFor(() => {
      expect(mockInstrumentImportCount).toBe(importsBefore + 1);
    });
  });

  it('falls back to setTimeout when requestIdleCallback is unavailable', async () => {
    delete (window as { requestIdleCallback?: unknown }).requestIdleCallback;
    const setTimeoutSpy = jest.spyOn(window, 'setTimeout');

    scheduleSentryLoad();

    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 0);
  });

  it('displays ErrorFallback and forwards the exception to Sentry after lazy initialization', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    render(
      React.createElement(
        BootErrorBoundary,
        null,
        React.createElement(CrashingComponent, null)
      )
    );

    expect(screen.getByTestId('error-fallback')).toHaveTextContent('Early boot crash');

    await waitFor(() => {
      expect(mockCaptureDeferredException).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Early boot crash' }),
        expect.objectContaining({ componentStack: expect.any(String) })
      );
      expect(mockLoadSentryReplay).toHaveBeenCalled();
    });

    consoleErrorSpy.mockRestore();
  });
});
