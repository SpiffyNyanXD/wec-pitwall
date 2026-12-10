import { Suspense, type ReactNode } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '@/components/Header';

interface AppLayoutProps {
  fallback?: ReactNode;
}

const AppLayout = ({ fallback = null }: AppLayoutProps) => {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <Header />
      <div className="min-w-0 flex-1 flex flex-col">
        <Suspense fallback={fallback}>
          <div key={location.pathname} className="min-w-0 flex-1 flex flex-col">
            <Outlet />
          </div>
        </Suspense>
      </div>
    </div>
  );
};

export default AppLayout;
