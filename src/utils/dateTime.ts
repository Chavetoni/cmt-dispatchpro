/**
 * Date/Time Utilities
 *
 * Shared utilities for date and time formatting, especially for
 * Google Calendar API integration.
 */

/**
 * Format a date and time as RFC3339 with embedded timezone offset.
 *
 * This creates unambiguous datetime strings like "2024-01-15T13:00:00-05:00"
 * that Google Calendar interprets correctly without timezone ambiguity.
 *
 * @param dateStr - Date in ISO format: "YYYY-MM-DD"
 * @param timeStr - Time in 24-hour format: "HH:MM"
 * @returns RFC3339 datetime string with timezone offset
 *
 * @example
 * formatDateTimeWithOffset('2024-01-15', '13:00')
 * // Returns: "2024-01-15T13:00:00-05:00" (in EST)
 */
export function formatDateTimeWithOffset(dateStr: string, timeStr: string): string {
  // Create a date object to get the timezone offset
  const date = new Date(`${dateStr}T${timeStr}:00`);
  const offsetMinutes = -date.getTimezoneOffset();
  const offsetHours = Math.floor(Math.abs(offsetMinutes) / 60);
  const offsetMins = Math.abs(offsetMinutes) % 60;
  const offsetSign = offsetMinutes >= 0 ? '+' : '-';
  const offsetStr = `${offsetSign}${String(offsetHours).padStart(2, '0')}:${String(offsetMins).padStart(2, '0')}`;
  return `${dateStr}T${timeStr}:00${offsetStr}`;
}
