/**
 * Data Mapper for Google Calendar <-> App Models
 *
 * Handles bidirectional conversion between our internal Job/SchedulerEvent
 * types and Google Calendar event format.
 */

import type { Job, SchedulerEvent } from '@/types';
import type { KanbanCard } from '@/contexts/ProjectsContext';
import type { GoogleCalendarEvent, GoogleCalendarEventInput } from './types';
import { getTechnicianAvatar, type TechnicianRef } from '@/data/technicians';
import { formatDateTimeWithOffset } from '@/utils/dateTime';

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
 * Default color for project events (Tangerine/brand orange)
 */
const DEFAULT_PROJECT_COLOR = '6';

/**
 * Convert a KanbanCard (Project) to a Google Calendar event input
 *
 * @param project - The KanbanCard project object
 * @param timezone - Optional timezone (defaults to America/New_York)
 * @returns Google Calendar event input ready for API, or null if missing schedule info
 */
export function projectToGoogleEvent(
  project: KanbanCard
): GoogleCalendarEventInput | null {
  // Require scheduling info to create calendar event
  if (!project.scheduledDate || !project.startTime || !project.endTime) {
    return null;
  }

  // Build RFC3339 datetime strings with embedded timezone offset
  const startDateTime = formatDateTimeWithOffset(project.scheduledDate, project.startTime);
  const endDateTime = formatDateTimeWithOffset(project.scheduledDate, project.endTime);

  // Build description with project details
  const descriptionParts = [
    `Client: ${project.client}`,
    project.location ? `Location: ${project.location}` : '',
  ].filter(Boolean);

  // Add technician names if available
  const techNames = project.technicians.map((t) => t.name).join(', ');
  if (techNames) {
    descriptionParts.push(`Technicians: ${techNames}`);
  }

  // Add description if present
  if (project.description) {
    descriptionParts.push('', project.description);
  }

  return {
    summary: project.title,
    description: descriptionParts.join('\n'),
    location: project.location || undefined,
    start: {
      dateTime: startDateTime,
    },
    end: {
      dateTime: endDateTime,
    },
    extendedProperties: {
      private: {
        projectId: project.id,
        client: project.client,
        status: 'pending',
        techName: project.technicians.map((t) => t.name).join(', '), // Supports multiple technicians
      },
    },
    colorId: DEFAULT_PROJECT_COLOR,
  };
}

/**
 * Check if a Google Calendar event is a project (vs a job)
 *
 * @param event - The Google Calendar event
 * @returns True if the event has a projectId in extended properties
 */
export function isProjectEvent(event: GoogleCalendarEvent): boolean {
  return !!event.extendedProperties?.private?.projectId;
}

/**
 * Helper to parse client from event description (format: "Client: XYZ\n...")
 */
function parseClientFromDescription(description?: string): string | null {
  if (!description) return null;
  const match = description.match(/^Client:\s*(.+)$/m);
  return match ? match[1].trim() : null;
}

/**
 * Convert a Google Calendar event to a KanbanCard (Project)
 *
 * This is the reverse of projectToGoogleEvent() - used to hydrate
 * the Projects board from persisted Google Calendar events.
 *
 * @param event - The Google Calendar event
 * @returns KanbanCard if event has project metadata, null otherwise
 */
export function googleEventToProject(event: GoogleCalendarEvent): KanbanCard | null {
  const props = event.extendedProperties?.private;

  // Only process events created by our app (must have projectId)
  if (!props?.projectId) {
    return null;
  }

  // Parse start/end times
  const startDateTime = event.start?.dateTime || event.start?.date;
  const endDateTime = event.end?.dateTime || event.end?.date;

  if (!startDateTime) {
    return null;
  }

  const startDate = new Date(startDateTime);
  const endDate = endDateTime ? new Date(endDateTime) : startDate;

  // Extract date parts
  const scheduledDate = startDate.toISOString().split('T')[0];
  const startTime = event.start?.dateTime
    ? `${String(startDate.getHours()).padStart(2, '0')}:${String(startDate.getMinutes()).padStart(2, '0')}`
    : undefined;
  const endTime = event.end?.dateTime
    ? `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`
    : undefined;

  // Format display date
  const displayDate = startDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  // Build technicians array from techName (supports comma-separated for multi-select)
  const technicians: TechnicianRef[] = [];
  if (props.techName) {
    const techNames = props.techName.split(',').map((n: string) => n.trim()).filter(Boolean);
    for (const name of techNames) {
      technicians.push({
        name,
        avatar: getTechnicianAvatar(name),
      });
    }
  }

  // Parse client from extended properties or description
  const client = props.client || parseClientFromDescription(event.description) || 'Unknown Client';

  // Check if event is marked as completed
  const isCompleted = props.status === 'completed';

  return {
    id: props.projectId,
    title: event.summary || 'Untitled Project',
    date: displayDate,
    assigneeAvatar: technicians[0]?.avatar || getTechnicianAvatar('U'),
    colorTheme: 'orange', // Default to brand color theme
    client,
    description: event.description || '',
    technicians,
    location: event.location,
    progress: isCompleted ? 100 : 0, // Completed events have 100% progress
    scheduledDate,
    startTime,
    endTime,
    googleEventId: event.id,
    syncStatus: 'synced',
  };
}

/**
 * Convert a Job to a Google Calendar event input
 *
 * @param job - The internal Job object
 * @param techName - Optional technician name to store in extended properties
 * @returns Google Calendar event input ready for API
 */
export function jobToGoogleEvent(
  job: Job,
  techName?: string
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
        techName: techName || '',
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
 * @param techName - The technician name this event is assigned to
 * @param date - The date to display this event on (for multi-day views)
 * @returns Internal SchedulerEvent object
 */
export function googleEventToSchedulerEvent(
  event: GoogleCalendarEvent,
  techName: string,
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
    techName: techName,
    title: event.summary,
    startHour: startHour,
    durationHours: durationHours,
    color: color,
    googleEventId: event.id,
    date: date || startDate.toISOString().split('T')[0],
  };
}

