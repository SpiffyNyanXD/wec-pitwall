import React from 'react';
import { render, screen } from '@testing-library/react';
import * as Sentry from '@sentry/react';
import ErrorFallback from '@/components/ErrorFallback';

const ThrowingChild = (): React.ReactElement => {
  throw new Error('Test render crash');
};

describe('Sentry.ErrorBoundary integration', () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    jest.restoreAllMocks();
  });

  it('captures thrown render errors and renders ErrorFallback', () => {
    const capturedEvents: Sentry.ErrorEvent[] = [];
    const onErrorSpy = jest.fn();

    Sentry.init({
      dsn: 'https://examplePublicKey@o0.ingest.sentry.io/0',
      defaultIntegrations: false,
      beforeSend(event) {
        capturedEvents.push(event);
        return null;
      },
    });

    render(
      <Sentry.ErrorBoundary
        onError={onErrorSpy}
        fallback={({ error }) => (
          <ErrorFallback error={error instanceof Error ? error : null} />
        )}
      >
        <ThrowingChild />
      </Sentry.ErrorBoundary>,
    );

    expect(screen.getByText('Pit Lane Closed')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /return to paddock/i }),
    ).toBeInTheDocument();

    expect(onErrorSpy).toHaveBeenCalledTimes(1);
    const [capturedError, , eventId] = onErrorSpy.mock.calls[0];
    expect(capturedError).toBeInstanceOf(Error);
    expect((capturedError as Error).message).toBe('Test render crash');
    expect(typeof eventId).toBe('string');
    expect(eventId.length).toBeGreaterThan(0);

    expect(capturedEvents).toHaveLength(1);
    expect(capturedEvents[0].exception?.values?.[0]?.value).toBe('Test render crash');
  });

  it('renders children normally when no render error is thrown', () => {
    render(
      <Sentry.ErrorBoundary
        fallback={({ error }) => (
          <ErrorFallback error={error instanceof Error ? error : null} />
        )}
      >
        <div>Paddock Live</div>
      </Sentry.ErrorBoundary>,
    );

    expect(screen.getByText('Paddock Live')).toBeInTheDocument();
    expect(screen.queryByText('Pit Lane Closed')).not.toBeInTheDocument();
  });
});
