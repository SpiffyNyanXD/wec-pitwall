import SEOHead from "@/components/SEOHead";
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CountdownWidget from '@/components/widgets/CountdownWidget';
import StandingsWidget from '@/components/widgets/StandingsWidget';
import CalendarWidget from '@/components/widgets/CalendarWidget';
import QuickStatsWidget from '@/components/widgets/QuickStatsWidget';
import LastRaceWidget from '@/components/widgets/LastRaceWidget';

const Index = () => {
  const [showBetaBanner, setShowBetaBanner] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('wec-beta-dismissed')) {
      setShowBetaBanner(true);
    }
  }, []);

  const dismissBetaBanner = () => {
    localStorage.setItem('wec-beta-dismissed', '1');
    setShowBetaBanner(false);
  };

  return (
    <div className="min-h-screen bg-background">




            <SEOHead
        title="WEC Pitwall — Fan-Made WEC Companion"
        description="Track WEC standings, race schedules, teams and drivers for the FIA World Endurance Championship."
        url="/"
      />
      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/5 rounded-full blur-3xl" />
      </div>
      
      <Header />
      
      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-6 relative z-10">
        <h1 className="sr-only">WEC Pitwall Dashboard - FIA World Endurance Championship Companion</h1>
        <motion.div 
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {/* Row 1: Countdown spans full width */}
          <div className="col-span-full">
            <CountdownWidget />
          </div>

          {/* Beta banner — dismiss stores in localStorage */}
          {showBetaBanner && (
            <div className="col-span-full flex items-center justify-between gap-2 p-3 rounded-lg bg-primary/10 border border-primary/20 text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <span>WEC Pitwall is in beta — found something? Share feedback:</span>
                <a
                  href="https://forms.gle/YHTZtoX59xzVsoUP9"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center min-h-[44px] md:min-h-0 px-1 text-primary hover:underline font-medium whitespace-nowrap shrink-0"
                >
                  Give Feedback
                </a>
              </div>
              <button
                onClick={dismissBetaBanner}
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 p-2 md:p-1 shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Dismiss banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          
          {/* Row 2: Standings and Calendar */}
          <StandingsWidget />
          <CalendarWidget />

          {/* Row 3: Quick Stats & Last Race */}
          <div className="col-span-full md:col-span-1">
            <QuickStatsWidget />
          </div>
          <div className="col-span-full md:col-span-1">
            <LastRaceWidget />
          </div>
        </motion.div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Index;