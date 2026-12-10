export type RaceBadgeStatus = 'done' | 'live' | 'next' | 'upcoming' | 'postponed' | 'cancelled'

export interface RaceForStatus {
  id: string
  scheduled_date: string       // "YYYY-MM-DD"
  start_time_utc?: string      // "HH:MM:SS" — may not exist yet, default to "11:00:00"
  duration_hours: number
  status: 'scheduled' | 'completed' | 'cancelled' | 'postponed' | string
}

const DEFAULT_START_TIME_UTC = '11:00:00'
const DEFAULT_DURATION_HOURS = 6
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2}))?$/

function parseRaceStart(scheduledDate: unknown, startTimeUtc: unknown): Date | null {
  if (typeof scheduledDate !== 'string') return null
  const dateMatch = DATE_PATTERN.exec(scheduledDate.trim())
  if (!dateMatch) return null

  const year = Number(dateMatch[1])
  const month = Number(dateMatch[2])
  const day = Number(dateMatch[3])

  const rawTime =
    typeof startTimeUtc === 'string' && startTimeUtc.trim().length > 0
      ? startTimeUtc.trim()
      : DEFAULT_START_TIME_UTC

  const timeMatch = TIME_PATTERN.exec(rawTime)
  if (!timeMatch) return null

  const hours = Number(timeMatch[1])
  const minutes = Number(timeMatch[2])
  const seconds = timeMatch[3] ? Number(timeMatch[3]) : 0
  if (hours > 23 || minutes > 59 || seconds > 59) return null

  const normalizedTime = `${timeMatch[1]}:${timeMatch[2]}:${timeMatch[3] ?? '00'}`
  const start = new Date(`${scheduledDate.trim()}T${normalizedTime}Z`)

  if (
    Number.isNaN(start.getTime()) ||
    start.getUTCFullYear() !== year ||
    start.getUTCMonth() !== month - 1 ||
    start.getUTCDate() !== day
  ) {
    return null
  }

  return start
}

/**
 * Classifies a race against its UTC start and duration, defaulting to 11:00 UTC.
 * Completed races are always done; both endpoints of the race window are live.
 */
function getRaceWindowStatus(race: RaceForStatus, now: Date): 'done' | 'live' | 'upcoming' {
  if (race.status === 'completed') return 'done'

  const start = parseRaceStart(race.scheduled_date, race.start_time_utc)
  if (!start) return 'upcoming'

  const durationHours =
    typeof race.duration_hours === 'number' &&
    Number.isFinite(race.duration_hours) &&
    race.duration_hours >= 0
      ? race.duration_hours
      : DEFAULT_DURATION_HOURS

  const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000)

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
  races: RaceForStatus[]
): Map<string, RaceBadgeStatus> {
  const now = new Date()
  const result = new Map<string, RaceBadgeStatus>()

  if (!Array.isArray(races)) return result

  const validRaces = races.filter(
    (r): r is RaceForStatus =>
      Boolean(r && typeof r === 'object' && typeof r.id === 'string' && r.id.length > 0)
  )

  // First pass
  const computed = validRaces.map(r => {
    const start = parseRaceStart(r.scheduled_date, r.start_time_utc)
    return {
      id: r.id,
      status: r.status === 'cancelled'
        ? 'cancelled' as const
        : r.status === 'postponed'
        ? 'postponed' as const
        : getRaceWindowStatus(r, now),
      startMs: start ? start.getTime() : null,
    }
  })

  // Find single "next" race — earliest upcoming with a valid start timestamp
  const nextRace = computed
    .filter((r): r is typeof r & { startMs: number } => r.status === 'upcoming' && r.startMs !== null)
    .sort((a, b) => a.startMs - b.startMs)[0]

  computed.forEach(r => {
    if (r.status === 'upcoming' && r.id === nextRace?.id) {
      result.set(r.id, 'next')
    } else {
      result.set(r.id, r.status)
    }
  })

  return result
}
