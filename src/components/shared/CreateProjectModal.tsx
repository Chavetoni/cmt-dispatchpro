import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AVAILABLE_TECHS } from '@/contexts/ProjectsContext';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { validateRequired } from '@/utils/validation';
import { MiniCalendarPicker } from './MiniCalendarPicker';
import { TimeRangeSelector } from './TimeRangeSelector';
import type { GoogleCalendarEvent } from '@/services/google-calendar';

export interface CreateProjectData {
  title: string;
  client: string;
  description: string;
  location: string;
  technicians: { name: string; avatar: string }[];
  scheduledDate: string;
  startTime: string;
  endTime: string;
}

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSaving?: boolean;
  onCreate: (data: CreateProjectData) => void;
  /** Optional events for calendar date picker indicators */
  events?: GoogleCalendarEvent[];
}

// Helper to get today's date in YYYY-MM-DD format
const getTodayISO = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
};

const CreateProjectModal: React.FC<CreateProjectModalProps> = ({ isOpen, onClose, onCreate, isSaving, events = [] }) => {
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);
  const [scheduledDate, setScheduledDate] = useState(getTodayISO()); // Default to today
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [errors, setErrors] = useState<{ title?: string; client?: string; description?: string }>({});
  const [showSuccess, setShowSuccess] = useState(false);

  const resetForm = () => {
    setTitle('');
    setClient('');
    setDescription('');
    setLocation('');
    setSelectedTechs([]);
    setScheduledDate(getTodayISO()); // Reset to today, not empty
    setStartTime('09:00');
    setEndTime('17:00');
    setErrors({});
    setShowSuccess(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const titleError = validateRequired(title);
    const clientError = validateRequired(client);
    const descError = validateRequired(description);

    if (titleError || clientError || descError) {
      setErrors({
        title: titleError ?? undefined,
        client: clientError ?? undefined,
        description: descError ?? undefined,
      });
      return;
    }

    const technicians = AVAILABLE_TECHS.filter(t => selectedTechs.includes(t.name));
    onCreate({ title, client, description, location, technicians, scheduledDate, startTime, endTime });

    // Show success animation before closing
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      resetForm();
      onClose();
    }, 600);
  };

  const toggleTech = (name: string) => {
    if (selectedTechs.includes(name)) {
      setSelectedTechs(prev => prev.filter(t => t !== name));
    } else {
      setSelectedTechs(prev => [...prev, name]);
    }
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create New Project" size="md">
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
        <div>
          <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">Project Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors(prev => ({ ...prev, title: undefined }));
            }}
            className={`w-full dark:bg-white/5 bg-slate-50 border dark:text-white text-slate-900 rounded-xl px-4 py-3 focus:outline-none transition-colors dark:placeholder:text-zinc-600 placeholder:text-slate-400 ${
              errors.title ? 'border-red-500/50 focus:border-red-500' : 'dark:border-white/10 border-slate-200 focus:border-brand-orange/50'
            }`}
            placeholder="Project title"
          />
          {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title}</p>}
        </div>
        <div>
          <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">Client</label>
          <input
            type="text"
            value={client}
            onChange={(e) => {
              setClient(e.target.value);
              if (errors.client) setErrors(prev => ({ ...prev, client: undefined }));
            }}
            className={`w-full dark:bg-white/5 bg-slate-50 border dark:text-white text-slate-900 rounded-xl px-4 py-3 focus:outline-none transition-colors dark:placeholder:text-zinc-600 placeholder:text-slate-400 ${
              errors.client ? 'border-red-500/50 focus:border-red-500' : 'dark:border-white/10 border-slate-200 focus:border-brand-orange/50'
            }`}
            placeholder="Client name"
          />
          {errors.client && <p className="text-red-400 text-xs mt-1">{errors.client}</p>}
        </div>
        <div>
          <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">Location</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full dark:bg-white/5 bg-slate-50 border dark:border-white/10 border-slate-200 dark:text-white text-slate-900 rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors dark:placeholder:text-zinc-600 placeholder:text-slate-400"
            placeholder="Location"
          />
        </div>
        <div>
          <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">Description</label>
          <textarea
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors(prev => ({ ...prev, description: undefined }));
            }}
            className={`w-full dark:bg-white/5 bg-slate-50 border dark:text-white text-slate-900 rounded-xl px-4 py-3 focus:outline-none transition-colors min-h-[80px] dark:placeholder:text-zinc-600 placeholder:text-slate-400 ${
              errors.description ? 'border-red-500/50 focus:border-red-500' : 'dark:border-white/10 border-slate-200 focus:border-brand-orange/50'
            }`}
            placeholder="Description"
          />
          {errors.description && <p className="text-red-400 text-xs mt-1">{errors.description}</p>}
        </div>

        {/* Schedule Section */}
        <div className="border-t dark:border-white/10 border-slate-200 pt-4">
          <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-3">
            Schedule (Optional - for Calendar Sync)
          </label>

          {/* Mini Calendar for Date Selection */}
          <div className="dark:bg-white/[0.02] bg-slate-50 border dark:border-white/5 border-slate-200 rounded-xl p-3 mb-4">
            <MiniCalendarPicker
              selectedDate={scheduledDate || null}
              onDateSelect={setScheduledDate}
              events={events}
            />
          </div>

          {/* Time Range Selection */}
          <TimeRangeSelector
            startTime={startTime}
            endTime={endTime}
            onStartTimeChange={setStartTime}
            onEndTimeChange={setEndTime}
          />

          <p className="text-[10px] dark:text-zinc-600 text-slate-400 mt-3">
            When scheduled, project syncs to Google Calendar automatically.
          </p>
        </div>

        {/* Tech Selection */}
        <div>
          <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">Assign Technicians</label>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_TECHS.map(tech => {
              const isSelected = selectedTechs.includes(tech.name);
              return (
                <button
                  type="button"
                  key={tech.name}
                  onClick={() => toggleTech(tech.name)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    isSelected
                      ? 'bg-brand-orange/20 border-brand-orange dark:text-white text-slate-900'
                      : 'dark:bg-white/5 bg-slate-100 dark:border-white/10 border-slate-200 dark:text-zinc-400 text-slate-600 dark:hover:bg-white/10 hover:bg-slate-200'
                  }`}
                >
                  <img src={tech.avatar} alt="" className="w-4 h-4 rounded-full" />
                  {tech.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 flex gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            className="flex-1 py-3 rounded-xl font-bold dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/5 hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving || showSuccess}
            className="flex-1 btn-primary py-3 rounded-xl font-bold text-white shadow-lg shadow-orange-900/20 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {showSuccess ? (
              <CheckCircle2 size={20} className="check-animate text-white" />
            ) : isSaving ? (
              <>
                <LoadingSpinner />
                Saving...
              </>
            ) : (
              'Create Project'
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateProjectModal;
