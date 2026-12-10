import React from 'react';
import { render, screen } from '@testing-library/react';
import {
  reportErrorToSentry,
  resetDeferredSentryForTests,
  scheduleSentryInit,
  type SentryReporter,
} from '@/lib/deferredSentry';

describe('deferredSentry', () => {
  const originalRequestIdleCallback = window.requestIdleCallback;

  beforeEach(() => {
    resetDeferredSentryForTests();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      writable: true,
      value: originalRequestIdleCallback,
    });
  });

  it('schedules Sentry init via requestIdleCallback when available', async () => {
    const captureException = jest.fn();
    const loader = jest.fn<Promise<SentryReporter>, []>(() =>
      Promise.resolve({ captureException }),
    );
    const ricCallbacks: IdleRequestCallback[] = [];

    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      writable: true,
      value: jest.fn((cb: IdleRequestCallback) => {
        ricCallbacks.push(cb);
        return 1;
      }),
    });

    scheduleSentryInit(loader);

    expect(loader).not.toHaveBeenCalled();
    expect(ricCallbacks).toHaveLength(1);

    ricCallbacks[0]({ didTimeout: false, timeRemaining: () => 50 });
    await Promise.resolve();

    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('falls back to setTimeout when requestIdleCallback is unavailable', async () => {
    const captureException = jest.fn();
    const loader = jest.fn<Promise<SentryReporter>, []>(() =>
      Promise.resolve({ captureException }),
    );

    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    scheduleSentryInit(loader);

    expect(loader).not.toHaveBeenCalled();

    jest.runAllTimers();
    await Promise.resolve();

    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('buffers early errors and flushes them in order once Sentry loads, then forwards late errors immediately', async () => {
    const captureException = jest.fn();
    let resolveLoader!: (reporter: SentryReporter) => void;
    const loader = jest.fn<Promise<SentryReporter>, []>(
      () =>
        new Promise((resolve) => {
          resolveLoader = resolve;
        }),
    );

    const earlyError1 = new Error('Early boot crash 1');
    const earlyError2 = new Error('Early boot crash 2');
    const lateError = new Error('Late runtime crash');

    // Error captured before scheduleSentryInit is even called
    reportErrorToSentry(earlyError1, { componentStack: '\n at BrokenWidget' });
    scheduleSentryInit(loader);

    // Second error captured while Sentry chunk is still loading
    reportErrorToSentry(earlyError2);

    expect(loader).toHaveBeenCalledTimes(1);
    expect(captureException).not.toHaveBeenCalled();

    resolveLoader({ captureException });
    await Promise.resolve();
    await Promise.resolve();

    expect(captureException).toHaveBeenCalledTimes(2);
    expect(captureException).toHaveBeenNthCalledWith(1, earlyError1, {
      contexts: { react: { componentStack: '\n at BrokenWidget' } },
    });
    expect(captureException).toHaveBeenNthCalledWith(2, earlyError2, undefined);

    // Late error after Sentry has initialized is forwarded immediately
    reportErrorToSentry(lateError, { componentStack: '\n at LateWidget' });

    expect(captureException).toHaveBeenCalledTimes(3);
    expect(captureException).toHaveBeenNthCalledWith(3, lateError, {
      contexts: { react: { componentStack: '\n at LateWidget' } },
    });
  });

  it('forwards errors caught by an ErrorBoundary component', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const captureException = jest.fn();
    let resolveLoader!: (reporter: SentryReporter) => void;
    const loader = jest.fn<Promise<SentryReporter>, []>(
      () =>
        new Promise((resolve) => {
          resolveLoader = resolve;
        }),
    );

    class TestBootBoundary extends React.Component<
      { children: React.ReactNode },
      { hasError: boolean }
    > {
      state = { hasError: false };
      static getDerivedStateFromError() {
        return { hasError: true };
      }
      componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        reportErrorToSentry(error, errorInfo);
      }
      render() {
        if (this.state.hasError) {
          return React.createElement('div', null, 'Pit Lane Closed');
        }
        return this.props.children;
      }
    }

    const CrashingChild = () => {
      throw new Error('Render explosion');
    };

    render(
      React.createElement(
        TestBootBoundary,
        null,
        React.createElement(CrashingChild),
      ),
    );

    expect(screen.getByText('Pit Lane Closed')).toBeInTheDocument();

    scheduleSentryInit(loader);
    resolveLoader({ captureException });
    await Promise.resolve();
    await Promise.resolve();

    expect(captureException).toHaveBeenCalledTimes(1);
    expect(captureException.mock.calls[0][0]).toBeInstanceOf(Error);
    expect((captureException.mock.calls[0][0] as Error).message).toBe('Render explosion');

    consoleErrorSpy.mockRestore();
  });

  it('swallows loader rejections safely without throwing', async () => {
    Object.defineProperty(window, 'requestIdleCallback', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    const loader = jest.fn<Promise<SentryReporter>, []>(() =>
      Promise.reject(new Error('Chunk blocked')),
    );

    scheduleSentryInit(loader);
    jest.runAllTimers();
    await Promise.resolve();
    await Promise.resolve();

    expect(loader).toHaveBeenCalledTimes(1);
  });
});
