/**
 * Google Calendar API Type Definitions
 *
 * These types mirror the Google Calendar API v3 response structures.
 * Documentation: https://developers.google.com/calendar/api/v3/reference
 */

/**
 * Event status for tracking project/job lifecycle
 * - pending: Event is scheduled but not started
 * - active: Event is currently in progress
 * - completed: Event has been completed (technician is freed up)
 */
export type EventStatus = 'pending' | 'active' | 'completed';

/**
 * Represents a Google Calendar event from the API
 */
export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime?: string;
    date?: string; // All-day events use date instead of dateTime
    timeZone?: string;
  };
  end: {
    dateTime?: string;
    date?: string; // All-day events use date instead of dateTime
    timeZone?: string;
  };
  /**
   * Extended properties allow us to store custom data on the event
   * We use this to link Google Calendar events to our internal Job/Project objects
   */
  extendedProperties?: {
    private?: {
      jobId?: string;
      projectId?: string; // For project-based events
      techId?: string; // Technician ID (legacy, use techName instead)
      techName?: string; // Technician name (simplified from techId)
      jobType?: string;
      /** Event status: 'pending' | 'active' | 'completed' */
      status?: EventStatus;
      client?: string; // Client name
    };
  };
  /**
   * Google Calendar color ID (1-11)
   * See: https://developers.google.com/calendar/api/v3/reference/colors
   */
  colorId?: string;
  created?: string;
  updated?: string;
  status?: 'confirmed' | 'tentative' | 'cancelled';
  htmlLink?: string;
}

/**
 * Response from listing calendar events
 */
export interface GoogleCalendarEventList {
  kind: string;
  etag?: string;
  summary?: string;
  items: GoogleCalendarEvent[];
  nextPageToken?: string;
  /**
   * Sync token for incremental sync
   * Store this and use it in the next request to only get changes
   */
  nextSyncToken?: string;
}

/**
 * Input structure for creating/updating events
 * Omits read-only fields like id, created, updated
 */
export interface GoogleCalendarEventInput {
  summary?: string;
  description?: string;
  location?: string;
  start: {
    dateTime?: string;
    date?: string; // For all-day events
    timeZone?: string;
  };
  end: {
    dateTime?: string;
    date?: string; // For all-day events
    timeZone?: string;
  };
  extendedProperties?: {
    private?: Record<string, string>;
  };
  colorId?: string;
}

/**
 * Parameters for listing events
 */
export interface ListEventsParams {
  timeMin?: string;
  timeMax?: string;
  syncToken?: string;
  pageToken?: string;
  maxResults?: number;
  singleEvents?: boolean;
  orderBy?: 'startTime' | 'updated';
}

/**
 * State for tracking sync operations
 */
export interface SyncState {
  lastSyncToken: string | null;
  lastSyncTime: Date | null;
  isSyncing: boolean;
  error: string | null;
  eventCount: number;
}

/**
 * Google API error response structure
 */
export interface GoogleAPIError {
  error: {
    code: number;
    message: string;
    status?: string;
    errors?: Array<{
      domain: string;
      reason: string;
      message: string;
    }>;
  };
}
