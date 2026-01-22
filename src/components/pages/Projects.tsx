import React, { useState } from 'react';
import { Calendar, MoreHorizontal, Building, AlignLeft, Users, Clock, CheckCircle2, MapPin, Plus, X, RefreshCw, AlertCircle, Trash2 } from 'lucide-react';
import { useProjects, type KanbanCard, type ColumnId, type TechnicianRef } from '@/contexts/ProjectsContext';
import { useGoogleCalendar, useToast } from '@/hooks';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import TechnicianSelectorModal from '@/components/shared/TechnicianSelectorModal';
import ConfirmationDialog from '@/components/ui/ConfirmationDialog';

interface CardProps {
  card: KanbanCard;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, id: string) => void;
  onClick: (card: KanbanCard) => void;
  isJustDropped?: boolean;
  isAutoTransitioned?: boolean;
}

const Card: React.FC<CardProps> = React.memo(({ card, onDragStart, onClick, isJustDropped, isAutoTransitioned }) => {
  // Brand aligned color mapping - theme aware
  const colorStyles = {
    orange: 'bg-gradient-to-br from-brand-orange/20 to-brand-red/10 border-brand-orange/30',
    yellow: 'bg-yellow-500/10 border-yellow-500/20',
    dark: 'glass-card dark:border-white/5 border-slate-200'
  };

  const theme = colorStyles[card.colorTheme];

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, card.id)}
      onClick={() => onClick(card)}
      className={`
        p-4 rounded-[20px] mb-3 relative group transition-all duration-300
        hover:scale-[1.02] dark:hover:shadow-[0_0_20px_rgba(0,0,0,0.4)] hover:shadow-lg
        cursor-pointer active:cursor-grabbing border ${theme}
        hover:border-brand-orange/50
        ${isJustDropped ? 'drop-success' : ''}
        ${isAutoTransitioned ? 'auto-transition-success' : ''}
      `}
    >
      {/* Sync Status Indicator */}
      {card.syncStatus === 'pending' && (
        <div className="absolute top-2 right-2" title="Syncing to calendar...">
          <RefreshCw size={12} className="text-yellow-500 animate-spin" />
        </div>
      )}
      {card.syncStatus === 'failed' && (
        <div className="absolute top-2 right-2" title="Calendar sync failed">
          <AlertCircle size={12} className="text-red-500" />
        </div>
      )}
      {card.syncStatus === 'synced' && card.googleEventId && (
        <div className="absolute top-2 right-2" title="Synced with Google Calendar">
          <Calendar size={12} className="text-green-500" />
        </div>
      )}

      <div className="mb-3">
         <h3 className={`text-sm font-bold leading-snug ${card.colorTheme === 'orange' ? 'text-white' : 'dark:text-zinc-200 text-slate-700'}`}>
            {card.title}
         </h3>
      </div>

      <div className="flex justify-end items-center pointer-events-none">
        <div className="flex -space-x-1.5">
           {card.technicians.slice(0, 3).map((tech, i) => (
               <img key={i} src={tech.avatar} alt="Assignee" className={`w-6 h-6 rounded-full object-cover border-2 ${card.colorTheme === 'orange' ? 'border-brand-orange/50' : 'dark:border-black border-white'}`} />
           ))}
        </div>
      </div>
    </div>
  );
});

interface ProjectModalProps {
  isOpen: boolean;
  project: KanbanCard | null;
  onClose: () => void;
  onDelete: (project: KanbanCard) => void;
  onUpdateTechnicians: (projectId: string, technicians: TechnicianRef[]) => void;
  isDeleting?: boolean;
}

