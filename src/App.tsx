import { AUTH_ENABLED } from '@/lib/featureFlags';
import { capturePageview } from '@/lib/posthog';
import { getStoredConsent } from '@/lib/consent';
import { Toaster } from "@/components/ui/toaster";

import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import { ThemeProvider } from "next-themes";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { SeasonProvider } from "@/contexts/SeasonContext";
import { SkeletonBox } from "@/components/PageSkeleton";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { CookieConsentListener } from "@/components/CookieConsentListener";

// Keep Index as eager (it's the first page)
import Index from "./pages/Index";

import Header from "@/components/Header";

// Lazy load everything else
const Auth = lazy(() => import("./pages/Auth"));
const Drivers = lazy(() => import("./pages/Drivers"));
const DriverProfile = lazy(() => import("./pages/DriverProfile"));
const Teams = lazy(() => import("./pages/Teams"));
const Circuits = lazy(() => import("./pages/Circuits"));
const CircuitDetail = lazy(() => import("./pages/CircuitDetail"));
const TeamProfile = lazy(() => import("./pages/TeamProfile"));
const Schedule = lazy(() => import("./pages/Schedule"));
const RaceProfile = lazy(() => import("./pages/RaceProfile"));
const Standings = lazy(() => import("./pages/Standings"));
const Championship = lazy(() => import("./pages/Championship"));
const Settings = lazy(() => import("./pages/Settings"));
const Favorites = lazy(() => import("./pages/Favorites"));
const Timeline = lazy(() => import("./pages/Timeline"));
const LeMans = lazy(() => import("./pages/LeMans"));
const Manufacturers = lazy(() => import("./pages/Manufacturers"));
const Notifications = lazy(() => import("./pages/Notifications"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const CookiePolicy = lazy(() => import("./pages/CookiePolicy"));
const CookiePreferencesPage = lazy(() => import("./pages/CookiePreferencesPage"));
const DriverComparison = lazy(() => import('./pages/DriverComparison'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Dsar = lazy(() => import('./pages/Dsar'));
const Terms = lazy(() => import('./pages/Terms'));


const RequireAuth = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (!AUTH_ENABLED) return <>{children}</>;

  if (loading) return null;
  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
};

const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="space-y-3 w-full max-w-md px-4">
      <SkeletonBox className="h-8 w-1/2 mx-auto" />
      <SkeletonBox className="h-4 w-3/4 mx-auto" />
      <div className="grid gap-3 mt-6">
        {[1,2,3].map(i => <SkeletonBox key={i} className="h-16 w-full rounded-xl" />)}
      </div>
    </div>
  </div>
);


const PageTracker = () => {
  const location = useLocation();
  useEffect(() => {
    if (getStoredConsent()?.status === 'accepted') {
      capturePageview();
    }
  }, [location]);
  return null;
};

// React Router leaves the scroll offset alone on a client-side navigation, so a
// long page hands its position to the next one and /privacy or /terms opened
// mid-document. Reset to the top on every path change, but leave a hash target
// alone: a link to /#section must still land on that section.
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const scrollToHashTarget = () => {
      if (!hash) return false;
      try {
        const target = document.querySelector(hash);
        if (target) {
          target.scrollIntoView();
          return true;
        }
      } catch {
        // A malformed hash is not a valid selector; fall through to the top.
      }
      return false;
    };

    if (!scrollToHashTarget()) window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
};

const RouteWrapper = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  // Pages render <Header />, whose desktop sidebar is fixed and 80px / 256px / 288px wide.
  // Auth is the only route that renders no Header, so it keeps the full width.
  const hasSidebar = location.pathname !== '/auth';
  return (
    <div
      key={location.pathname}
      className={hasSidebar ? 'md:pl-20 lg:pl-64 3xl:pl-72' : undefined}
    >
      {children}
    </div>
  );
};

export const AppProviders = ({ children }: { children: React.ReactNode }) => (
  <>
    <CookieConsentListener />
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      enableColorScheme
      disableTransitionOnChange
    >
      <AuthProvider>
        <SeasonProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            {children}
          </TooltipProvider>
        </SeasonProvider>
      </AuthProvider>
    </ThemeProvider>
    <SpeedInsights />
  </>
);

export const AppRoutes = () => (
  <>
          <ScrollToTop />
          <Suspense fallback={<PageLoader />}>
            <PageTracker />
            <RouteWrapper><Routes>
                <Route path="/" element={<Index />} />
                <Route path="/auth" element={<Auth />} />
              <Route path="/drivers" element={<Drivers />} />
              <Route path="/drivers/:id" element={<DriverProfile />} />
              <Route path="/teams" element={<Teams />} />
              <Route path="/teams/:id" element={<TeamProfile />} />
              <Route path="/circuits" element={<Circuits />} />
              <Route path="/circuit/:id" element={<CircuitDetail />} />
              <Route path="/schedule" element={<Schedule />} />
              <Route path="/race/:id" element={<RaceProfile />} />
              <Route path="/standings" element={<Standings />} />
              <Route path="/championship" element={<Championship />} />
              <Route path="/settings" element={
                <RequireAuth>
                  <Settings />
                </RequireAuth>
              } />
              <Route path="/favorites" element={
                <RequireAuth>
                  <Favorites />
                </RequireAuth>
              } />
              <Route path="/timeline" element={<Timeline />} />
              <Route path="/le-mans" element={<LeMans />} />
              <Route path="/manufacturers" element={<Manufacturers />} />
              <Route path="/notifications" element={
                <Suspense fallback={<><Header /><PageLoader /></>}>
                  <Notifications />
                </Suspense>
              } />
              <Route path="/privacy" element={
                <Suspense fallback={<><Header /></>}>
                  <PrivacyPolicy />
                </Suspense>
              } />
              <Route path="/cookie-policy" element={
                <Suspense fallback={<><Header /></>}>
                  <CookiePolicy />
                </Suspense>
              } />
              <Route path="/cookie-preferences" element={
                <Suspense fallback={<><Header /></>}>
                  <CookiePreferencesPage />
                </Suspense>
              } />
              <Route path="/compare" element={
                <Suspense fallback={<><Header /><PageLoader /></>}>
                  <DriverComparison />
                </Suspense>
              } />
              <Route path="/reset-password" element={
                <Suspense fallback={<div />}>
                  <ResetPassword />
                </Suspense>
              } />
              <Route path="/data-request" element={
                <Suspense fallback={<><Header /><PageLoader /></>}>
                  <Dsar />
                </Suspense>
              } />
              <Route path="/terms" element={
                <Suspense fallback={<><Header /><PageLoader /></>}>
                  <Terms />
                </Suspense>
              } />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes></RouteWrapper>
          </Suspense>
  </>
);

const App = () => (
  <AppProviders>
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  </AppProviders>
);

export default App;
