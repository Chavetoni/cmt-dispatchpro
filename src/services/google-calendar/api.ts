/**
 * Google Calendar API Service
 *
 * Low-level wrapper around the Google Calendar REST API.
 * Handles authentication headers, error handling, and request/response formatting.
 */

import type {
  GoogleCalendarEvent,
  GoogleCalendarEventList,
  GoogleCalendarEventInput,
  ListEventsParams,
  GoogleAPIError,
} from './types';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

/**
 * Custom error class for Google Calendar API errors
 */
export class GoogleCalendarAPIError extends Error {
  constructor(
    message: string,
    public code: number,
    public status?: string
  ) {
    super(message);
    this.name = 'GoogleCalendarAPIError';
  }

  /**
   * Check if this is an authentication error that requires re-login
   */
  get isAuthError(): boolean {
    return this.code === 401;
  }

  /**
   * Check if this is a rate limit error
   */
  get isRateLimited(): boolean {
    return this.code === 429;
  }

  /**
   * Check if this is a not found error (event was deleted)
   */
  get isNotFound(): boolean {
    return this.code === 404;
  }
}

/**
 * Google Calendar API client class
 *
 * Usage:
 * ```typescript
 * const api = new GoogleCalendarAPI(accessToken, calendarId);
 * const events = await api.listEvents({ timeMin: new Date().toISOString() });
 * ```
 */
export class GoogleCalendarAPI {
  constructor(
    private accessToken: string,
    private calendarId: string
  ) {}

  /**
   * Make an authenticated request to the Google Calendar API
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${CALENDAR_API_BASE}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    // Handle non-OK responses
    if (!response.ok) {
      let errorMessage = `API request failed with status ${response.status}`;
      let errorData: GoogleAPIError | null = null;

      try {
        errorData = await response.json();
        if (errorData?.error?.message) {
          errorMessage = errorData.error.message;
        }
      } catch {
        // Response may not be JSON
      }

      throw new GoogleCalendarAPIError(
        errorMessage,
        response.status,
        errorData?.error?.status
      );
    }

    // Handle empty responses (like DELETE)
    if (response.status === 204) {
      return {} as T;
    }

    return response.json();
  }

  /**
   * Build query string from parameters object
   */
  private buildQueryString(params: Record<string, string | number | boolean | undefined>): string {
    const filteredParams = Object.entries(params)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);

    return filteredParams.length > 0 ? `?${filteredParams.join('&')}` : '';
  }

  /**
   * List events from the calendar
   *
   * @param params - Query parameters for filtering events
   * @returns List of calendar events with pagination info
   */
  async listEvents(params: ListEventsParams = {}): Promise<GoogleCalendarEventList> {
    const queryParams: Record<string, string | number | boolean | undefined> = {
      timeMin: params.timeMin,
      timeMax: params.timeMax,
      syncToken: params.syncToken,
      pageToken: params.pageToken,
      maxResults: params.maxResults ?? 250,
      singleEvents: params.singleEvents ?? true,
      orderBy: params.orderBy ?? 'startTime',
    };

    const queryString = this.buildQueryString(queryParams);
    return this.request<GoogleCalendarEventList>(
      `/calendars/${encodeURIComponent(this.calendarId)}/events${queryString}`
    );
  }

  /**
   * Get a single event by ID
   *
   * @param eventId - The event ID to retrieve
   * @returns The calendar event
   */
  async getEvent(eventId: string): Promise<GoogleCalendarEvent> {
    return this.request<GoogleCalendarEvent>(
      `/calendars/${encodeURIComponent(this.calendarId)}/events/${encodeURIComponent(eventId)}`
    );
  }

  /**
   * Create a new event in the calendar
   *
   * @param event - The event data to create
   * @returns The created event with ID
   */
  async createEvent(event: GoogleCalendarEventInput): Promise<GoogleCalendarEvent> {
    return this.request<GoogleCalendarEvent>(
      `/calendars/${encodeURIComponent(this.calendarId)}/events`,
      {
        method: 'POST',
        body: JSON.stringify(event),
      }
    );
  }

  /**
   * Update an existing event
   *
   * @param eventId - The event ID to update
   * @param event - The updated event data
   * @returns The updated event
   */
  async updateEvent(
    eventId: string,
    event: GoogleCalendarEventInput
  ): Promise<GoogleCalendarEvent> {
    return this.request<GoogleCalendarEvent>(
      `/calendars/${encodeURIComponent(this.calendarId)}/events/${encodeURIComponent(eventId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(event),
      }
    );
  }

  /**
   * Partially update an event (PATCH)
   *
   * @param eventId - The event ID to patch
   * @param updates - Partial event data to update
   * @returns The updated event
   */
  async patchEvent(
    eventId: string,
    updates: Partial<GoogleCalendarEventInput>
  ): Promise<GoogleCalendarEvent> {
    return this.request<GoogleCalendarEvent>(
      `/calendars/${encodeURIComponent(this.calendarId)}/events/${encodeURIComponent(eventId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
  }

  /**
   * Delete an event from the calendar
   *
   * @param eventId - The event ID to delete
   */
  async deleteEvent(eventId: string): Promise<void> {
    await this.request<void>(
      `/calendars/${encodeURIComponent(this.calendarId)}/events/${encodeURIComponent(eventId)}`,
      {
        method: 'DELETE',
      }
    );
  }
}

/**
 * Retry a function with exponential backoff
 *
 * Useful for handling rate limits and transient errors
 *
 * @param fn - The async function to retry
 * @param maxRetries - Maximum number of retries (default: 3)
 * @param baseDelayMs - Base delay in milliseconds (default: 1000)
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelayMs: number = 1000
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Don't retry auth errors - they won't succeed without re-login
      if (error instanceof GoogleCalendarAPIError && error.isAuthError) {
        throw error;
      }

      // If we've exhausted retries, throw the last error
      if (attempt === maxRetries) {
        throw error;
      }

      // Calculate delay with exponential backoff (1s, 2s, 4s, etc.)
      const delay = baseDelayMs * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  // This should never be reached, but TypeScript needs it
  throw lastError;
}
