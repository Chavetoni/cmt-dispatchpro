/**
 * Event Color Utilities
 *
 * Centralized color mapping for calendar events based on job type or priority.
 */

import type { GoogleCalendarEvent } from '@/services/google-calendar';

/**
 * Color classes for full event display (calendar view)
 */
export interface EventColorClasses {
  bg: string;
  border: string;
  text: string;
}

/**
 * Full color mapping for event types - used in CalendarView for event cards
 */
const EVENT_COLOR_CLASSES: Record<string, EventColorClasses> = {
  'Concrete Test': { bg: 'bg-blue-500/20', border: 'border-blue-500/50', text: 'text-blue-300' },
  'Soil Density': { bg: 'bg-purple-500/20', border: 'border-purple-500/50', text: 'text-purple-300' },
  'Asphalt Coring': { bg: 'bg-orange-500/20', border: 'border-orange-500/50', text: 'text-orange-300' },
  'Rebar Inspection': { bg: 'bg-green-500/20', border: 'border-green-500/50', text: 'text-green-300' },
  'Fireproofing': { bg: 'bg-red-500/20', border: 'border-red-500/50', text: 'text-red-300' },
  default: { bg: 'bg-brand-orange/20', border: 'border-brand-orange/50', text: 'text-brand-orange' },
};

/**
 * Simple dot color classes - used for calendar indicators
 */
const EVENT_DOT_COLORS: Record<string, string> = {
  'Concrete Test': 'bg-blue-500',
  'Soil Density': 'bg-purple-500',
  'Asphalt Coring': 'bg-orange-500',
  'Rebar Inspection': 'bg-green-500',
  'Fireproofing': 'bg-red-500',
  default: 'bg-brand-orange',
};

/**
 * Default gradient for events (brand orange)
 */
const DEFAULT_GRADIENT = 'linear-gradient(135deg, #FF6129 0%, #FC3B00 100%)';

/**
 * Get the job type from an event's extended properties
 */
function getJobType(event: GoogleCalendarEvent): string | undefined {
  return event.extendedProperties?.private?.jobType;
}

/**
 * Get full color classes for an event (bg, border, text)
 * Used in CalendarView for styled event cards
 */
export function getEventColorClasses(event: GoogleCalendarEvent): EventColorClasses {
  const jobType = getJobType(event);
  return EVENT_COLOR_CLASSES[jobType || ''] || EVENT_COLOR_CLASSES.default;
}

/**
 * Get dot color class for an event
 * Used in DashboardCalendar and MiniCalendarPicker for indicator dots
 */
export function getEventDotColor(event: GoogleCalendarEvent): string {
  const jobType = getJobType(event);
  return EVENT_DOT_COLORS[jobType || ''] || EVENT_DOT_COLORS.default;
}

/**
 * Get gradient background for an event (uses brand gradient)
 */
export function getEventGradient(_event: GoogleCalendarEvent): string {
  return DEFAULT_GRADIENT;
}