const ProjectModal: React.FC<ProjectModalProps> = ({ isOpen, project, onClose, onDelete, onUpdateTechnicians, isDeleting }) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isTechSelectorOpen, setIsTechSelectorOpen] = useState(false);

  if (!isOpen || !project) return null;

  const handleSaveTechnicians = (technicians: TechnicianRef[]) => {
    onUpdateTechnicians(project.id, technicians);
    setIsTechSelectorOpen(false);
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    onDelete(project);
    setShowDeleteConfirm(false);
  };

  const handleCancelDelete = () => {
    setShowDeleteConfirm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 dark:bg-black/80 bg-black/50 backdrop-blur-sm transition-opacity animate-in fade-in duration-300"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl dark:bg-[#121212] bg-white border dark:border-white/10 border-slate-200 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-8 pb-4 relative">
          <button
            onClick={onClose}
            className="absolute top-6 right-6 p-2 dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/10 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X size={24} />
          </button>

          <div className="flex items-center gap-3 mb-4">
            <span className="dark:text-zinc-500 text-slate-500 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
              <Clock size={12} /> {project.date}
            </span>
          </div>

          <h2 className="text-3xl font-bold dark:text-white text-slate-900 leading-tight mb-2">{project.title}</h2>
        </div>

        {/* Content */}
        <div className="px-8 pb-8 overflow-y-auto custom-scrollbar space-y-8">
          {/* Key Details Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="dark:bg-white/5 bg-slate-50 border dark:border-white/5 border-slate-200 rounded-2xl p-4">
              <div className="flex items-center gap-2 dark:text-zinc-400 text-slate-500 mb-1">
                <Building size={16} />
                <span className="text-xs font-bold uppercase tracking-wide">Client</span>
              </div>
              <p className="dark:text-white text-slate-900 font-medium">{project.client}</p>
            </div>
            <div className="dark:bg-white/5 bg-slate-50 border dark:border-white/5 border-slate-200 rounded-2xl p-4">
              <div className="flex items-center gap-2 dark:text-zinc-400 text-slate-500 mb-1">
                <CheckCircle2 size={16} />
                <span className="text-xs font-bold uppercase tracking-wide">Status</span>
              </div>
              <p className="dark:text-white text-slate-900 font-medium">Active Project</p>
            </div>
            <div className="col-span-2 dark:bg-white/5 bg-slate-50 border dark:border-white/5 border-slate-200 rounded-2xl p-4">
              <div className="flex items-center gap-2 dark:text-zinc-400 text-slate-500 mb-1">
                <MapPin size={16} />
                <span className="text-xs font-bold uppercase tracking-wide">Location</span>
              </div>
              <p className="dark:text-white text-slate-900 font-medium">{project.location || 'Remote/TBD'}</p>
            </div>
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center gap-2 dark:text-zinc-400 text-slate-500 mb-3">
              <AlignLeft size={18} />
              <h3 className="text-sm font-bold uppercase tracking-wide">Description</h3>
            </div>
            <div className="dark:text-zinc-300 text-slate-600 leading-relaxed dark:bg-white/[0.02] bg-slate-50 p-4 rounded-2xl border dark:border-white/5 border-slate-200">
              {project.description}
            </div>
          </div>

          {/* Team */}
          <div>
            <div className="flex items-center gap-2 dark:text-zinc-400 text-slate-500 mb-4">
              <Users size={18} />
              <h3 className="text-sm font-bold uppercase tracking-wide">Assigned Technicians</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {project.technicians.map((tech, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3 rounded-xl dark:bg-white/5 bg-slate-50 border dark:border-white/5 border-slate-200 dark:hover:bg-white/10 hover:bg-slate-100 dark:hover:border-white/10 hover:border-slate-300 transition-colors cursor-pointer group"
                >
                  <img
                    src={tech.avatar}
                    alt={tech.name}
                    className="w-10 h-10 rounded-full border dark:border-white/10 border-slate-200 group-hover:border-brand-orange transition-colors"
                  />
                  <div>
                    <p className="text-sm font-bold dark:text-white text-slate-900">{tech.name}</p>
                    <p className="text-xs dark:text-zinc-500 text-slate-500">Technician</p>
                  </div>
                </div>
              ))}
              <button
                onClick={() => setIsTechSelectorOpen(true)}
                className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed dark:border-white/20 border-slate-300 dark:text-zinc-500 text-slate-500 dark:hover:text-white hover:text-slate-900 hover:border-brand-orange/50 hover:bg-brand-orange/5 transition-all text-sm font-bold"
              >
                <Plus size={16} /> Assign Tech
              </button>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Overlay */}
        {showDeleteConfirm && (
          <ConfirmationDialog
            title="Delete Project?"
            message={`This will permanently delete "${project.title}" and remove it from Google Calendar if synced.`}
            confirmLabel="Delete"
            onConfirm={handleConfirmDelete}
            onCancel={handleCancelDelete}
            isLoading={isDeleting}
            asOverlay
          />
        )}

        {/* Footer Actions */}
        <div className="p-6 border-t dark:border-white/10 border-slate-200 dark:bg-black/20 bg-slate-50 backdrop-blur-md flex justify-between">
          <button
            onClick={handleDeleteClick}
            className="px-4 py-2.5 rounded-xl text-red-500 dark:text-red-400 font-medium hover:text-red-600 dark:hover:text-red-300 hover:bg-red-500/10 transition-colors flex items-center gap-2"
          >
            <Trash2 size={16} />
            Delete
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl dark:text-zinc-400 text-slate-500 font-medium dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/5 hover:bg-slate-100 transition-colors"
            >
              Close
            </button>
            <button className="px-6 py-2.5 rounded-xl bg-brand-orange text-white font-bold hover:bg-brand-red transition-colors shadow-lg shadow-orange-900/20">
              Edit Project
            </button>
          </div>
        </div>
      </div>

      {/* Technician Selector Modal */}
      <TechnicianSelectorModal
        isOpen={isTechSelectorOpen}
        onClose={() => setIsTechSelectorOpen(false)}
        currentTechnicians={project.technicians}
        onSave={handleSaveTechnicians}
      />
    </div>
  );
};

