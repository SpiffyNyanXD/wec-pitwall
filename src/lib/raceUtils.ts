const MINUTE_UNIT_PATTERN = /^(\d+)m:(\d+(?:\.\d+)?)$/;
const HMS_PATTERN = /^(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/;
const MS_PATTERN = /^(\d+):(\d{1,2}(?:\.\d+)?)$/;
const SECONDS_PATTERN = /^(\d+(?:\.\d+)?)$/;

export function parseMarginToSeconds(marginStr: string): number | null {
  if (typeof marginStr !== 'string') return null;

  const trimmed = marginStr.trim();
  if (!trimmed || trimmed.toLowerCase().includes('lap')) return null;

  const cleanStr = trimmed.replace(/^\+/, '').replace(/s$/i, '').trim();
  if (!cleanStr) return null;

  const minuteUnitMatch = MINUTE_UNIT_PATTERN.exec(cleanStr);
  if (minuteUnitMatch) {
    const minutes = Number(minuteUnitMatch[1]);
    const seconds = Number(minuteUnitMatch[2]);
    if (!Number.isFinite(minutes) || !Number.isFinite(seconds) || seconds >= 60) return null;
    return minutes * 60 + seconds;
  }

  const hmsMatch = HMS_PATTERN.exec(cleanStr);
  if (hmsMatch) {
    const hours = Number(hmsMatch[1]);
    const minutes = Number(hmsMatch[2]);
    const seconds = Number(hmsMatch[3]);
    if (
      !Number.isFinite(hours) ||
      !Number.isFinite(minutes) ||
      !Number.isFinite(seconds) ||
      minutes >= 60 ||
      seconds >= 60
    ) {
      return null;
    }
    return hours * 3600 + minutes * 60 + seconds;
  }

  const msMatch = MS_PATTERN.exec(cleanStr);
  if (msMatch) {
    const minutes = Number(msMatch[1]);
    const seconds = Number(msMatch[2]);
    if (!Number.isFinite(minutes) || !Number.isFinite(seconds) || seconds >= 60) return null;
    return minutes * 60 + seconds;
  }

  const secondsMatch = SECONDS_PATTERN.exec(cleanStr);
  if (secondsMatch) {
    const seconds = Number(secondsMatch[1]);
    return Number.isFinite(seconds) ? seconds : null;
  }

  return null;
}
