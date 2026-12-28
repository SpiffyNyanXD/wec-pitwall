export type RaceBadgeStatus = 'done' | 'live' | 'next' | 'upcoming' | 'postponed' | 'cancelled'

interface RaceForStatus {
  id: string
  scheduled_date: string       // "YYYY-MM-DD"
  start_time_utc?: string      // "HH:MM:SS" — may not exist yet, default to "11:00:00"
  end_date?: string            // last calendar day, for events without a confirmed time
  duration_hours: number
  status: 'scheduled' | 'completed' | 'cancelled' | 'postponed' | string
}

/**
 * Classifies a race against its UTC start and duration, defaulting to 11:00 UTC.
 * Completed races are always done; both endpoints of the race window are live.
 */
function getRaceWindowStatus(race: RaceForStatus, now: Date): 'done' | 'live' | 'upcoming' {
  if (race.status === 'completed') return 'done'

  const timeStr = race.start_time_utc ?? '11:00:00'
  const start = new Date(`${race.scheduled_date}T${timeStr}Z`)
  const end = new Date(start.getTime() + race.duration_hours * 60 * 60 * 1000)

  if (now >= start && now <= end) return 'live'
  if (now > end) return 'done'   // window passed, DB not updated yet
  return 'upcoming'
}

/**
 * Maps race IDs to badge statuses at the current time, preserving cancellations
 * and postponements and marking only the earliest upcoming race as next.
 *
 * @param races - Races with scheduled dates, durations, and stored statuses.
 * @returns A status for each race ID, or an empty map when no races are supplied.
 */
export function computeAllRaceStatuses(
  races: RaceForStatus[],
  now = new Date(),
  { requireKnownStartForLive = false } = {},
): Map<string, RaceBadgeStatus> {
  const result = new Map<string, RaceBadgeStatus>()

  // First pass
  const today = now.toISOString().slice(0, 10);
  const computed = races.filter(r => !(
    requireKnownStartForLive && !r.start_time_utc && r.status === 'scheduled' &&
    (r.end_date ?? r.scheduled_date) < today
  )).map(r => {
    const normalizedStatus = (r.status ?? '').trim().toLowerCase();
    return {
      id: r.id,
      status: normalizedStatus === 'cancelled' || normalizedStatus === 'canceled'
        ? 'cancelled' as const
        : normalizedStatus === 'postponed'
        ? 'postponed' as const
        : requireKnownStartForLive && !r.start_time_utc && normalizedStatus !== 'completed'
        // The date alone cannot establish that a race is live or finished.
        ? 'upcoming' as const
        : getRaceWindowStatus(r, now),
      date: r.scheduled_date,
      startTime: r.start_time_utc ?? '11:00:00',
    };
  })

  // Find single "next" race — earliest upcoming
  const nextRace = computed
    .filter(r => r.status === 'upcoming')
    .sort((a, b) =>
      new Date(`${a.date}T${a.startTime}Z`).getTime() -
      new Date(`${b.date}T${b.startTime}Z`).getTime()
    )[0]

  computed.forEach(r => {
    if (r.status === 'upcoming' && r.id === nextRace?.id) {
      result.set(r.id, 'next')
    } else {
      result.set(r.id, r.status)
    }
  })

  return result
}
