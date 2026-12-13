import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SkipLink from '@/components/SkipLink';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { SkeletonBox } from '@/components/PageSkeleton';

const FOOTER_ROUTES = new Set(['/', '/le-mans', '/cookie-preferences']);

export const PageLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="space-y-3 w-full max-w-md px-4">
      <SkeletonBox className="h-8 w-1/2 mx-auto" />
      <SkeletonBox className="h-4 w-3/4 mx-auto" />
      <div className="grid gap-3 mt-6">
        {[1, 2, 3].map((i) => (
          <SkeletonBox key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    </div>
  </div>
);

interface PageLayoutProps {
  showFooter?: boolean;
}

const PageLayout = ({ showFooter }: PageLayoutProps) => {
  const location = useLocation();
  const shouldShowFooter = showFooter ?? FOOTER_ROUTES.has(location.pathname);

  return (
    <div className="min-h-screen flex flex-col bg-background md:pl-20 lg:pl-64 3xl:pl-72">
      <SkipLink />
      <Header />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 focus:outline-none"
      >
        <Suspense fallback={<PageLoader />}>
          <div key={location.pathname}>
            <Outlet />
          </div>
        </Suspense>
      </main>
      {shouldShowFooter && <Footer />}
    </div>
  );
};

export default PageLayout;
