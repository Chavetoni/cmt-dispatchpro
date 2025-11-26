/**
 * Data Mapper for Google Calendar <-> App Models
 *
 * Handles bidirectional conversion between our internal Job/SchedulerEvent
 * types and Google Calendar event format.
 */

import type { Job, SchedulerEvent } from '@/types';
import type { GoogleCalendarEvent, GoogleCalendarEventInput } from './types';

/**
 * Default timezone for calendar events
 * TODO: Could be made configurable via environment variable
 */
const DEFAULT_TIMEZONE = 'America/New_York';

/**
 * Google Calendar color IDs mapped to job types
 * See available colors: https://developers.google.com/calendar/api/v3/reference/colors
 *
 * Color IDs: 1=Lavender, 2=Sage, 3=Grape, 4=Flamingo, 5=Banana,
 * 6=Tangerine, 7=Peacock, 8=Graphite, 9=Blueberry, 10=Basil, 11=Tomato
 */
const JOB_TYPE_COLORS: Record<string, string> = {
  'Concrete Test': '9', // Blueberry (blue)
  'Soil Density': '10', // Basil (green)
  'Asphalt Coring': '11', // Tomato (red)
  'Rebar Inspection': '6', // Tangerine (orange)
  Fireproofing: '3', // Grape (purple)
  General: '8', // Graphite (gray)
};

/**
 * Map Google Calendar colorId back to hex colors for UI display
 */
const COLOR_ID_TO_HEX: Record<string, string> = {
  '1': '#7986CB', // Lavender
  '2': '#33B679', // Sage
  '3': '#8E24AA', // Grape (purple)
  '4': '#E67C73', // Flamingo
  '5': '#F6BF26', // Banana
  '6': '#F97316', // Tangerine (orange)
  '7': '#039BE5', // Peacock
  '8': '#616161', // Graphite
  '9': '#3B82F6', // Blueberry (blue)
  '10': '#22C55E', // Basil (green)
  '11': '#EF4444', // Tomato (red)
};

/**
 * Convert a Job to a Google Calendar event input
 *
 * @param job - The internal Job object
 * @param techId - Optional technician ID to store in extended properties
 * @returns Google Calendar event input ready for API
 */
export function jobToGoogleEvent(
  job: Job,
  techId?: string
): GoogleCalendarEventInput {
  // Parse date and time, with fallbacks
  let startDateTime: string;

  if (job.date && job.time) {
    // Combine date and time into ISO string
    startDateTime = `${job.date}T${job.time}:00`;
  } else if (job.date) {
    // Date only, default to 9 AM
    startDateTime = `${job.date}T09:00:00`;
  } else {
    // No date, use current time
    startDateTime = new Date().toISOString();
  }

  // Parse duration (expects format like "4 hours" or "4")
  const durationMatch = job.duration.match(/(\d+)/);
  const durationHours = durationMatch ? parseInt(durationMatch[1], 10) : 4;

  // Calculate end time
  const startDate = new Date(startDateTime);
  const endDate = new Date(startDate.getTime() + durationHours * 60 * 60 * 1000);

  // Format as ISO strings for the API
  const formatDateTime = (date: Date): string => {
    return date.toISOString().replace('Z', '');
  };

  return {
    summary: `${job.id} - ${job.title}`,
    description: [
      `Job Type: ${job.type}`,
      `Status: ${job.status}`,
      `Duration: ${job.duration}`,
      job.location ? `Location: ${job.location}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    location: job.location || undefined,
    start: {
      dateTime: formatDateTime(startDate),
      timeZone: DEFAULT_TIMEZONE,
    },
    end: {
      dateTime: formatDateTime(endDate),
      timeZone: DEFAULT_TIMEZONE,
    },
    extendedProperties: {
      private: {
        jobId: job.id,
        techId: techId || '',
        jobType: job.type,
        status: job.status,
      },
    },
    colorId: JOB_TYPE_COLORS[job.type] || JOB_TYPE_COLORS['General'],
  };
}

/**
 * Convert a Google Calendar event to a Job
 *
 * @param event - The Google Calendar event
 * @returns Internal Job object
 */
export function googleEventToJob(event: GoogleCalendarEvent): Job {
  const props = event.extendedProperties?.private;

  // Parse dates
  const startDate = new Date(event.start.dateTime);
  const endDate = new Date(event.end.dateTime);
  const durationHours = Math.round(
    (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60)
  );

  // Extract job ID and title from summary
  // Expected format: "JOB-1234 - Some Title"
  let jobId = props?.jobId || event.id;
  let title = event.summary;

  const summaryMatch = event.summary.match(/^([A-Z]+-\d+)\s*-\s*(.+)$/);
  if (summaryMatch) {
    jobId = props?.jobId || summaryMatch[1];
    title = summaryMatch[2];
  }

  return {
    id: jobId,
    title: title,
    location: event.location || '',
    type: props?.jobType || 'General',
    duration: `${durationHours} hours`,
    status: (props?.status as 'Unassigned' | 'Assigned') || 'Assigned',
    date: startDate.toISOString().split('T')[0],
    time: startDate.toTimeString().slice(0, 5),
    googleEventId: event.id,
  };
}

/**
 * Convert a Google Calendar event to a SchedulerEvent for Gantt display
 *
 * @param event - The Google Calendar event
 * @param techId - The technician ID this event is assigned to
 * @param date - The date to display this event on (for multi-day views)
 * @returns Internal SchedulerEvent object
 */
export function googleEventToSchedulerEvent(
  event: GoogleCalendarEvent,
  techId: string,
  date?: string
): SchedulerEvent {
  const startDate = new Date(event.start.dateTime);
  const endDate = new Date(event.end.dateTime);

  // Calculate start hour as decimal (e.g., 9:30 = 9.5)
  const startHour = startDate.getHours() + startDate.getMinutes() / 60;

  // Calculate duration in hours
  const durationHours =
    (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60);

  // Get color from colorId, fallback to brand orange
  const color = event.colorId
    ? COLOR_ID_TO_HEX[event.colorId] || '#F97316'
    : '#F97316';

  return {
    id: event.id,
    techId: techId,
    title: event.summary,
    startHour: startHour,
    durationHours: durationHours,
    color: color,
    googleEventId: event.id,
    date: date || startDate.toISOString().split('T')[0],
  };
}

/**
 * Get the hex color for a job type
 *
 * @param jobType - The job type string
 * @returns Hex color string
 */
export function getColorForJobType(jobType: string): string {
  const colorId = JOB_TYPE_COLORS[jobType] || JOB_TYPE_COLORS['General'];
  return COLOR_ID_TO_HEX[colorId] || '#616161';
}

/**
 * Check if a Google Calendar event was created by our app
 *
 * @param event - The Google Calendar event
 * @returns True if the event has our custom extended properties
 */
export function isAppCreatedEvent(event: GoogleCalendarEvent): boolean {
  return !!event.extendedProperties?.private?.jobId;
}

/**
 * Extract technician ID from a Google Calendar event
 *
 * @param event - The Google Calendar event
 * @returns The technician ID or undefined
 */
export function getTechIdFromEvent(
  event: GoogleCalendarEvent
): string | undefined {
  return event.extendedProperties?.private?.techId || undefined;
}
