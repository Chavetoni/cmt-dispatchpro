import React, { useMemo, useEffect, useRef, useState } from 'react';
import { Calendar, Clock, MapPin, Activity, Zap, ChevronRight } from 'lucide-react';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import { useCalendarSync } from '@/hooks';
import type { GoogleCalendarEvent } from '@/services/google-calendar';

interface TodaySummaryProps {
  onNavigate?: (page: string) => void;
  /** Increment this to trigger a refresh of today's events */
  refreshTrigger?: number;
}

const TodaySummary: React.FC<TodaySummaryProps> = ({ onNavigate, refreshTrigger = 0 }) => {
  const { isAuthenticated } = useGoogleAuth();
  const isFirstRender = useRef(true);

  // Current time state - updates every minute to keep UI fresh
  const [currentTime, setCurrentTime] = useState(() => new Date());

  // Calculate time range for today only
  const timeRange = useMemo(() => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    return {
      timeMin: startOfDay.toISOString(),
      timeMax: endOfDay.toISOString(),
    };
  }, []);

  // Fetch today's events separately from the main calendar view
  const { events: todaysEvents, forceSync } = useCalendarSync({
    pollInterval: 30000,
    timeMin: timeRange.timeMin,
    timeMax: timeRange.timeMax,
    autoStart: true,
  });

  // Update current time every minute for live clock and event categorization
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(timer);
  }, []);

  // Refresh when trigger changes (but not on initial render)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    // When refreshTrigger changes, force a sync
    forceSync();
  }, [refreshTrigger, forceSync]);

  // Use currentTime state for all time-based calculations
  const now = currentTime;

  // Format current time
  const formattedTime = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  // Format today's date
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  // Categorize events
  const { activeEvents, upcomingEvents, completedEvents } = useMemo(() => {
    const nowTime = now.getTime();
    const active: GoogleCalendarEvent[] = [];
    const upcoming: GoogleCalendarEvent[] = [];
    const completed: GoogleCalendarEvent[] = [];

    todaysEvents.forEach((event) => {
      const startTime = event.start.dateTime
        ? new Date(event.start.dateTime).getTime()
        : new Date(event.start.date!).getTime();
      const endTime = event.end.dateTime
        ? new Date(event.end.dateTime).getTime()
        : new Date(event.end.date!).getTime();

      if (nowTime >= startTime && nowTime < endTime) {
        active.push(event);
      } else if (nowTime < startTime) {
        upcoming.push(event);
      } else {
        completed.push(event);
      }
    });

    // Sort upcoming by start time
    upcoming.sort((a, b) => {
      const aStart = a.start.dateTime ? new Date(a.start.dateTime).getTime() : 0;
      const bStart = b.start.dateTime ? new Date(b.start.dateTime).getTime() : 0;
      return aStart - bStart;
    });

    return { activeEvents: active, upcomingEvents: upcoming, completedEvents: completed };
  }, [todaysEvents, now]);

  // Get job type color
  const getJobTypeColor = (jobType?: string) => {
    const colorMap: Record<string, string> = {
      'Concrete Test': 'bg-blue-500',
      'Soil Density': 'bg-purple-500',
      'Asphalt Coring': 'bg-brand-orange',
      'Rebar Inspection': 'bg-green-500',
      'Fireproofing': 'bg-red-500',
    };
    return colorMap[jobType || ''] || 'bg-brand-orange';
  };

  // Format event time
  const formatEventTime = (event: GoogleCalendarEvent) => {
    if (!event.start.dateTime) return 'All day';
    const start = new Date(event.start.dateTime);
    return start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  return (
    <div className="w-80 shrink-0 flex flex-col gap-4">
      {/* Header with date and time */}
      <div className="glass-card p-4 rounded-2xl">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="dark:text-zinc-400 text-slate-500 text-xs font-medium uppercase tracking-wider">Today</p>
            <h3 className="dark:text-white text-slate-900 font-bold text-lg">{formattedDate}</h3>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold dark:text-white text-slate-900 tabular-nums">{formattedTime}</div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 pt-3 border-t dark:border-white/10 border-slate-200">
          <div className="text-center">
            <div className="text-xl font-bold dark:text-white text-slate-900">{todaysEvents.length}</div>
            <div className="text-[10px] dark:text-zinc-500 text-slate-500 uppercase tracking-wider">Total</div>
          </div>
          <div className="text-center border-x dark:border-white/10 border-slate-200">
            <div className="text-xl font-bold text-green-500">{activeEvents.length}</div>
            <div className="text-[10px] dark:text-zinc-500 text-slate-500 uppercase tracking-wider">Active</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold dark:text-zinc-400 text-slate-600">{upcomingEvents.length}</div>
            <div className="text-[10px] dark:text-zinc-500 text-slate-500 uppercase tracking-wider">Upcoming</div>
          </div>
        </div>
      </div>

      {/* Active Now Section */}
      {activeEvents.length > 0 && (
        <div>
          <div className="flex items-center gap-2 px-1 mb-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs font-bold text-green-500 uppercase tracking-wider">Active Now</span>
          </div>
          <div className="space-y-2">
            {activeEvents.map((event) => {
              const jobType = event.extendedProperties?.private?.jobType;
              return (
                <div
                  key={event.id}
                  className="glass-card p-4 rounded-xl border-green-500/30 bg-green-500/5"
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-1 h-full min-h-[40px] rounded-full ${getJobTypeColor(jobType)}`} />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold dark:text-white text-slate-900 truncate">
                        {event.summary || 'Untitled Event'}
                      </h4>
                      {event.location && (
                        <p className="text-xs dark:text-zinc-400 text-slate-500 flex items-center gap-1 mt-1 truncate">
                          <MapPin size={10} />
                          {event.location}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] font-medium text-green-500 bg-green-500/20 px-2 py-0.5 rounded-full">
                          In Progress
                        </span>
                        {jobType && (
                          <span className="text-[10px] font-medium dark:text-zinc-500 text-slate-500 dark:bg-white/10 bg-slate-100 px-2 py-0.5 rounded">
                            {jobType}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Upcoming Events */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex items-center justify-between px-1 mb-2">
          <span className="text-xs font-bold dark:text-zinc-400 text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <Clock size={12} />
            Coming Up
          </span>
          {upcomingEvents.length > 3 && (
            <button
              onClick={() => onNavigate?.('scheduler')}
              className="text-[10px] text-brand-orange dark:hover:text-white hover:text-slate-900 flex items-center gap-0.5 transition-colors"
            >
              View all <ChevronRight size={10} />
            </button>
          )}
        </div>

        <div className="space-y-2 overflow-y-auto pr-1 custom-scrollbar flex-1">
          {!isAuthenticated ? (
            <div className="glass-card p-6 rounded-xl text-center">
              <Calendar size={24} className="dark:text-zinc-600 text-slate-400 mx-auto mb-2" />
              <p className="text-sm dark:text-zinc-400 text-slate-500">Connect Google Calendar</p>
              <p className="text-xs dark:text-zinc-600 text-slate-400 mt-1">to see today's schedule</p>
            </div>
          ) : upcomingEvents.length === 0 && activeEvents.length === 0 ? (
            <div className="glass-card p-6 rounded-xl text-center">
              <Zap size={24} className="dark:text-zinc-600 text-slate-400 mx-auto mb-2" />
              <p className="text-sm dark:text-zinc-400 text-slate-500">No more events today</p>
              <p className="text-xs dark:text-zinc-600 text-slate-400 mt-1">
                {completedEvents.length > 0
                  ? `${completedEvents.length} event${completedEvents.length > 1 ? 's' : ''} completed`
                  : 'Schedule is clear'}
              </p>
            </div>
          ) : (
            upcomingEvents.slice(0, 5).map((event) => {
              const jobType = event.extendedProperties?.private?.jobType;
              const techName = event.extendedProperties?.private?.techName;
              return (
                <div
                  key={event.id}
                  className="glass-card p-3 rounded-xl dark:hover:border-white/20 hover:border-slate-300 transition-colors group"
                >
                  <div className="flex items-start gap-3">
                    <div className="text-right w-16 shrink-0">
                      <div className="text-xs font-bold dark:text-white text-slate-900">
                        {formatEventTime(event)}
                      </div>
                    </div>
                    <div className={`w-0.5 h-full min-h-[32px] rounded-full ${getJobTypeColor(jobType)}`} />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold dark:text-zinc-200 text-slate-700 dark:group-hover:text-white group-hover:text-slate-900 truncate">
                        {event.summary || 'Untitled Event'}
                      </h4>
                      {techName && (
                        <p className="text-[10px] dark:text-zinc-500 text-slate-500 mt-0.5">{techName}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Completed count footer */}
      {completedEvents.length > 0 && (
        <div className="px-1 pt-2 border-t dark:border-white/10 border-slate-200">
          <div className="flex items-center gap-2 text-xs dark:text-zinc-500 text-slate-500">
            <Activity size={12} />
            <span>{completedEvents.length} event{completedEvents.length > 1 ? 's' : ''} completed today</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TodaySummary;
