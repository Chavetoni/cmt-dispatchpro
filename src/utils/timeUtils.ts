/**
 * Time Utilities
 *
 * Shared functions for time selection and duration calculation
 */

export interface TimeOption {
  value: string; // "HH:MM" format (24-hour)
  label: string; // "9:00 AM" format (12-hour display)
}

/**
 * Generate time options in 15-minute increments for the full 24-hour day
 * Returns 96 options from "00:00" to "23:45"
 */
export function generateTimeOptions(): TimeOption[] {
  const options: TimeOption[] = [];

  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const label = new Date(`2000-01-01T${value}`).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
      options.push({ value, label });
    }
  }

  return options;
}

/**
 * Parse a time string "HH:MM" into total minutes from midnight
 */
export function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Calculate human-readable duration between two times
 * @param startTime - Start time in "HH:MM" format
 * @param endTime - End time in "HH:MM" format
 * @returns Human-readable duration string like "2 hours 30 min" or "Invalid" if end <= start
 */
export function calculateDuration(startTime: string, endTime: string): string {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);

  const totalMinutes = endMinutes - startMinutes;

  if (totalMinutes <= 0) {
    return 'Invalid';
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes} min`;
  }

  if (minutes === 0) {
    return hours === 1 ? '1 hour' : `${hours} hours`;
  }

  const hourStr = hours === 1 ? '1 hour' : `${hours} hours`;
  return `${hourStr} ${minutes} min`;
}

/**
 * Validate that end time is after start time
 * @returns true if the time range is valid (end > start)
 */
export function validateTimeRange(startTime: string, endTime: string): boolean {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);
  return endMinutes > startMinutes;
}

/**
 * Format a time string from "HH:MM" to 12-hour format like "9:00 AM"
 */
export function formatTime12Hour(time: string): string {
  return new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format a Date object to 12-hour time string like "9:00 AM"
 */
export function formatDateTo12Hour(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Parse 24-hour time "HH:MM" into 12-hour components
 */
export function parse24hTo12h(time: string): { hour: number; minute: number; period: 'AM' | 'PM' } {
  const [h, m] = time.split(':').map(Number);
  const minute = m;
  let hour = h % 12;
  if (hour === 0) hour = 12;
  const period: 'AM' | 'PM' = h < 12 ? 'AM' : 'PM';
  return { hour, minute, period };
}

/**
 * Convert 12-hour components back to 24-hour "HH:MM" format
 */
export function format12hTo24h(hour: number, minute: number, period: 'AM' | 'PM'): string {
  let h = hour;
  if (period === 'AM') {
    if (hour === 12) h = 0; // 12 AM = 00:00
  } else {
    if (hour !== 12) h = hour + 12; // PM, not 12 PM
  }
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
