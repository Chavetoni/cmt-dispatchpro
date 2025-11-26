import React, { useMemo } from 'react';
import { MapPin, Clock, Users, ArrowUpRight, RefreshCw, Calendar } from 'lucide-react';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import { useCalendarSync } from '@/hooks';
import type { GoogleCalendarEvent } from '@/services/google-calendar';

const StatCard = ({ title, value, icon: Icon, trend }: any) => (
  <div className="glass-card p-6 rounded-2xl hover:border-brand-orange/30 transition-all duration-300 group">
    <div className="flex justify-between items-start mb-4">
      <div className="p-3 bg-white/5 rounded-xl group-hover:bg-brand-orange/10 transition-colors">
        <Icon className="text-brand-orange group-hover:scale-110 transition-transform duration-300" size={24} />
      </div>
      {trend && (
        <span className="flex items-center text-brand-orange text-sm font-medium bg-brand-orange/10 px-2.5 py-1 rounded-full border border-brand-orange/20">
          <ArrowUpRight size={14} className="mr-1" />
          {trend}
        </span>
      )}
    </div>
    <h3 className="text-zinc-400 text-sm font-medium mb-1">{title}</h3>
    <p className="text-4xl font-bold text-white tracking-tight">{value}</p>
  </div>
);

const Dashboard = () => {
  // Google Calendar integration
  const { isAuthenticated } = useGoogleAuth();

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

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
           <h2 className="text-3xl font-bold text-white tracking-tight">Dashboard Overview</h2>
           <p className="text-zinc-500 mt-1">Welcome back, here's what's happening today.</p>
        </div>
        <div className="text-sm text-zinc-500 font-medium border border-white/10 rounded-full px-4 py-1.5 bg-white/5">
           {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* KPI Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Active Projects" value="27" icon={MapPin} trend="+12%" />
        <StatCard title="Techs on the Field" value="8" icon={Users} />
        <StatCard title="Reports Pending" value="12" icon={Clock} trend="+4" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Mini Scheduler Preview with Google Calendar Integration */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl">
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-bold text-white">The Scheduler</h3>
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
                  className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
                  title="Sync now"
                >
                  <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
                </button>
              )}
              <span className="text-xs font-medium text-zinc-400 bg-white/5 px-3 py-1 rounded-full border border-white/5">Today</span>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex text-xs text-zinc-500 border-b border-white/10 pb-4 uppercase tracking-wider font-medium">
              <div className="w-32">{isAuthenticated ? 'Event' : 'Technician'}</div>
              <div className="flex-1 grid grid-cols-6 gap-2 text-center">
                 <span>7 AM</span> <span>8 AM</span> <span>9 AM</span> <span>10 AM</span> <span>11 AM</span> <span>12 PM</span>
              </div>
            </div>

            {/* Show calendar events when authenticated */}
            {isAuthenticated ? (
              calendarEvents.length > 0 ? (
                calendarEvents.slice(0, 4).map((event, i) => {
                  const startDate = new Date(event.start.dateTime);
                  const endDate = new Date(event.end.dateTime);
                  const startHour = startDate.getHours() + startDate.getMinutes() / 60;
                  const endHour = endDate.getHours() + endDate.getMinutes() / 60;
                  const duration = endHour - startHour;

                  // Calculate position (7am = 0, each hour = 16.6%)
                  const startPos = Math.max(0, (startHour - 7) * 16.6);
                  const widthPercent = Math.min(duration * 16.6, 100 - startPos);

                  // Get color based on job type
                  const jobType = event.extendedProperties?.private?.jobType;
                  const colorMap: Record<string, string> = {
                    'Concrete Test': 'bg-gradient-to-r from-blue-500 to-blue-700',
                    'Soil Density': 'bg-gradient-to-r from-purple-500 to-purple-700',
                    'Asphalt Coring': 'bg-gradient-to-r from-brand-orange to-brand-red',
                    'Rebar Inspection': 'bg-gradient-to-r from-green-500 to-green-700',
                    'Fireproofing': 'bg-gradient-to-r from-red-500 to-red-700',
                  };
                  const color = colorMap[jobType || ''] || 'bg-gradient-to-r from-brand-orange to-brand-red';

                  return (
                    <div key={event.id} className="flex items-center group">
                      <div className="w-32 flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" />
                        <span className="text-sm font-medium text-zinc-300 group-hover:text-white transition-colors truncate">
                          {event.summary?.slice(0, 12) || 'Event'}
                        </span>
                      </div>
                      <div className="flex-1 h-12 bg-white/5 rounded-xl relative overflow-hidden border border-white/5">
                        {startHour >= 7 && startHour < 13 && (
                          <div
                            className={`absolute top-1.5 bottom-1.5 rounded-lg ${color} shadow-lg cursor-pointer flex items-center justify-center hover:brightness-110 transition-all`}
                            style={{
                              left: `${startPos}%`,
                              width: `${Math.max(widthPercent, 10)}%`
                            }}
                            title={`${event.summary}\n${startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                          >
                            <span className="text-[10px] text-white font-bold truncate px-2 tracking-wide">
                              {event.summary?.slice(0, 15) || 'Event'}
                            </span>
                          </div>
                        )}
                        {/* Grid lines */}
                        <div className="absolute inset-0 grid grid-cols-6 pointer-events-none">
                          {[...Array(6)].map((_, j) => (
                            <div key={j} className="border-r border-white/5 h-full"></div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                /* No events state */
                <div className="flex items-center justify-center py-8 text-center">
                  <div>
                    <Calendar size={24} className="text-zinc-600 mx-auto mb-2" />
                    <p className="text-sm text-zinc-500">No events scheduled for today</p>
                    <p className="text-xs text-zinc-600 mt-1">Events from your Google Calendar will appear here</p>
                  </div>
                </div>
              )
            ) : (
              /* Demo data when not authenticated */
              [{
                name: 'Sarah Connor', job: 'Concrete Pour', start: 2, duration: 2, color: 'bg-gradient-to-r from-brand-orange to-brand-red'
              }, {
                name: 'Mike Ross', job: 'Soil Compaction', start: 1, duration: 3, color: 'bg-zinc-700'
              }, {
                name: 'John Doe', job: 'Rebar Inspect', start: 0, duration: 4, color: 'bg-gradient-to-r from-brand-orange to-brand-red'
              }].map((tech, i) => (
                <div key={i} className="flex items-center group">
                  <div className="w-32 flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.2)] ${i === 1 ? 'bg-zinc-500' : 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]'}`}></div>
                    <span className="text-sm font-medium text-zinc-300 group-hover:text-white transition-colors">{tech.name}</span>
                  </div>
                  <div className="flex-1 h-12 bg-white/5 rounded-xl relative overflow-hidden border border-white/5">
                    <div
                      className={`absolute top-1.5 bottom-1.5 rounded-lg ${tech.color} shadow-lg cursor-pointer flex items-center justify-center hover:brightness-110 transition-all`}
                      style={{
                        left: `${tech.start * 16.6}%`,
                        width: `${tech.duration * 16.6}%`
                      }}
                    >
                      <span className="text-[10px] text-white font-bold truncate px-2 tracking-wide">
                        {tech.job}
                      </span>
                    </div>
                    {/* Grid lines */}
                    <div className="absolute inset-0 grid grid-cols-6 pointer-events-none">
                      {[...Array(6)].map((_, j) => (
                        <div key={j} className="border-r border-white/5 h-full"></div>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Map / Unassigned Orders Placeholder */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl overflow-hidden h-64 relative group border border-white/10">
             <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-black flex flex-col items-center justify-center text-center p-4">
                <div className="bg-white/5 p-5 rounded-full mb-4 backdrop-blur-md border border-white/10 group-hover:scale-110 group-hover:border-brand-orange/50 transition-all duration-300">
                  <MapPin size={32} className="text-zinc-400 group-hover:text-brand-orange transition-colors" />
                </div>
                <h4 className="text-white font-medium text-lg">Map View</h4>
                <p className="text-sm text-zinc-500 mt-2 max-w-[200px]">View technicians and unassigned orders on the map.</p>
             </div>
             <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black via-black/80 to-transparent">
               <div className="flex items-center justify-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-brand-orange animate-pulse"></div>
                 <p className="text-xs font-bold text-white uppercase tracking-wider">8 Unassigned Orders</p>
               </div>
             </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-zinc-400 font-bold text-xs uppercase tracking-wider mb-2">Priority Tasks</h4>
            {[
              { title: 'Asphalt Density Test', sub: 'Downtown Metro Site', urgency: 'High' },
              { title: 'Pre-pour Inspection', sub: 'Northern Ridge Project', urgency: 'Med' }
            ].map((task, i) => (
              <div key={i} className="bg-white/5 border border-white/5 p-4 rounded-xl hover:bg-white/10 hover:border-brand-orange/30 cursor-pointer transition-all flex justify-between items-center group">
                 <div>
                    <h5 className="text-sm font-bold text-zinc-200 group-hover:text-white">{task.title}</h5>
                    <p className="text-xs text-zinc-500 mt-0.5">{task.sub}</p>
                 </div>
                 <div className="w-1.5 h-1.5 rounded-full bg-brand-orange"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
