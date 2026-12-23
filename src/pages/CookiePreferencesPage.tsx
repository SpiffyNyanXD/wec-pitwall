import SEOHead from "@/components/SEOHead";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ShieldCheck, RotateCcw, Cookie, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCookieConsent } from "@/hooks/useCookieConsent";

const STATUS_META = {
  accepted: {
    label: "Analytics Accepted",
    className: "bg-green-500/15 text-green-600 dark:text-green-400 border-green-500/30",
    description: "Optional analytics scripts (PostHog, Microsoft Clarity, and Termly) are enabled.",
  },
  rejected: {
    label: "Essential Only",
    className: "bg-muted text-foreground border-border",
    description: "Optional analytics and third-party tracking scripts are blocked.",
  },
  pending: {
    label: "No Preference Saved",
    className: "bg-primary/15 text-primary border-primary/30",
    description: "No third-party tracking scripts load until you choose to accept them.",
  },
} as const;

const CookiePreferencesPage = () => {
  const { consent, updatedAt, acceptAll, rejectAll, resetConsent } = useCookieConsent();
  const statusInfo = STATUS_META[consent];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SEOHead
        title="Cookie Preferences | WEC Pitwall"
        description="Manage your cookie and consent preferences for WEC Pitwall."
        url="/cookie-preferences"
      />
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl pt-12 md:pt-16">
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors mb-6 tap-highlight"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>

          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">Cookie Preferences</h1>
            <Badge variant="outline" className={statusInfo.className}>
              {statusInfo.label}
            </Badge>
          </div>
          <p className="text-muted-foreground max-w-2xl">
            Manage your cookie and consent preferences for WEC Pitwall. Your choice is stored locally in your browser and applied immediately across the site.
          </p>
        </div>

        <div className="space-y-6">
          {/* Current Status & Quick Actions */}
          <div className="glass-card p-6 md:p-8 space-y-6">
            <div className="flex items-start gap-3">
              <Cookie className="w-5 h-5 text-primary mt-0.5 shrink-0" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-foreground">Current setting: {statusInfo.label}</h2>
                <p className="text-sm text-muted-foreground">{statusInfo.description}</p>
                {updatedAt && (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Last updated: {new Date(updatedAt).toLocaleString()}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="button"
                onClick={acceptAll}
                variant={consent === "accepted" ? "default" : "outline"}
                className="gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                Accept All
              </Button>
              <Button
                type="button"
                onClick={rejectAll}
                variant={consent === "rejected" ? "default" : "outline"}
                className="gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                Essential Only
              </Button>
              {consent !== "pending" && (
                <Button
                  type="button"
                  onClick={resetConsent}
                  variant="ghost"
                  className="gap-2 text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="w-4 h-4" />
                  Clear Preference
                </Button>
              )}
            </div>
          </div>

          {/* Categories */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="glass-card p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
                  <h2 className="text-base font-semibold text-foreground">Essential Storage</h2>
                </div>
                <Badge variant="outline" className="border-border text-muted-foreground">
                  Always Active
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Used to remember your display theme, selected season, and this cookie consent preference. No third-party tracking scripts are included.
              </p>
            </div>

            <div className="glass-card p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary shrink-0" />
                  <h2 className="text-base font-semibold text-foreground">Analytics &amp; Diagnostics</h2>
                </div>
                <Badge
                  variant="outline"
                  className={consent === "accepted" ? STATUS_META.accepted.className : STATUS_META.rejected.className}
                >
                  {consent === "accepted" ? "Allowed" : "Blocked"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Loads PostHog, Microsoft Clarity, and Termly asynchronously only after you click Accept All. Nothing is requested before consent is granted.
              </p>
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            Read more in our{" "}
            <Link to="/cookie-policy" className="text-primary hover:underline">
              Cookie Policy
            </Link>{" "}
            and{" "}
            <Link to="/privacy" className="text-primary hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CookiePreferencesPage;
