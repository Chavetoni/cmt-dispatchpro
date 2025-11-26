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

// API client and utilities
export { GoogleCalendarAPI, GoogleCalendarAPIError, retryWithBackoff } from './api';

// Type definitions
export type {
  GoogleCalendarEvent,
  GoogleCalendarEventList,
  GoogleCalendarEventInput,
  ListEventsParams,
  SyncState,
  GoogleAPIError,
} from './types';

// Data mappers
export {
  jobToGoogleEvent,
  googleEventToJob,
  googleEventToSchedulerEvent,
  getColorForJobType,
  isAppCreatedEvent,
  getTechIdFromEvent,
} from './mapper';
