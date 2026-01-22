/**
 * Technicians Page
 *
 * Displays the static list of technicians with status derived from
 * both project assignments AND Google Calendar events:
 * - "Assigned": Has active projects OR calendar events scheduled
 * - "Available": No active projects and no scheduled events
 *
 * Shows today's schedule for each technician with job count and next event.
 *
 * To add/remove technicians, edit src/data/technicians.ts
 */

import React, { useMemo } from 'react';
import { Search, Filter, Download } from 'lucide-react';
import { useCalendarSync } from '@/hooks';
import { useTechnicianAssignments, type TechnicianStatus } from '@/hooks/useTechnicianAssignments';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import { useProjects } from '@/contexts/ProjectsContext';
import StatusBadge from '@/components/ui/StatusBadge';

/**
 * Get the start of today in ISO format for time filtering
 */
function getStartOfTodayISO(): string {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now.toISOString();
}

/**
 * Get the end of today in ISO format for time filtering
 */
function getEndOfTodayISO(): string {
  const now = new Date();
  now.setHours(23, 59, 59, 999);
  return now.toISOString();
}

function getStatusDotColor(status: TechnicianStatus): string {
  switch (status) {
    case 'Assigned':
      return 'bg-brand-orange';
    case 'Available':
    default:
      return 'bg-green-500';
  }
}

const Technicians = () => {
  const { isAuthenticated } = useGoogleAuth();
  const { columns } = useProjects();

  // Get today's time range for fetching relevant events
  const timeRange = useMemo(() => ({
    timeMin: getStartOfTodayISO(),
    timeMax: getEndOfTodayISO(),
  }), []);

  // Get calendar events for status derivation
  // Fetch events from start of today to capture any ongoing events
  const { events } = useCalendarSync({
    autoStart: isAuthenticated,
    pollInterval: 30000,
    timeMin: timeRange.timeMin,
    timeMax: timeRange.timeMax,
  });

  // Use the new hook that derives status from both projects AND calendar events
  const technicians = useTechnicianAssignments({ columns, events });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold dark:text-white text-slate-900 tracking-tight">Technicians</h2>
          <p className="dark:text-zinc-500 text-slate-500 mt-1">
            View your field team. Status reflects project assignments and current activity.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="glass-card p-2 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="flex items-center gap-2 w-full md:w-auto p-2">
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 dark:text-zinc-500 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search technicians..."
              className="w-full dark:bg-white/5 bg-slate-100 border dark:border-white/10 border-slate-200 dark:text-white text-slate-900 rounded-xl pl-12 pr-4 py-2.5 focus:outline-none focus:border-brand-orange/50 transition-colors dark:placeholder:text-zinc-600 placeholder:text-slate-400"
            />
          </div>
          <button className="p-2.5 dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:bg-white/5 bg-slate-100 border dark:border-white/10 border-slate-200 rounded-xl dark:hover:bg-white/10 hover:bg-slate-200 transition-colors">
            <Filter size={20} />
          </button>
        </div>

        <div className="flex items-center gap-3 pr-2">
          <button className="flex items-center gap-2 dark:text-zinc-300 text-slate-600 dark:hover:text-white hover:text-slate-900 px-4 py-2.5 rounded-xl dark:hover:bg-white/5 hover:bg-slate-100 transition-colors text-sm font-medium">
            <Download size={18} />
            Export
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b dark:border-white/10 border-slate-200 dark:bg-white/5 bg-slate-50">
                <th className="px-6 py-5 text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider">
                  Technician
                </th>
                <th className="px-6 py-5 text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-5 text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider">
                  Active Projects
                </th>
                <th className="px-6 py-5 text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider">
                  Today's Schedule
                </th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-white/5 divide-slate-100">
              {technicians.map((tech) => (
                <tr key={tech.name} className="dark:hover:bg-white/5 hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-5 whitespace-nowrap">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <img
                          src={tech.avatar}
                          alt=""
                          className="w-10 h-10 rounded-full object-cover border-2 dark:border-white/10 border-slate-200 group-hover:border-brand-orange/50 transition-colors"
                        />
                        <div
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 dark:border-brand-card border-white ${getStatusDotColor(tech.status)}`}
                        />
                      </div>
                      <div>
                        <div className="font-bold dark:text-white text-slate-900 text-sm">{tech.name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap">
                    <StatusBadge status={tech.status} />
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap">
                    {tech.activeProjectCount > 0 ? (
                      <div>
                        <span className="text-sm font-bold dark:text-white text-slate-900">
                          {tech.activeProjectCount}
                        </span>
                        <span className="text-sm dark:text-zinc-500 text-slate-500 ml-1">
                          project{tech.activeProjectCount !== 1 ? 's' : ''}
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm dark:text-zinc-600 text-slate-400">None</span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    {tech.todaysEvents.length > 0 ? (
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold dark:text-white text-slate-900">
                            {tech.todaysEvents.length} job{tech.todaysEvents.length !== 1 ? 's' : ''}
                          </span>
                          {tech.todaysEvents.some((e) => e.isNow) && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-500/20 text-green-500 dark:text-green-400 border border-green-500/30">
                              On Job
                            </span>
                          )}
                        </div>
                        {tech.nextEvent && (
                          <span className="text-xs dark:text-zinc-500 text-slate-500">
                            {tech.todaysEvents.some((e) => e.isNow) ? 'Now' : 'Next'}: {tech.nextEvent.title} at {tech.nextEvent.startTime}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-sm dark:text-zinc-600 text-slate-400">No jobs scheduled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Technicians;
