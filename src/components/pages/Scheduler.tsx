import React, { useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Plus, Loader2 } from 'lucide-react';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import { useProjects, type KanbanCard } from '@/contexts/ProjectsContext';
import { useGoogleCalendar, useCalendarSync, useToast, useDynamicDateRange } from '@/hooks';
import { SyncStatusIndicator } from '@/components/google-auth';
import { CalendarView, type EventDropData } from '@/components/calendar';
import { projectToGoogleEvent } from '@/services/google-calendar/mapper';
import CreateProjectModal, { type CreateProjectData } from '@/components/shared/CreateProjectModal';
import EditEventModal from '@/components/shared/EditEventModal';
import TodaySummary from '@/components/shared/TodaySummary';
import type { GoogleCalendarEvent, GoogleCalendarEventInput } from '@/services/google-calendar';
import { getTechnicianAvatar } from '@/data/technicians';
import { formatDateTimeWithOffset } from '@/utils/dateTime';

const Scheduler = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<GoogleCalendarEvent | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [justDroppedEventId, setJustDroppedEventId] = useState<string | null>(null);
  const [todayRefreshTrigger, setTodayRefreshTrigger] = useState(0);

  // Projects context for Kanban integration
  const { addProjectWithSync, updateProjectSyncStatus, updateProject, deleteProject, updateProjectTechnicians } = useProjects();

  // Toast notifications
  const { showToast } = useToast();

  // Google Calendar integration
  const { isAuthenticated } = useGoogleAuth();
  const { createEvent, updateEvent, patchEvent, deleteEvent } = useGoogleCalendar();

  // Dynamic date range for week navigation
  const {
    timeMin,
    timeMax,
    currentDate,
    setWeekFromDate,
    goToNextWeek,
    goToPreviousWeek,
    goToToday,
    isCurrentWeek,
  } = useDynamicDateRange();

  // Calendar sync with 30-second polling - reacts to date range changes
  const {
    events: calendarEvents,
    isSyncing,
    error: syncError,
    lastSyncTime,
    eventCount,
    forceSync,
  } = useCalendarSync({
    pollInterval: 30000,
    timeMin,
    timeMax,
    autoStart: true,
  });

  // Handle date changes from calendar view - updates the week if needed
  const handleDateChange = useCallback((date: Date) => {
    setWeekFromDate(date);
  }, [setWeekFromDate]);

  const handleCreateProject = useCallback(async (data: CreateProjectData) => {
    setIsSaving(true);

    // Diagnostic logging to help debug calendar sync
    console.log('[handleCreateProject] Creating project with:', {
      isAuthenticated,
      scheduledDate: data.scheduledDate,
      startTime: data.startTime,
      endTime: data.endTime,
      willSyncToCalendar: !!(isAuthenticated && data.scheduledDate && data.startTime && data.endTime),
    });

    try {
      // Format display date
      const displayDate = data.scheduledDate
        ? new Date(data.scheduledDate).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : 'Unscheduled';

      // Build the project card data for Kanban
      const projectData: Omit<KanbanCard, 'id'> = {
        title: data.title,
        date: displayDate,
        assigneeAvatar: data.technicians[0]?.avatar || 'https://picsum.photos/seed/new/100',
        colorTheme: 'orange',
        client: data.client,
        description: data.description,
        technicians: data.technicians,
        location: data.location,
        progress: 0,
        scheduledDate: data.scheduledDate,
        startTime: data.startTime,
        endTime: data.endTime,
      };

      // Add to Kanban board (returns ID for calendar sync)
      const projectId = addProjectWithSync(projectData);

      // If authenticated and has schedule info, create Google Calendar event
      if (isAuthenticated && data.scheduledDate && data.startTime && data.endTime) {
        console.log('[handleCreateProject] Attempting to create Google Calendar event...');
        const cardWithId = { ...projectData, id: projectId } as KanbanCard;
        const eventInput = projectToGoogleEvent(cardWithId);
        console.log('[handleCreateProject] Event input:', eventInput);

        if (eventInput) {
          try {
            const calendarEvent = await createEvent(eventInput);
            console.log('[handleCreateProject] Successfully created event:', calendarEvent.id);
            updateProjectSyncStatus(projectId, 'synced', calendarEvent.id);
            // Trigger calendar sync so calendar views update
            forceSync();
            // Also trigger TodaySummary refresh for today's events
            // Small delay to ensure Google API has processed the new event
            setTimeout(() => {
              setTodayRefreshTrigger(prev => prev + 1);
            }, 500);
          } catch (error) {
            console.error('[handleCreateProject] Failed to create event:', error);
            updateProjectSyncStatus(projectId, 'failed');
            const message = error instanceof Error ? error.message : 'Failed to sync with Google Calendar';
            showToast('error', `Project created but calendar sync failed: ${message}`);
          }
        } else {
          console.warn('[handleCreateProject] projectToGoogleEvent returned null - missing schedule info');
        }
      } else {
        console.log('[handleCreateProject] Skipping calendar sync - missing required fields');
        // No calendar sync needed/possible - mark as synced (no calendar event)
        updateProjectSyncStatus(projectId, 'synced');
      }
    } finally {
      setIsSaving(false);
    }
  }, [isAuthenticated, createEvent, forceSync, addProjectWithSync, updateProjectSyncStatus]);

  // Handle event click to open edit modal
  const handleEventClick = useCallback((event: GoogleCalendarEvent) => {
    setSelectedEvent(event);
    setIsEditModalOpen(true);
  }, []);

  // Handle saving event changes
  const handleSaveEvent = useCallback(async (eventId: string, data: GoogleCalendarEventInput) => {
    setIsSaving(true);
    try {
      await updateEvent(eventId, data);
      forceSync(); // Refresh calendar after update
      showToast('success', 'Event updated successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update event';
      showToast('error', message);
    } finally {
      setIsSaving(false);
    }
  }, [updateEvent, forceSync, showToast]);

  // Handle deleting an event
  const handleDeleteEvent = useCallback(async (eventId: string) => {
    try {
      // Find the event to get its linked project ID
      const event = calendarEvents.find(e => e.id === eventId);
      const projectId = event?.extendedProperties?.private?.projectId;

      // Delete from Google Calendar
      await deleteEvent(eventId);

      // Also delete from ProjectsContext if this event is linked to a project
      if (projectId) {
        deleteProject(projectId);
        console.log('[Scheduler] Deleted linked project:', projectId);
      }

      forceSync(); // Refresh calendar after delete
      showToast('success', 'Event deleted successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete event';
      showToast('error', message);
    }
  }, [deleteEvent, forceSync, showToast, calendarEvents, deleteProject]);

  // Handle technician change from EditEventModal - sync to ProjectsContext
  const handleTechnicianChange = useCallback((projectId: string, technicianNames: string[]) => {
    // Convert technician names array to TechnicianRef array
    const technicians = technicianNames.map((name) => ({
      name,
      avatar: getTechnicianAvatar(name),
    }));

    updateProjectTechnicians(projectId, technicians);
    console.log('[Scheduler] Synced technician change to project:', projectId, technicianNames);
  }, [updateProjectTechnicians]);

  // Handle event drag-and-drop (Calendar view)
  const handleEventDrop = useCallback(async (data: EventDropData) => {
    const { event, newDate, newStartTime, newEndTime } = data;

    // Build the update payload with proper RFC3339 datetime format
    const startDateTime = formatDateTimeWithOffset(newDate, newStartTime);
    const endDateTime = formatDateTimeWithOffset(newDate, newEndTime);

    setIsSaving(true);
    try {
      // Use PATCH for partial updates - only send start and end times
      await patchEvent(event.id, {
        start: {
          dateTime: startDateTime,
        },
        end: {
          dateTime: endDateTime,
        },
      });

      // Sync with Projects board if this event is linked to a project
      const projectId = event.extendedProperties?.private?.projectId;
      if (projectId) {
        updateProject(projectId, {
          scheduledDate: newDate,
          startTime: newStartTime,
          endTime: newEndTime,
        });
      }

      forceSync(); // Refresh calendar after update

      // Trigger drop animation AFTER sync completes and React re-renders with new positions
      setTimeout(() => {
        setJustDroppedEventId(event.id);
        setTimeout(() => setJustDroppedEventId(null), 300);
      }, 100);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to reschedule event';
      showToast('error', message);
    } finally {
      setIsSaving(false);
    }
  }, [patchEvent, forceSync, formatDateTimeWithOffset, updateProject, showToast]);

  return (
    <div className="flex flex-col h-full gap-6">
      <div className="flex justify-between items-center">
         <div className="flex items-center gap-4">
           <h2 className="text-3xl font-bold dark:text-white text-slate-900 tracking-tight">Scheduler</h2>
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
            <div className="flex items-center gap-2">
               <button className="p-2 dark:bg-white/5 bg-slate-100 border dark:border-white/10 border-slate-200 rounded-lg dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/10 hover:bg-slate-200 transition-colors"><ChevronLeft size={16}/></button>
               <button className="px-4 py-2 dark:bg-white/5 bg-slate-100 border dark:border-white/10 border-slate-200 rounded-lg dark:text-white text-slate-900 text-sm font-bold min-w-[100px]">Today</button>
               <button className="p-2 dark:bg-white/5 bg-slate-100 border dark:border-white/10 border-slate-200 rounded-lg dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/10 hover:bg-slate-200 transition-colors"><ChevronRight size={16}/></button>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="btn-primary text-white px-5 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-orange-900/20 text-sm"
            >
              <Plus size={16} /> New Project
            </button>
         </div>
      </div>

      <div className="flex gap-6 h-[calc(100vh-180px)]">
        {/* Main View Area - Calendar */}
        <div className="flex-1 glass-card rounded-2xl flex flex-col overflow-hidden relative">
          {/* Saving Overlay */}
          {isSaving && (
            <div className="absolute inset-0 dark:bg-black/30 bg-slate-500/30 backdrop-blur-sm z-40 flex items-center justify-center rounded-2xl">
              <div className="dark:bg-black/80 bg-white border dark:border-white/10 border-slate-200 px-4 py-3 rounded-xl flex items-center gap-3 shadow-xl">
                <Loader2 size={18} className="text-brand-orange animate-spin" />
                <span className="dark:text-white text-slate-900 text-sm font-medium">Updating calendar...</span>
              </div>
            </div>
          )}
          {/* Google Calendar Week View */}
          <CalendarView
            events={calendarEvents}
            currentDate={currentDate}
            onDateChange={handleDateChange}
            isSyncing={isSyncing}
            onRefresh={forceSync}
            isAuthenticated={isAuthenticated}
            onEventClick={handleEventClick}
            onEventDrop={handleEventDrop}
            showToast={showToast}
            justDroppedEventId={justDroppedEventId}
          />
        </div>

        {/* Right Sidebar: Today's Summary */}
        <TodaySummary refreshTrigger={todayRefreshTrigger} />
      </div>

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateProject}
        isSaving={isSaving}
        events={calendarEvents}
      />

      {/* Edit Event Modal */}
      <EditEventModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedEvent(null);
        }}
        event={selectedEvent}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
        onTechnicianChange={handleTechnicianChange}
        isSaving={isSaving}
      />

    </div>
  );
};

export default Scheduler;
