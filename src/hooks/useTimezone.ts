import { useState, useEffect } from 'react';
import { formatInTimeZone, toDate } from 'date-fns-tz';
import { safeGetItem, safeSetItem } from '@/lib/safeStorage';

export type TimezonePreference = 'auto' | 'UTC' | 'Europe/Paris' | 'Asia/Kolkata' | 'Asia/Tokyo' | 'America/Sao_Paulo' | 'America/Chicago' | 'Asia/Riyadh';

export type TimeFormat = '24h' | '12h';

const isTimeFormat = (value: string | null): value is TimeFormat =>
  value === '24h' || value === '12h';

export const useTimeFormat = () => {
  const [timeFormat, setTimeFormat] = useState<TimeFormat>(() => {
    const saved = safeGetItem('wec-time-format');
    return isTimeFormat(saved) ? saved : '24h';
  });

  const updateTimeFormat = (format: TimeFormat) => {
    if (!isTimeFormat(format)) return;
    setTimeFormat(format);
    safeSetItem('wec-time-format', format);
  };

  return { timeFormat, setTimeFormat: updateTimeFormat };
};

export const TIMEZONE_OPTIONS: { value: TimezonePreference; label: string }[] = [
  { value: 'auto', label: 'Local Time (Auto)' },
  { value: 'UTC', label: 'UTC' },
  { value: 'Europe/Paris', label: 'CET/CEST (Europe)' },
  { value: 'America/Chicago', label: 'CST/CDT (US Central)' },
  { value: 'America/Sao_Paulo', label: 'BRT (Brasília)' },
  { value: 'Asia/Riyadh', label: 'AST (Arabia)' },
  { value: 'Asia/Kolkata', label: 'IST (India)' },
  { value: 'Asia/Tokyo', label: 'JST (Japan)' },
];

const VALID_TIMEZONES = new Set<string>(TIMEZONE_OPTIONS.map(option => option.value));

const isTimezonePreference = (value: string | null): value is TimezonePreference =>
  value !== null && VALID_TIMEZONES.has(value);

export const CIRCUIT_TIMEZONES: Record<string, string> = {
  'Lusail International Circuit': 'Asia/Qatar',
  'Autodromo Enzo e Dino Ferrari': 'Europe/Rome',
  'Circuit de Spa-Francorchamps': 'Europe/Brussels',
  'Circuit de la Sarthe': 'Europe/Paris',
  'Interlagos': 'America/Sao_Paulo',
  'Circuit of the Americas': 'America/Chicago',
  'Fuji Speedway': 'Asia/Tokyo',
  'Bahrain International Circuit': 'Asia/Bahrain',
  'Circuit de Barcelona-Catalunya': 'Europe/Madrid',
  'Autodromo Nazionale Monza': 'Europe/Rome'
};

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

const isValidCalendarDate = (dateStr: string): boolean => {
  const match = DATE_PATTERN.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

export const useTimezone = () => {
  const [timezone, setTimezone] = useState<TimezonePreference>(() => {
    const saved = safeGetItem('wec-timezone');
    return isTimezonePreference(saved) ? saved : 'auto';
  });

  useEffect(() => {
    safeSetItem('wec-timezone', timezone);
  }, [timezone]);

  const getTargetTimezone = () => {
    if (timezone === 'auto') {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      } catch {
        return 'UTC';
      }
    }
    return isTimezonePreference(timezone) ? timezone : 'UTC';
  };

  const { timeFormat } = useTimeFormat();

  const convertTime = (dateStr: string, timeStr: string, circuitName: string) => {
    if (typeof timeStr !== 'string') return '';
    if (typeof dateStr !== 'string' || typeof circuitName !== 'string') return timeStr;
    if (!dateStr || !timeStr || !circuitName) return timeStr;

    const trimmedDate = dateStr.trim();
    const trimmedTime = timeStr.trim();
    if (!isValidCalendarDate(trimmedDate)) return timeStr;

    const timeMatch = TIME_PATTERN.exec(trimmedTime);
    if (!timeMatch) return timeStr;

    const hours = Number(timeMatch[1]);
    const minutes = Number(timeMatch[2]);
    const seconds = timeMatch[3] ? Number(timeMatch[3]) : 0;
    if (hours > 23 || minutes > 59 || seconds > 59) return timeStr;

    try {
      const sourceTimezone = CIRCUIT_TIMEZONES[circuitName] || 'UTC';
      const targetTimezone = getTargetTimezone();
      if (!sourceTimezone || !targetTimezone) return timeStr;

      const paddedHours = String(hours).padStart(2, '0');
      const paddedMinutes = String(minutes).padStart(2, '0');
      const paddedSeconds = String(seconds).padStart(2, '0');
      const dateTimeString = `${trimmedDate}T${paddedHours}:${paddedMinutes}:${paddedSeconds}`;

      const dateInSourceTZ = toDate(dateTimeString, { timeZone: sourceTimezone });
      if (Number.isNaN(dateInSourceTZ.getTime())) return timeStr;

      const formatString = timeFormat === '12h' ? 'hh:mm a' : 'HH:mm';
      const formattedTime = formatInTimeZone(dateInSourceTZ, targetTimezone, formatString);

      return formattedTime;
    } catch (e) {
      console.error('Error converting time', e);
      return timeStr;
    }
  };

  return { timezone, setTimezone, getTargetTimezone, convertTime };
};
