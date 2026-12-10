import { useState, useEffect, useMemo, useCallback } from 'react';
import { formatInTimeZone, toDate } from 'date-fns-tz';

export type TimezonePreference = 'auto' | 'UTC' | 'Europe/Paris' | 'Asia/Kolkata' | 'Asia/Tokyo' | 'America/Sao_Paulo' | 'America/Chicago' | 'Asia/Riyadh';

export type TimeFormat = '24h' | '12h';

const conversionCache = new Map<string, string>();

export const clearTimezoneConversionCache = () => {
  conversionCache.clear();
};

export const useTimeFormat = () => {
  const [timeFormat, setTimeFormat] = useState<TimeFormat>(
    () => (localStorage.getItem('wec-time-format') as TimeFormat) || '24h'
  );

  const updateTimeFormat = useCallback((format: TimeFormat) => {
    setTimeFormat(format);
    localStorage.setItem('wec-time-format', format);
  }, []);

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

export const useTimezone = () => {
  const [timezone, setTimezone] = useState<TimezonePreference>(() => {
    const saved = localStorage.getItem('wec-timezone');
    return (saved as TimezonePreference) || 'auto';
  });

  useEffect(() => {
    localStorage.setItem('wec-timezone', timezone);
  }, [timezone]);

  const targetTimezone = useMemo(() => {
    if (timezone === 'auto') {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    }
    return timezone;
  }, [timezone]);

  const getTargetTimezone = useCallback(() => targetTimezone, [targetTimezone]);

  const { timeFormat } = useTimeFormat();

  const convertTime = useCallback((dateStr: string, timeStr: string, circuitName: string) => {
    if (!dateStr || !timeStr || !circuitName) return timeStr;
    const cacheKey = `${dateStr}|${timeStr}|${circuitName}|${targetTimezone}|${timeFormat}`;
    const cached = conversionCache.get(cacheKey);
    if (cached !== undefined) {
      return cached;
    }

    try {
      const sourceTimezone = CIRCUIT_TIMEZONES[circuitName] || 'UTC';

      const [hours, minutes] = timeStr.split(':');
      // Create a string that can be parsed as UTC, then we will pretend it's the local time
      // The reliable way to parse a date string as being in a specific timezone in date-fns-tz:
      // We know the date and time in the source timezone.

      const dateTimeString = `${dateStr}T${hours}:${minutes}:00`;

      // Get the UTC time corresponding to the time in the source timezone
      // We parse it assuming it's in the source timezone
      const dateInSourceTZ = toDate(dateTimeString, { timeZone: sourceTimezone });

      // Now format this absolute time into the target timezone
      const formatString = timeFormat === '12h' ? 'hh:mm a' : 'HH:mm';
      const formattedTime = formatInTimeZone(dateInSourceTZ, targetTimezone, formatString);

      conversionCache.set(cacheKey, formattedTime);
      return formattedTime;
    } catch (e) {
      console.error('Error converting time', e);
      return timeStr;
    }
  }, [targetTimezone, timeFormat]);

  return { timezone, setTimezone, getTargetTimezone, convertTime };
};
