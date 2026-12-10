import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Flag, Calendar, Clock, CheckCircle, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Race } from '@/data/types';
import { useTimezone } from '@/hooks/useTimezone';
import { useActiveSeasonId, useRaces } from '@/hooks/useWecData';
import { Skeleton } from '@/components/ui/skeleton';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/**
 * Displays a countdown to the first future race in the available calendar,
 * excluding completed, cancelled, and postponed races.
 */
const CountdownWidget = () => {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [hasUpcomingRace, setHasUpcomingRace] = useState(true);
  const [fallbackRaces, setFallbackRaces] = useState<Race[] | null>(null);
  const [fallbackLoading, setFallbackLoading] = useState(false);
  const { convertTime } = useTimezone();

  const { seasonId, loading: seasonLoading } = useActiveSeasonId();
  const { data: dbRaces, loading: racesLoading } = useRaces(seasonId);
  const isRacesLoading = seasonLoading || racesLoading;

  const hasDbRaces = Boolean(dbRaces && dbRaces.length > 0);

  const dbUpcomingRace = useMemo(() => {
    if (!hasDbRaces || !dbRaces) return undefined;
    const now = new Date();
    return dbRaces.find(r => {
      const d = r.date || (r as Record<string, unknown>).scheduled_date as string;
      return d && new Date(d) > now && r.status !== 'completed' && r.status !== 'cancelled' && r.status !== 'postponed';
    });
  }, [dbRaces, hasDbRaces]);

  const dbLastCompletedRace = useMemo(() => {
    if (!hasDbRaces || !dbRaces) return undefined;
    return [...dbRaces].reverse().find(r => r.status === 'completed');
  }, [dbRaces, hasDbRaces]);

  const needsFallback = !isRacesLoading && (!hasDbRaces || (!dbUpcomingRace && !dbLastCompletedRace));

  useEffect(() => {
    if (!needsFallback || fallbackRaces !== null) {
      return;
    }

    let cancelled = false;
    setFallbackLoading(true);

    import('@/data/seasons/2026Races')
      .then(({ races2026 }) => {
        if (!cancelled) {
          setFallbackRaces(races2026);
        }
      })
      .catch((err) => {
        console.error('Failed to load fallback countdown races:', err);
        if (!cancelled) {
          setFallbackRaces([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setFallbackLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [needsFallback, fallbackRaces]);

  const nextRace = useMemo(() => {
    const raceList = hasDbRaces ? dbRaces : (fallbackRaces ?? []);
    const now = new Date();
    const upcoming = raceList.find(r => {
      const d = r.date || (r as Record<string, unknown>).scheduled_date as string;
      return d && new Date(d) > now && r.status !== 'completed' && r.status !== 'cancelled' && r.status !== 'postponed';
    });
    if (!upcoming) return undefined;

    return {
      ...upcoming,
      id: upcoming.id,
      name: upcoming.name,
      flag: upcoming.flag ?? '🏁',
      circuit: upcoming.circuit,
      date: upcoming.date || (upcoming as Record<string, unknown>).scheduled_date as string,
      duration: upcoming.duration || `${(upcoming as Record<string, unknown>).duration_hours || 6} Hours`,
      sessions: upcoming.sessions,
    };
  }, [dbRaces, hasDbRaces, fallbackRaces]);

  const lastCompletedRace = useMemo(() => {
    if (dbLastCompletedRace) return dbLastCompletedRace;
    if (!fallbackRaces) return undefined;
    return [...fallbackRaces].reverse().find(r => r.status === 'completed');
  }, [dbLastCompletedRace, fallbackRaces]);
  
  useEffect(() => {
    if (!nextRace) {
      setHasUpcomingRace(false);
      return;
    }
    
    const calculateTimeLeft = () => {
      const raceSession = nextRace.sessions?.find(s => s.type === 'Race');
      const targetStr = raceSession
        ? `${raceSession.date}T${raceSession.startTime}:00`
        : `${nextRace.date}T11:00:00`;
      const target = new Date(targetStr);

      const now = new Date();
      const difference = target.getTime() - now.getTime();
      
      if (difference > 0) {
        setHasUpcomingRace(true);
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      } else {
        setHasUpcomingRace(false);
      }
    };
    
    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(timer);
  }, [nextRace]);

  const TimeBlock = ({ value, label }: { value: number; label: string }) => (
    <motion.div 
      className="flex flex-col items-center"
      whileHover={{ scale: 1.05 }}
    >
      <div className="glass-card px-2 py-2 md:px-6 md:py-4 min-w-[55px] md:min-w-[90px] text-center border-primary/30">
        <span className="font-racing text-2xl md:text-4xl font-bold text-foreground">
          {value.toString().padStart(2, '0')}
        </span>
      </div>
      <span className="text-xs md:text-sm text-muted-foreground mt-2 uppercase tracking-wider">
        {label}
      </span>
    </motion.div>
  );

  if (isRacesLoading || fallbackLoading || (needsFallback && fallbackRaces === null)) {
    return (
      <motion.div
        className="glass-card p-6 md:p-8 relative overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-8 w-64 max-w-full" />
              <Skeleton className="h-4 w-48 max-w-full" />
            </div>
            <div className="flex gap-2 md:gap-4">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-14 md:h-20 md:w-20 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // If no upcoming races, show season complete message
  if (!nextRace || !hasUpcomingRace) {
    return (
      <motion.div 
        className="glass-card p-6 md:p-8 relative overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 pointer-events-none" />
        
        <div className="relative z-10 text-center py-4">
          <div className="flex items-center justify-center gap-2 mb-4">
            <CheckCircle className="w-6 h-6 text-primary" />
            <span className="text-sm uppercase tracking-widest text-muted-foreground">2025 Season Complete</span>
          </div>
          
          <h2 className="text-xl md:text-2xl lg:text-3xl 3xl:text-4xl font-bold text-foreground mb-2">
            2026 Season Coming Soon
          </h2>
          <p className="text-muted-foreground mb-4">
            No upcoming race is currently scheduled.
          </p>
          
          {lastCompletedRace && (
            <Link 
              to={`/race/${lastCompletedRace.id}`}
              className="inline-flex items-center gap-4 text-sm text-muted-foreground hover:text-foreground transition-colors group"
            >
              <span className="flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-primary" />
                Last Race: {lastCompletedRace.name}
              </span>
              {lastCompletedRace.winner && (
                <span className="text-primary font-medium">
                  Winner: {lastCompletedRace.winner}
                </span>
              )}
              <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <Link to={`/race/${nextRace.id}`}>
      <motion.div 
        className="glass-card p-6 md:p-8 relative overflow-hidden group cursor-pointer hover:border-primary/50 transition-colors"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Background glow effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 pointer-events-none" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Flag className="w-4 h-4 text-primary" />
            <span className="text-xs uppercase tracking-widest text-muted-foreground">Next Race</span>
            <ChevronRight className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
          </div>
          
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <h2 className="text-xl md:text-2xl lg:text-3xl 3xl:text-4xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                {nextRace.name}
              </h2>
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="text-lg">{nextRace.flag}</span>
                  {nextRace.circuit}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  {(() => {
                    const [y, m, d] = nextRace.date.split('-').map(Number);
                    return new Date(y, m - 1, d).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric',
                      year: 'numeric'
                    });
                  })()}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {nextRace.duration}
                </span>
              </div>
            </div>
            
            <div className="flex gap-2 justify-between md:gap-4">
              <TimeBlock value={timeLeft.days} label="Days" />
              <TimeBlock value={timeLeft.hours} label="Hours" />
              <TimeBlock value={timeLeft.minutes} label="Mins" />
              <TimeBlock value={timeLeft.seconds} label="Secs" />
            </div>
          </div>
        </div>

        {/* Feature 2: Session breakdown */}
        {nextRace.sessions && nextRace.sessions.length > 0 && (
          <div className="relative z-10 mt-6 pt-4 border-t border-border/50">
            <h3 className="text-sm font-medium text-foreground mb-3">Session Schedule</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {nextRace.sessions.map((session, index) => (
                <div key={index} className="bg-muted/30 rounded p-2 text-xs border border-border/30">
                  <div className="font-medium text-primary mb-1">{session.type}</div>
                  <div className="text-muted-foreground">
                    {new Date(session.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </div>
                  <div className="text-muted-foreground font-mono">
                    {convertTime(session.date, session.startTime, nextRace.circuit)} - {convertTime(session.date, session.endTime, nextRace.circuit)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </Link>
  );
};

export default CountdownWidget;
