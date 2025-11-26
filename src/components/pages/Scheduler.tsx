import React, { useState, useMemo, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Plus, MapPin, Wrench, Clock, X, Calendar, Users, LayoutGrid } from 'lucide-react';
import { Technician, Job, SchedulerEvent } from '@/types';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import { useGoogleCalendar, useCalendarSync } from '@/hooks';
import { SyncStatusIndicator } from '@/components/google-auth';
import { CalendarView } from '@/components/calendar';
import { googleEventToSchedulerEvent } from '@/services/google-calendar/mapper';

type ViewMode = 'technicians' | 'calendar';

const CreateProjectModal = ({ isOpen, onClose, onCreate }: { isOpen: boolean; onClose: () => void; onCreate: (data: any) => void }) => {
    const [title, setTitle] = useState('');
    const [location, setLocation] = useState('');
    const [type, setType] = useState('Concrete Test');
    const [duration, setDuration] = useState('4');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !location) return;

        onCreate({
            title,
            location,
            type,
            duration,
            date,
            time
        });

        // Reset form
        setTitle('');
        setLocation('');
        setType('Concrete Test');
        setDuration('4');
        setDate('');
        setTime('');
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300" onClick={onClose}></div>
            <div className="relative w-full max-w-lg bg-[#121212] border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="p-6 pb-4 border-b border-white/10 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-white">Create New Project</h2>
                    <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Project Title / ID</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. PRJ-2024-001 - Foundation Pour"
                                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Address / Location</label>
                            <input
                                type="text"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                placeholder="e.g. 123 Main St, Site B"
                                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Scheduled Date</label>
                                <input
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors [color-scheme:dark]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Start Time</label>
                                <input
                                    type="time"
                                    value={time}
                                    onChange={(e) => setTime(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors [color-scheme:dark]"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Job Type</label>
                                <select
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors appearance-none"
                                >
                                    <option className="bg-[#121212]">Concrete Test</option>
                                    <option className="bg-[#121212]">Soil Density</option>
                                    <option className="bg-[#121212]">Asphalt Coring</option>
                                    <option className="bg-[#121212]">Rebar Inspection</option>
                                    <option className="bg-[#121212]">Fireproofing</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Duration (Hours)</label>
                                <input
                                    type="number"
                                    min="1"
                                    max="12"
                                    value={duration}
                                    onChange={(e) => setDuration(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-2 flex gap-3">
                        <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl font-bold text-zinc-400 hover:text-white hover:bg-white/5 transition-colors">
                            Cancel
                        </button>
                        <button type="submit" className="flex-1 btn-primary py-3 rounded-xl font-bold text-white shadow-lg shadow-orange-900/20">
                            Create Project
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const Scheduler = () => {
  const technicians: Partial<Technician>[] = [
    { id: '1', name: 'Alex Johnson', status: 'Available', avatar: 'https://picsum.photos/seed/alex/100' },
    { id: '2', name: 'Maria Garcia', status: 'On-Site', avatar: 'https://picsum.photos/seed/maria/100' },
    { id: '3', name: 'Chen Wei', status: 'Available', avatar: 'https://picsum.photos/seed/chen/100' },
  ];

  const [unassignedJobs, setUnassignedJobs] = useState<Job[]>([
    { id: 'PRJ-00130', title: 'Downtown Tower Crane Foundation', location: '123 Main St, Metro City', type: 'Concrete Test', duration: '4 hours', status: 'Unassigned' },
    { id: 'PRJ-00131', title: 'Highway 5 Expansion', location: 'Mile Marker 42, Hwy 5', type: 'Soil Density', duration: '6 hours', status: 'Unassigned' },
    { id: 'PRJ-00132', title: 'Airport Runway Resurfacing', location: 'International Airport', type: 'Asphalt Coring', duration: '3 hours', status: 'Unassigned' },
  ]);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [currentDate, setCurrentDate] = useState(new Date());

  // Google Calendar integration
  const { isAuthenticated } = useGoogleAuth();
  const { createJobEvent } = useGoogleCalendar();

  // Calculate time range for current week (Monday to Sunday)
  const timeRange = useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const monday = new Date(now);
    monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    return {
      timeMin: monday.toISOString(),
      timeMax: sunday.toISOString(),
      currentDate: now.toISOString().split('T')[0],
    };
  }, []);

  // Calendar sync with 30-second polling
  const {
    events: calendarEvents,
    isSyncing,
    error: syncError,
    lastSyncTime,
    eventCount,
    forceSync,
  } = useCalendarSync({
    pollInterval: 30000,
    timeMin: timeRange.timeMin,
    timeMax: timeRange.timeMax,
    autoStart: true,
  });

  // Convert Google Calendar events to SchedulerEvents for display
  const schedulerEvents = useMemo((): SchedulerEvent[] => {
    if (!calendarEvents.length) return [];

    return calendarEvents
      .map((event) => {
        // Extract techId from extended properties or use default
        const techId = event.extendedProperties?.private?.techId || '1';
        return googleEventToSchedulerEvent(event, techId, timeRange.currentDate);
      })
      .filter((event): event is SchedulerEvent => event !== null);
  }, [calendarEvents, timeRange.currentDate]);

  // Get events for a specific technician
  const getEventsForTech = useCallback(
    (techId: string): SchedulerEvent[] => {
      return schedulerEvents.filter((event) => event.techId === techId);
    },
    [schedulerEvents]
  );

  const handleCreateProject = useCallback(async (data: any) => {
    const newJob: Job = {
      id: `JOB-${Math.floor(Math.random() * 10000)}`,
      title: data.title,
      location: data.location,
      type: data.type,
      duration: `${data.duration} hours`,
      status: 'Unassigned',
      date: data.date,
      time: data.time,
    };

    // If authenticated with Google, create calendar event
    if (isAuthenticated && data.date && data.time) {
      try {
        const calendarEvent = await createJobEvent(newJob, '1'); // Default to tech '1' for now
        newJob.googleEventId = calendarEvent.id;
        // Trigger sync to update display
        forceSync();
      } catch (error) {
        console.error('Failed to create calendar event:', error);
        // Still add the job locally even if calendar creation fails
      }
    }

    setUnassignedJobs((prev) => [...prev, newJob]);
  }, [isAuthenticated, createJobEvent, forceSync]);

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex justify-between items-center">
         <div className="flex items-center gap-4">
           <h2 className="text-3xl font-bold text-white tracking-tight">Scheduler</h2>
           {/* Calendar Sync Status */}
           <SyncStatusIndicator
             lastSyncTime={lastSyncTime}
             isSyncing={isSyncing}
             error={syncError}
             eventCount={eventCount}
             onForceSync={forceSync}
             isAuthenticated={isAuthenticated}
           />
         </div>
         <div className="flex gap-4 items-center">
            {/* View Toggle */}
            <div className="bg-black/20 border border-white/10 rounded-lg p-1 flex backdrop-blur-sm">
               <button
                 onClick={() => setViewMode('technicians')}
                 className={`px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-colors ${
                   viewMode === 'technicians'
                     ? 'bg-white/10 text-white rounded border border-white/5 shadow-sm'
                     : 'text-zinc-400 hover:text-white'
                 }`}
               >
                 <Users size={14} />
                 Technicians
               </button>
               <button
                 onClick={() => setViewMode('calendar')}
                 className={`px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-colors ${
                   viewMode === 'calendar'
                     ? 'bg-white/10 text-white rounded border border-white/5 shadow-sm'
                     : 'text-zinc-400 hover:text-white'
                 }`}
               >
                 <LayoutGrid size={14} />
                 Calendar
               </button>
            </div>
            <div className="flex items-center gap-2">
               <button className="p-2 bg-white/5 border border-white/10 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"><ChevronLeft size={16}/></button>
               <button className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm font-bold min-w-[100px]">Today</button>
               <button className="p-2 bg-white/5 border border-white/10 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"><ChevronRight size={16}/></button>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="btn-primary text-white px-5 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-orange-900/20 text-sm"
            >
              <Plus size={16} /> New Project
            </button>
         </div>
      </div>

      <div className="flex gap-6 h-[600px]">
        {/* Main View Area - Calendar or Technicians */}
        <div className="flex-1 glass-card rounded-2xl flex flex-col overflow-hidden relative">
          {viewMode === 'calendar' ? (
            /* Google Calendar Week View */
            <CalendarView
              events={calendarEvents}
              currentDate={currentDate}
              onDateChange={setCurrentDate}
              isSyncing={isSyncing}
              onRefresh={forceSync}
              isAuthenticated={isAuthenticated}
            />
          ) : (
            /* Technicians Gantt View */
            <>
              {/* Header Row */}
              <div className="flex border-b border-white/10 bg-white/5">
                <div className="w-64 p-5 border-r border-white/10 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                  Technician
                </div>
                <div className="flex-1 grid grid-cols-4">
                  {['Mon 18', 'Tue 19', 'Wed 20', 'Thu 21'].map(day => (
                    <div key={day} className="border-r border-white/5 p-4 text-center text-sm font-bold text-zinc-300">
                      {day.split(' ')[0]} <br/> <span className="text-zinc-500 font-normal text-xs">{day.split(' ')[1]}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tech Rows */}
              <div className="overflow-y-auto custom-scrollbar">
                {technicians.map(tech => (
                  <div key={tech.id} className="flex border-b border-white/5 h-28 group hover:bg-white/5 transition-colors">
                    {/* Tech Info */}
                    <div className="w-64 p-5 border-r border-white/10 flex items-center gap-4 shrink-0 bg-white/[0.02]">
                      <div className="relative">
                        <img src={tech.avatar} alt="" className="w-12 h-12 rounded-full object-cover border border-white/10" />
                        <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-black ${tech.status === 'Available' ? 'bg-green-500' : 'bg-blue-500'}`}></div>
                      </div>
                      <div>
                        <div className="text-white text-sm font-bold">{tech.name}</div>
                        <div className={`text-[10px] uppercase font-bold mt-1 tracking-wide ${tech.status === 'Available' ? 'text-green-500' : 'text-blue-500'}`}>{tech.status}</div>
                      </div>
                    </div>

                    {/* Calendar Grid */}
                    <div className="flex-1 grid grid-cols-4 relative">
                      {[0,1,2,3].map(i => <div key={i} className="border-r border-white/5 h-full"></div>)}

                      {/* Demo Events (shown when not authenticated) */}
                      {!isAuthenticated && tech.id === '1' && (
                        <div className="absolute top-3 bottom-3 left-[55%] w-[15%] bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl p-3 flex flex-col justify-center shadow-lg cursor-pointer hover:brightness-110 border border-blue-400/30 group/event">
                          <span className="text-xs font-bold text-white leading-tight group-hover/event:underline">PRJ-00124</span>
                          <span className="text-[10px] text-blue-100 truncate mt-1 opacity-80">Concrete Test</span>
                        </div>
                      )}
                      {!isAuthenticated && tech.id === '1' && (
                        <div className="absolute top-3 bottom-3 left-[70%] w-[10%] bg-gradient-to-br from-purple-600 to-purple-800 rounded-xl p-3 flex flex-col justify-center shadow-lg cursor-pointer hover:brightness-110 ml-1 border border-purple-400/30 group/event">
                          <span className="text-xs font-bold text-white leading-tight group-hover/event:underline">PRJ-00128</span>
                          <span className="text-[10px] text-purple-100 truncate mt-1 opacity-80">Soil</span>
                        </div>
                      )}
                      {!isAuthenticated && tech.id === '2' && (
                        <div className="absolute top-3 bottom-3 left-[60%] w-[20%] bg-gradient-to-br from-brand-orange to-brand-red rounded-xl p-3 flex flex-col justify-center shadow-lg cursor-pointer hover:brightness-110 border border-orange-400/30 group/event">
                          <span className="text-xs font-bold text-white leading-tight group-hover/event:underline">PRJ-00125</span>
                          <span className="text-[10px] text-orange-100 truncate mt-1 opacity-80">Asphalt Coring</span>
                        </div>
                      )}
                      {!isAuthenticated && tech.id === '3' && (
                        <div className="absolute top-3 bottom-3 left-[85%] w-[10%] bg-gradient-to-br from-green-600 to-green-800 rounded-xl p-3 flex flex-col justify-center shadow-lg cursor-pointer hover:brightness-110 border border-green-400/30 group/event">
                          <span className="text-xs font-bold text-white leading-tight group-hover/event:underline">PRJ-00129</span>
                          <span className="text-[10px] text-green-100 truncate mt-1 opacity-80">Concrete</span>
                        </div>
                      )}

                      {/* Google Calendar Events */}
                      {isAuthenticated && getEventsForTech(tech.id!).map((event) => {
                        const dayIndex = 0;
                        const startPercent = (dayIndex * 25) + ((event.startHour - 6) / 12 * 25);
                        const widthPercent = (event.durationHours / 12) * 25;

                        return (
                          <div
                            key={event.id}
                            className="absolute top-3 bottom-3 rounded-xl p-3 flex flex-col justify-center shadow-lg cursor-pointer hover:brightness-110 border border-white/20 group/event"
                            style={{
                              left: `${Math.max(0, Math.min(startPercent, 100 - widthPercent))}%`,
                              width: `${Math.min(widthPercent, 25)}%`,
                              backgroundColor: event.color,
                            }}
                            title={event.title}
                          >
                            <span className="text-xs font-bold text-white leading-tight group-hover/event:underline truncate">
                              {event.title}
                            </span>
                            <span className="text-[10px] text-white/80 truncate mt-1">
                              {event.startHour}:00 - {event.startHour + event.durationHours}:00
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {/* Empty rows to fill space */}
                {[1,2,3].map(i => (
                  <div key={`empty-${i}`} className="flex border-b border-white/5 h-28">
                    <div className="w-64 border-r border-white/10 bg-white/[0.01]"></div>
                    <div className="flex-1 grid grid-cols-4">
                      {[0,1,2,3].map(j => <div key={j} className="border-r border-white/5 h-full"></div>)}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Right Sidebar: Unassigned Jobs */}
        <div className="w-80 shrink-0 flex flex-col gap-4">
           <div className="flex items-center justify-between px-1">
              <h3 className="text-white font-bold text-lg">Unassigned Projects <span className="text-brand-orange bg-brand-orange/10 px-2.5 py-0.5 rounded-full text-xs align-middle border border-brand-orange/20 ml-2">{unassignedJobs.length}</span></h3>
           </div>

           <div className="space-y-3 overflow-y-auto pr-1 custom-scrollbar">
             {unassignedJobs.map(job => (
               <div key={job.id} className="glass-card p-5 rounded-2xl hover:border-zinc-500 cursor-grab active:cursor-grabbing transition-colors group">
                  <div className="flex justify-between items-start mb-2">
                     <span className="text-brand-orange text-[10px] font-bold bg-brand-orange/10 px-2 py-0.5 rounded border border-brand-orange/20">{job.id}</span>
                     {(job.date || job.time) && (
                         <span className="text-zinc-500 text-[10px] font-bold flex items-center gap-1">
                             <Calendar size={10} /> {job.date} {job.time}
                         </span>
                     )}
                  </div>
                  <h4 className="text-white font-bold text-sm mb-3 leading-snug group-hover:text-brand-orange transition-colors">{job.title}</h4>

                  <div className="space-y-2.5 border-t border-white/5 pt-3">
                     <div className="flex items-center gap-3 text-xs text-zinc-400">
                        <MapPin size={14} className="text-zinc-600" />
                        <span className="truncate">{job.location}</span>
                     </div>
                     <div className="flex items-center gap-3 text-xs text-zinc-400">
                        <Wrench size={14} className="text-zinc-600" />
                        <span>{job.type}</span>
                     </div>
                     <div className="flex items-center gap-3 text-xs text-zinc-400">
                        <Clock size={14} className="text-zinc-600" />
                        <span>{job.duration}</span>
                     </div>
                  </div>
               </div>
             ))}
           </div>
        </div>
      </div>

      {/* Create Project Modal */}
      <CreateProjectModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} onCreate={handleCreateProject} />
    </div>
  );
};

export default Scheduler;