const Projects = () => {
  const { columns, moveCard, deleteProject, updateProjectTechnicians, autoTransitioningIds } = useProjects();
  const { deleteEvent, patchEvent, isLoading: isCalendarLoading } = useGoogleCalendar();
  const { isAuthenticated } = useGoogleAuth();
  const { showToast } = useToast();
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [justDroppedId, setJustDroppedId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<KanbanCard | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Handler to update technicians and refresh local state + sync to Google Calendar
  const handleUpdateTechnicians = async (projectId: string, technicians: TechnicianRef[]) => {
    // Update in context
    updateProjectTechnicians(projectId, technicians);

    // Also update local selectedProject state so modal shows new data
    if (selectedProject && selectedProject.id === projectId) {
      setSelectedProject({
        ...selectedProject,
        technicians,
        assigneeAvatar: technicians[0]?.avatar || selectedProject.assigneeAvatar,
      });

      // Sync to Google Calendar if project has a linked event
      if (isAuthenticated && selectedProject.googleEventId) {
        try {
          const newTechName = technicians[0]?.name || '';
          await patchEvent(selectedProject.googleEventId, {
            extendedProperties: {
              private: {
                techName: newTechName,
              },
            },
          });
          console.log('[Projects] Synced technician to calendar:', selectedProject.googleEventId, newTechName);
        } catch (error) {
          console.error('[Projects] Failed to sync technician to calendar:', error);
          // Don't block the UI update - local state is already updated
        }
      }
    }

    showToast('success', 'Technicians updated');
  };

  const handleDeleteProject = async (project: KanbanCard) => {
    setIsDeleting(true);
    try {
      // If project is synced with Google Calendar, delete the event first
      if (isAuthenticated && project.googleEventId) {
        try {
          await deleteEvent(project.googleEventId);
          console.log('[Projects] Deleted Google Calendar event:', project.googleEventId);
        } catch (error) {
          // Log but don't block deletion - the calendar event might already be deleted
          console.warn('[Projects] Failed to delete calendar event (continuing with project deletion):', error);
        }
      }

      // Delete from local state
      deleteProject(project.id);
      console.log('[Projects] Deleted project:', project.id);

      // Show success toast
      showToast('success', `"${project.title}" has been deleted`);

      // Close modal
      setSelectedProject(null);
    } catch (error) {
      console.error('[Projects] Failed to delete project:', error);
      showToast('error', 'Failed to delete project');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, id: string) => {
    setDraggedCardId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    const target = e.target as HTMLElement;
    setTimeout(() => { target.style.opacity = '0.5'; }, 0);
  };

  const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    target.style.opacity = '1';
    setDraggedCardId(null);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetColumnId: string) => {
    e.preventDefault();
    const cardId = draggedCardId;
    if (!cardId) return;

    moveCard(cardId, targetColumnId as ColumnId);
    setDraggedCardId(null);

    // Trigger drop animation
    setJustDroppedId(cardId);
    setTimeout(() => setJustDroppedId(null), 300);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex justify-between items-end mb-6 shrink-0">
        <div>
          <h2 className="text-3xl font-bold dark:text-white text-slate-900 tracking-tight">Projects Board</h2>
          <p className="dark:text-zinc-500 text-slate-500 mt-1">Manage tasks and project stages. Create new projects from the Scheduler.</p>
        </div>
      </div>

      {/* Kanban Container */}
      <div className="flex-1 min-h-0">
        <div className="grid grid-cols-3 gap-6 h-full">
          {columns.map(col => (
            <div
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className="flex flex-col h-full min-h-0 dark:bg-white/[0.02] bg-slate-50/50 rounded-3xl p-4 border dark:border-white/5 border-slate-200 transition-colors dark:hover:bg-white/[0.04] hover:bg-slate-50"
            >
              {/* Column Header */}
              <div className="flex justify-between items-center mb-4 px-1 shrink-0">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold dark:text-zinc-400 text-slate-500 uppercase tracking-widest">{col.title}</span>
                  <span className="dark:bg-zinc-800 bg-slate-200 dark:text-zinc-400 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full border dark:border-zinc-700 border-slate-300 min-w-[24px] text-center">
                    {col.cards.length}
                  </span>
                </div>
                <div className="flex gap-1">
                  <button className="dark:text-zinc-500 text-slate-400 dark:hover:text-white hover:text-slate-900 p-1.5 rounded-lg dark:hover:bg-white/10 hover:bg-slate-100 transition-colors">
                    <MoreHorizontal size={16} />
                  </button>
                </div>
              </div>

              {/* Cards Scroll Area */}
              <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 pb-2">
                {col.cards.map(card => (
                  <div key={card.id} onDragEnd={handleDragEnd}>
                    <Card
                      card={card}
                      onDragStart={handleDragStart}
                      onClick={setSelectedProject}
                      isJustDropped={card.id === justDroppedId}
                      isAutoTransitioned={autoTransitioningIds.has(card.id)}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Project Detail Modal */}
      <ProjectModal
        isOpen={selectedProject !== null}
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onDelete={handleDeleteProject}
        onUpdateTechnicians={handleUpdateTechnicians}
        isDeleting={isDeleting}
      />
    </div>
  );
};

export default Projects;
