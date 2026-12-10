import { useEffect, useState } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { useCookieConsent } from '@/hooks/useCookieConsent';
import {
  applyTelemetryConsent,
  CONSENT_STORAGE_KEY,
  syncConsentFromStorage,
} from '@/lib/consent';

interface PolicyLinkProps {
  to: string;
  children: React.ReactNode;
  onNavigate: () => void;
}

function PolicyLink({ to, children, onNavigate }: PolicyLinkProps) {
  const inRouter = useInRouterContext();
  const className =
    'min-h-[44px] px-1 inline-flex items-center text-xs text-muted-foreground hover:text-foreground transition-colors';

  if (inRouter) {
    return (
      <Link to={to} onClick={onNavigate} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <a href={to} onClick={onNavigate} className={className}>
      {children}
    </a>
  );
}

interface PreferencesSheetBodyProps {
  analytics: boolean;
  errorReporting: boolean;
  acceptAll: () => void;
  rejectAll: () => void;
  savePreferences: (prefs: { analytics: boolean; errorReporting: boolean }) => void;
  closePreferences: () => void;
}

function PreferencesSheetBody({
  analytics,
  errorReporting,
  acceptAll,
  rejectAll,
  savePreferences,
  closePreferences,
}: PreferencesSheetBodyProps) {
  const [draftAnalytics, setDraftAnalytics] = useState(analytics);
  const [draftErrorReporting, setDraftErrorReporting] = useState(errorReporting);

  return (
    <>
      <SheetHeader className="space-y-2 text-left pr-8">
        <SheetTitle className="font-body text-xl font-semibold tracking-tight text-foreground">
          Privacy &amp; Cookie Preferences
        </SheetTitle>
        <SheetDescription className="text-sm text-muted-foreground leading-relaxed">
          We only load analytics and crash reporting after you choose. Essential storage keeps your theme, timezone, and session working.
        </SheetDescription>
      </SheetHeader>

      <div className="mt-5 divide-y divide-border border-y border-border">
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-medium text-foreground">Essential Storage</p>
            <p className="text-xs text-muted-foreground">
              Theme, timezone, and sign-in session
            </p>
          </div>
          <span className="text-xs font-medium text-muted-foreground shrink-0">
            Always on
          </span>
        </div>

        <div className="py-3.5 flex items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <label
              htmlFor="consent-analytics"
              className="text-sm font-medium text-foreground block cursor-pointer"
            >
              Analytics &amp; Performance
            </label>
            <p className="text-xs text-muted-foreground">
              PostHog pageviews and Vercel Speed Insights
            </p>
          </div>
          <Switch
            id="consent-analytics"
            aria-label="Toggle Analytics and Performance"
            checked={draftAnalytics}
            onCheckedChange={setDraftAnalytics}
            className="min-h-0 shrink-0 border border-border data-[state=unchecked]:bg-muted [&>span]:bg-foreground data-[state=checked]:[&>span]:bg-primary-foreground"
          />
        </div>

        <div className="py-3.5 flex items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <label
              htmlFor="consent-error-reporting"
              className="text-sm font-medium text-foreground block cursor-pointer"
            >
              Error Reporting
            </label>
            <p className="text-xs text-muted-foreground">
              Sentry crash diagnostics
            </p>
          </div>
          <Switch
            id="consent-error-reporting"
            aria-label="Toggle Error Reporting"
            checked={draftErrorReporting}
            onCheckedChange={setDraftErrorReporting}
            className="min-h-0 shrink-0 border border-border data-[state=unchecked]:bg-muted [&>span]:bg-foreground data-[state=checked]:[&>span]:bg-primary-foreground"
          />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <Button
          type="button"
          onClick={acceptAll}
          className="w-full min-h-[44px] rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium"
        >
          Accept All
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={rejectAll}
          className="w-full min-h-[44px] rounded-xl border-border bg-transparent text-foreground hover:bg-muted hover:text-foreground text-sm font-medium"
        >
          Reject All
        </Button>

        <div className="pt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <button
            type="button"
            onClick={() =>
              savePreferences({
                analytics: draftAnalytics,
                errorReporting: draftErrorReporting,
              })
            }
            className="min-h-[44px] px-2 text-xs font-medium text-foreground hover:text-primary transition-colors"
          >
            Save Preferences
          </button>
          <span aria-hidden="true" className="text-muted-foreground/60 text-xs">
            •
          </span>
          <PolicyLink to="/privacy" onNavigate={closePreferences}>
            Privacy Policy
          </PolicyLink>
          <span aria-hidden="true" className="text-muted-foreground/60 text-xs">
            •
          </span>
          <PolicyLink to="/cookie-policy" onNavigate={closePreferences}>
            Cookie Policy
          </PolicyLink>
        </div>
      </div>
    </>
  );
}

export function CookieConsentListener() {
  const {
    consent,
    analytics,
    errorReporting,
    isPreferencesOpen,
    acceptAll,
    rejectAll,
    savePreferences,
    openPreferences,
    closePreferences,
  } = useCookieConsent();

  useEffect(() => {
    applyTelemetryConsent({ status: consent, analytics, errorReporting });
  }, [consent, analytics, errorReporting]);

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === CONSENT_STORAGE_KEY || event.key === null) {
        syncConsentFromStorage();
      }
    }

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const showBanner = consent === 'pending' && !isPreferencesOpen;

  return (
    <>
      {analytics && (
        <>
          <Analytics />
          <SpeedInsights />
        </>
      )}

      {showBanner && (
        <div
          role="region"
          aria-label="Cookie consent"
          className="fixed inset-x-0 bottom-0 z-50 px-3 pb-3 sm:px-6 sm:pb-4 pointer-events-none"
        >
          <div className="pointer-events-auto mx-auto w-full max-w-2xl rounded-2xl border border-border bg-card/95 p-4 text-card-foreground shadow-lg backdrop-blur-md">
            <div className="space-y-1.5">
              <h2 className="font-body text-base font-semibold text-foreground">
                Privacy &amp; Cookie Preferences
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                We only load analytics and crash reporting after you choose. Essential storage keeps your theme, timezone, and session working.
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={openPreferences}
                className="w-full sm:w-auto min-h-[44px] rounded-xl text-foreground hover:bg-muted"
              >
                Preferences
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={rejectAll}
                className="w-full sm:w-auto min-h-[44px] rounded-xl border-border bg-transparent text-foreground hover:bg-muted hover:text-foreground"
              >
                Reject All
              </Button>
              <Button
                type="button"
                onClick={acceptAll}
                className="w-full sm:w-auto min-h-[44px] rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Accept All
              </Button>
            </div>
          </div>
        </div>
      )}

      <Sheet
        open={isPreferencesOpen}
        onOpenChange={(open) => {
          if (open) {
            openPreferences();
          } else {
            closePreferences();
          }
        }}
      >
        <SheetContent
          side="bottom"
          className="mx-auto w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-2xl border-t border-x border-border bg-card px-5 pt-6 pb-6 text-card-foreground"
        >
          <PreferencesSheetBody
            key={`${isPreferencesOpen}-${analytics}-${errorReporting}`}
            analytics={analytics}
            errorReporting={errorReporting}
            acceptAll={acceptAll}
            rejectAll={rejectAll}
            savePreferences={savePreferences}
            closePreferences={closePreferences}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
