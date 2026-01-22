/**
 * Google Calendar Service
 *
 * Barrel export for all Google Calendar related functionality.
 *
 * Usage:
 * ```typescript
 * import { GoogleCalendarAPI, jobToGoogleEvent } from '@/services/google-calendar';
 * ```
 */

export { GoogleCalendarAPI, GoogleCalendarAPIError, retryWithBackoff } from './api';

export type {
  EventStatus,
  GoogleCalendarEvent,
  GoogleCalendarEventList,
  GoogleCalendarEventInput,
  ListEventsParams,
  SyncState,
  GoogleAPIError,
} from './types';

export {
  jobToGoogleEvent,
  googleEventToJob,
  googleEventToSchedulerEvent,
  googleEventToProject,
  projectToGoogleEvent,
  isProjectEvent,
} from './mapper';
