import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Home, Calendar, Trophy, ArrowLeft } from 'lucide-react';
import Header from '@/components/Header';

const quickLinks = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/schedule', label: 'Schedule', icon: Calendar },
  { to: '/standings', label: 'Standings', icon: Trophy },
  { to: '/teams', label: 'Teams', icon: Trophy },
];

const NotFound = () => {
  useEffect(() => {
    document.title = "Page Not Found | WEC Pitwall";
  }, []);

  const location = useLocation();

  return (
    <div className="min-h-screen bg-background">
      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <Header />

      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-12 px-4 relative z-10 flex flex-col items-center justify-center min-h-[70vh]">
        <div
          className="text-center max-w-md animate-fade-in"
        >
          {/* 404 Number */}
          <div
            className="mb-6 relative animate-scale-in"
            style={{ animationDelay: '0.1s' }}
          >
            {/* Caveman GIF background */}
            <div
              className="mx-auto rounded-2xl overflow-hidden"
              style={{
                backgroundImage: 'url(https://cdn.dribbble.com/users/285475/screenshots/2083086/dribbble_1.gif)',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                backgroundSize: 'contain',
                height: '280px',
                width: '100%',
                maxWidth: '400px',
              }}
            />
            {/* 404 number overlaid at top of GIF */}
            <div className="absolute top-4 left-0 right-0 flex justify-center">
              <span className="text-7xl md:text-8xl font-bold text-foreground/80">
                404
              </span>
            </div>
          </div>

          <h1
            className="text-2xl md:text-3xl font-bold text-foreground mb-3 animate-fade-in-only"
            style={{ animationDelay: '0.3s' }}
          >
            Off the Racing Line
          </h1>

          <p
            className="text-muted-foreground mb-2 animate-fade-in-only"
            style={{ animationDelay: '0.4s' }}
          >
            This page doesn't exist or has been moved.
          </p>

          <p
            className="text-xs text-muted-foreground/60 mb-8 font-mono animate-fade-in-only"
            style={{ animationDelay: '0.45s' }}
          >
            {location.pathname}
          </p>

          {/* Back button */}
          <div
            className="mb-8 animate-fade-in"
            style={{ animationDelay: '0.5s' }}
          >
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl racing-gradient text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Link>
          </div>

          {/* Quick links */}
          <div
            className="animate-fade-in-only"
            style={{ animationDelay: '0.6s' }}
          >
            <p className="text-xs uppercase tracking-widest text-muted-foreground mb-3">
              Quick Navigation
            </p>
            <div className="grid grid-cols-2 gap-2">
              {quickLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="glass-card p-3 flex items-center gap-2 hover:border-primary/40 transition-colors group"
                >
                  <link.icon className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                    {link.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
