import React, { useMemo } from 'react';
import { Briefcase, Clock, Users, ArrowUpRight, RefreshCw, Calendar, Building, MapPin, ArrowRight } from 'lucide-react';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import { useProjects } from '@/contexts/ProjectsContext';
import { useCalendarSync, useTechnicianAssignments } from '@/hooks';

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  trend?: string;
}

const StatCard = ({ title, value, icon: Icon, trend }: StatCardProps) => (
  <div className="glass-card p-6 rounded-2xl hover:border-brand-orange/30 transition-all duration-300 group">
    <div className="flex justify-between items-start mb-4">
      <div className="p-3 dark:bg-white/5 bg-slate-100 rounded-xl group-hover:bg-brand-orange/10 transition-colors">
        <Icon className="text-brand-orange group-hover:scale-110 transition-transform duration-300" size={24} />
      </div>
      {trend && (
        <span className="flex items-center text-brand-orange text-sm font-medium bg-brand-orange/10 px-2.5 py-1 rounded-full border border-brand-orange/20">
          <ArrowUpRight size={14} className="mr-1" />
          {trend}
        </span>
      )}
    </div>
    <h3 className="dark:text-zinc-400 text-slate-500 text-sm font-medium mb-1">{title}</h3>
    <p className="text-4xl font-bold dark:text-white text-slate-900 tracking-tight">{value}</p>
  </div>
);

interface DashboardProps {
  onNavigate?: (page: string) => void;
}

