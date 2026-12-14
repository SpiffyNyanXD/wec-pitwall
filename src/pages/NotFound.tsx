import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Home, Calendar, Trophy, ArrowLeft } from 'lucide-react';
import Header from '@/components/Header';
import SEOHead from '@/components/SEOHead';

const quickLinks = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/schedule', label: 'Schedule', icon: Calendar },
  { to: '/standings', label: 'Standings', icon: Trophy },
];

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    document.title = "404 — Page not found | WEC Pitwall";
  }, []);

  const telemetry = [
    { label: 'Session', value: 'No session', muted: true },
    { label: 'Route', value: location.pathname, mono: true },
    { label: 'Status', value: 'Off track', accent: true },
    { label: 'Telemetry', value: 'Signal lost', muted: true },
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="404 — Page not found | WEC Pitwall"
        description="That page is not on the timing sheet. Head back to the dashboard, the schedule or the standings."
        noIndex
      />

      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <Header />

      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-10 relative z-10">
        <div className="grid gap-6 md:gap-10 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] items-start">

          {/* Telemetry panel */}
          <motion.aside
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="glass-card p-5"
            aria-label="Page status"
          >
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-4">
              Pit wall telemetry
            </p>
            <dl className="space-y-3">
              {telemetry.map((row) => (
                <div key={row.label} className="flex items-baseline justify-between gap-3 border-b border-border/60 pb-2 last:border-0 last:pb-0">
                  <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    {row.label}
                  </dt>
                  <dd
                    className={[
                      'text-right text-xs truncate max-w-[160px]',
                      row.mono ? 'font-mono tabular-nums' : '',
                      row.accent ? 'text-primary font-semibold' : '',
                      row.muted ? 'text-muted-foreground' : 'text-foreground',
                    ].join(' ')}
                    title={row.value}
                  >
                    {row.accent && (
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary mr-2 align-middle animate-pulse" />
                    )}
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </motion.aside>

          {/* Off-track message */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="relative"
          >
            <div className="relative inline-flex items-center mb-4">
              <div className="absolute -inset-x-5 -inset-y-1 -skew-x-12 bg-primary/10" aria-hidden="true" />
              <span className="relative font-racing text-6xl sm:text-7xl md:text-8xl font-bold tracking-tight text-foreground">
                404
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
              You are off track
            </h1>
            <p className="text-muted-foreground max-w-xl mb-2">
              This page is not on the timing sheet. It may have been moved, retired, or the link
              was mistyped.
            </p>
            <p className="text-xs text-muted-foreground/70 font-mono mb-8 break-all">
              {location.pathname}
            </p>

            <div className="flex flex-wrap items-center gap-3 mb-8">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl racing-gradient text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity min-h-[44px]"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Dashboard
              </Link>
              {quickLinks.slice(1).map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors min-h-[44px]"
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </Link>
              ))}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