const Dashboard = ({ onNavigate }: DashboardProps) => {
  // Google Calendar integration
  const { isAuthenticated } = useGoogleAuth();

  // Shared projects state from context
  const { columns, inProgressProjects, columnCounts } = useProjects();

  // Calculate time range for today (mini scheduler shows today's events)
  const timeRange = useMemo(() => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    return {
      timeMin: startOfDay.toISOString(),
      timeMax: endOfDay.toISOString(),
    };
  }, []);

  // Calendar sync with 30-second polling
  const {
    events: calendarEvents,
    isSyncing,
    forceSync,
  } = useCalendarSync({
    pollInterval: 30000,
    timeMin: timeRange.timeMin,
    timeMax: timeRange.timeMax,
    autoStart: true,
  });

  // Derive technician status from projects and calendar events
  const technicianAssignments = useTechnicianAssignments({ columns, events: calendarEvents });
  const techsOnField = technicianAssignments.filter((t) => t.status === 'Assigned').length;

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-3xl font-bold dark:text-white text-slate-900 tracking-tight">Dashboard Overview</h2>
          <p className="dark:text-zinc-500 text-slate-500 mt-1">Welcome back, here's what's happening today.</p>
        </div>
        <div className="text-sm dark:text-zinc-500 text-slate-500 font-medium border dark:border-white/10 border-slate-200 rounded-full px-4 py-1.5 dark:bg-white/5 bg-white">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* KPI Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Active Projects" value={(columnCounts.backlog + columnCounts.inprogress).toString()} icon={Briefcase} />
        <StatCard title="Techs on the Field" value={techsOnField.toString()} icon={Users} />
        <StatCard title="In Progress" value={columnCounts.inprogress.toString()} icon={Clock} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule - Vertical List with Google Calendar Integration */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-bold dark:text-white text-slate-900">Today's Schedule</h3>
              {isAuthenticated && (
                <div className="flex items-center gap-1.5 px-2 py-1 bg-green-500/10 border border-green-500/20 rounded-lg">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                  <Calendar size={12} className="text-green-400" />
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {isAuthenticated && (
                <button
                  onClick={forceSync}
                  disabled={isSyncing}
                  className="p-1.5 dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/10 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
                  title="Sync now"
                >
                  <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
                </button>
              )}
              <span className="text-xs font-medium dark:text-zinc-400 text-slate-500 dark:bg-white/5 bg-slate-100 px-3 py-1 rounded-full border dark:border-white/5 border-slate-200">Today</span>
            </div>
          </div>

          {/* Vertical event list */}
          <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar">
            {isAuthenticated ? (
              calendarEvents.length > 0 ? (
                calendarEvents.map((event) => {
                  // Handle both timed and all-day events
                  const hasTime = !!event.start.dateTime;
                  const startDateTime = event.start.dateTime || event.start.date;
                  const endDateTime = event.end.dateTime || event.end.date;

                  // Format time helper - returns null for all-day events
                  const formatTime = (dateTimeStr: string | undefined, isAllDay: boolean) => {
                    if (isAllDay || !dateTimeStr) return null;
                    const date = new Date(dateTimeStr);
                    if (isNaN(date.getTime())) return null;
                    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
                  };

                  const startTime = formatTime(startDateTime, !hasTime);
                  const endTime = formatTime(endDateTime, !hasTime);

                  // Get color based on job type
                  const jobType = event.extendedProperties?.private?.jobType;
                  const colorMap: Record<string, string> = {
                    'Concrete Test': 'bg-blue-500',
                    'Soil Density': 'bg-purple-500',
                    'Asphalt Coring': 'bg-brand-orange',
                    'Rebar Inspection': 'bg-green-500',
                    'Fireproofing': 'bg-red-500',
                  };
                  const color = colorMap[jobType || ''] || 'bg-brand-orange';

                  return (
                    <div
                      key={event.id}
                      className="flex gap-4 p-4 dark:bg-white/5 bg-slate-50 border dark:border-white/5 border-slate-200 rounded-xl dark:hover:bg-white/10 hover:bg-slate-100 hover:border-brand-orange/30 transition-all cursor-pointer group"
                    >
                      {/* Time column */}
                      <div className="text-right w-36 shrink-0">
                        {startTime && endTime ? (
                          <div className="text-sm font-bold dark:text-white text-slate-900">
                            {startTime} - {endTime}
                          </div>
                        ) : (
                          <div className="text-sm font-medium dark:text-zinc-500 text-slate-500">
                            All day
                          </div>
                        )}
                      </div>

                      {/* Color indicator */}
                      <div className={`w-1 rounded-full ${color}`} />

                      {/* Event details */}
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold dark:text-zinc-200 text-slate-700 dark:group-hover:text-white group-hover:text-slate-900 truncate">
                          {event.summary || 'Untitled Event'}
                        </h4>
                        {event.location && (
                          <p className="text-xs dark:text-zinc-500 text-slate-500 flex items-center gap-1 mt-1">
                            <MapPin size={10} />
                            <span className="truncate">{event.location}</span>
                          </p>
                        )}
                        {jobType && (
                          <span className="inline-block mt-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide dark:bg-white/10 bg-slate-200 dark:text-zinc-400 text-slate-600 rounded">
                            {jobType}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                /* No events state */
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Calendar size={32} className="dark:text-zinc-600 text-slate-400 mb-3" />
                  <p className="text-sm dark:text-zinc-400 text-slate-500">No events scheduled for today</p>
                  <p className="text-xs dark:text-zinc-600 text-slate-400 mt-1">Events from your Google Calendar will appear here</p>
                </div>
              )
            ) : (
              /* Connect Calendar prompt when not authenticated */
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Calendar size={32} className="dark:text-zinc-600 text-slate-400 mb-3" />
                <p className="text-sm dark:text-zinc-400 text-slate-500 mb-1">Connect Google Calendar</p>
                <p className="text-xs dark:text-zinc-600 text-slate-400">
                  Sign in to see your scheduled events for today
                </p>
              </div>
            )}
          </div>
        </div>

        {/* In Progress Projects Section */}
        <div className="glass-card rounded-2xl p-5 flex flex-col h-full">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold dark:text-white text-slate-900">In Progress</h3>
            <button
              onClick={() => onNavigate?.('projects')}
              className="text-xs font-medium text-brand-orange dark:hover:text-white hover:text-brand-red flex items-center gap-1 transition-colors"
            >
              View All <ArrowRight size={12} />
            </button>
          </div>

          {/* Project Cards */}
          <div className="space-y-3 overflow-y-auto custom-scrollbar flex-1 pr-1">
            {inProgressProjects.length === 0 ? (
              <div className="flex items-center justify-center py-8 text-center">
                <div>
                  <Briefcase size={24} className="dark:text-zinc-600 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm dark:text-zinc-500 text-slate-500">No projects in progress</p>
                  <p className="text-xs dark:text-zinc-600 text-slate-400 mt-1">Move projects from Pending to get started</p>
                </div>
              </div>
            ) : (
              inProgressProjects.map((project) => (
                <div
                  key={project.id}
                  className="dark:bg-white/5 bg-slate-50 border dark:border-white/5 border-slate-200 p-4 rounded-xl dark:hover:bg-white/10 hover:bg-slate-100 hover:border-brand-orange/30 cursor-pointer transition-all group"
                >
                  {/* Header: Title */}
                  <div className="mb-3">
                    <h5 className="text-sm font-bold dark:text-zinc-200 text-slate-700 dark:group-hover:text-white group-hover:text-slate-900 leading-tight">
                      {project.title}
                    </h5>
                  </div>

                  {/* Client & Location */}
                  <div className="flex items-center gap-4 text-xs dark:text-zinc-500 text-slate-500 mb-3">
                    <span className="flex items-center gap-1">
                      <Building size={11} />
                      {project.client}
                    </span>
                    {project.location && (
                      <span className="flex items-center gap-1">
                        <MapPin size={11} />
                        {project.location}
                      </span>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] dark:text-zinc-500 text-slate-500 uppercase tracking-wider font-medium">Progress</span>
                      <span className="text-[10px] dark:text-zinc-400 text-slate-600 font-bold">{project.progress ?? 0}%</span>
                    </div>
                    <div className="h-1.5 dark:bg-white/10 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-brand-orange to-brand-red rounded-full transition-all duration-500"
                        style={{ width: `${project.progress ?? 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Footer: Technicians + Due Date */}
                  <div className="flex justify-between items-center">
                    <div className="flex -space-x-2">
                      {project.technicians.slice(0, 3).map((tech, i) => (
                        <img
                          key={i}
                          src={tech.avatar}
                          alt={tech.name}
                          title={tech.name}
                          className="w-6 h-6 rounded-full object-cover border-2 dark:border-brand-card border-white"
                        />
                      ))}
                      {project.technicians.length > 3 && (
                        <div className="w-6 h-6 rounded-full dark:bg-white/10 bg-slate-200 border-2 dark:border-brand-card border-white flex items-center justify-center">
                          <span className="text-[9px] dark:text-zinc-400 text-slate-600 font-bold">+{project.technicians.length - 3}</span>
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] dark:text-zinc-500 text-slate-500 font-medium flex items-center gap-1">
                      <Clock size={10} />
                      {project.date}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
