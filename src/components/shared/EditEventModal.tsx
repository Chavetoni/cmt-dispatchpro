import React, { useState, useEffect } from 'react';
import { Trash2, CheckCircle2, Circle } from 'lucide-react';
import { AVAILABLE_TECHS } from '@/contexts/ProjectsContext';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ConfirmationDialog from '@/components/ui/ConfirmationDialog';
import { validateRequired } from '@/utils/validation';
import { formatDateTimeWithOffset } from '@/utils/dateTime';
import type { GoogleCalendarEvent, GoogleCalendarEventInput } from '@/services/google-calendar';

export interface EditEventData {
  title: string;
  client: string;
  description: string;
  location: string;
  technicianNames: string[];
  scheduledDate: string;
  startTime: string;
  endTime: string;
}

interface EditEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: GoogleCalendarEvent | null;
  onSave: (eventId: string, data: GoogleCalendarEventInput) => Promise<void>;
  onDelete: (eventId: string) => Promise<void>;
  /** Optional callback to sync technician changes to ProjectsContext */
  onTechnicianChange?: (projectId: string, technicianNames: string[]) => void;
  isSaving?: boolean;
}

/**
 * Parse extended properties from a Google Calendar event
 */
function parseEventData(event: GoogleCalendarEvent): EditEventData {
  const props = event.extendedProperties?.private || {};

  // Parse date and time from event
  const startDateTime = event.start.dateTime ? new Date(event.start.dateTime) : null;
  const endDateTime = event.end.dateTime ? new Date(event.end.dateTime) : null;

  const scheduledDate = startDateTime
    ? startDateTime.toISOString().split('T')[0]
    : event.start.date || '';

  const startTime = startDateTime
    ? `${String(startDateTime.getHours()).padStart(2, '0')}:${String(startDateTime.getMinutes()).padStart(2, '0')}`
    : '09:00';

  const endTime = endDateTime
    ? `${String(endDateTime.getHours()).padStart(2, '0')}:${String(endDateTime.getMinutes()).padStart(2, '0')}`
    : '17:00';

  // Parse description for client info (format: "Client: X\n...")
  let client = '';
  let description = event.description || '';

  if (description) {
    const lines = description.split('\n');
    const clientLine = lines.find(l => l.startsWith('Client:'));

    if (clientLine) {
      client = clientLine.replace('Client:', '').trim();
    }

    // Get remaining description (after removing parsed lines)
    const notesIndex = description.indexOf('Notes:');
    if (notesIndex >= 0) {
      description = description.slice(notesIndex + 6).trim();
    } else {
      // Filter out the metadata lines
      description = lines
        .filter(l => !l.startsWith('Client:') && !l.startsWith('Location:') && !l.startsWith('Technicians:'))
        .join('\n')
        .trim();
    }
  }

  // Parse technician names (stored as comma-separated string in techName)
  const techNameStr = props.techName || '';
  const technicianNames = techNameStr
    ? techNameStr.split(',').map((n: string) => n.trim()).filter(Boolean)
    : [];

  return {
    title: event.summary || '',
    client: client || (props as { client?: string }).client || '',
    description,
    location: event.location || '',
    technicianNames,
    scheduledDate,
    startTime,
    endTime,
  };
}

/**
 * Build Google Calendar event input from form data
 */
function buildEventInput(data: EditEventData): GoogleCalendarEventInput {
  // Build start/end datetime using RFC3339 format with embedded timezone offset
  const startDateTime = data.scheduledDate && data.startTime
    ? formatDateTimeWithOffset(data.scheduledDate, data.startTime)
    : undefined;
  const endDateTime = data.scheduledDate && data.endTime
    ? formatDateTimeWithOffset(data.scheduledDate, data.endTime)
    : undefined;

  // Build description with metadata
  const descriptionParts = [
    `Client: ${data.client}`,
    data.location && `Location: ${data.location}`,
    data.technicianNames.length > 0 && `Technicians: ${data.technicianNames.join(', ')}`,
    data.description && `\nNotes: ${data.description}`,
  ].filter(Boolean);

  // Store technicians as comma-separated string in extendedProperties
  const techNameStr = data.technicianNames.join(', ');

  return {
    summary: data.title,
    description: descriptionParts.join('\n'),
    location: data.location || undefined,
    start: startDateTime
      ? { dateTime: startDateTime }
      : { date: data.scheduledDate },
    end: endDateTime
      ? { dateTime: endDateTime }
      : { date: data.scheduledDate },
    extendedProperties: {
      private: {
        techName: techNameStr,
        client: data.client,
      },
    },
  };
}

const EditEventModal: React.FC<EditEventModalProps> = ({
  isOpen,
  onClose,
  event,
  onSave,
  onDelete,
  onTechnicianChange,
  isSaving = false,
}) => {
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [selectedTechNames, setSelectedTechNames] = useState<string[]>([]);
  const [scheduledDate, setScheduledDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [errors, setErrors] = useState<{ title?: string }>({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Populate form when event changes
  useEffect(() => {
    if (event) {
      const data = parseEventData(event);
      setTitle(data.title);
      setClient(data.client);
      setDescription(data.description);
      setLocation(data.location);
      setSelectedTechNames(data.technicianNames);
      setScheduledDate(data.scheduledDate);
      setStartTime(data.startTime);
      setEndTime(data.endTime);
      setErrors({});
      setShowDeleteConfirm(false);
      setShowSuccess(false);
    }
  }, [event]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const titleError = validateRequired(title);
    if (titleError) {
      setErrors({ title: titleError ?? undefined });
      return;
    }

    if (!event) return;

    const eventInput = buildEventInput({
      title,
      client,
      description,
      location,
      technicianNames: selectedTechNames,
      scheduledDate,
      startTime,
      endTime,
    });

    await onSave(event.id, eventInput);

    // Sync technician change to ProjectsContext if linked to a project
    const projectId = event.extendedProperties?.private?.projectId;
    if (projectId && onTechnicianChange) {
      onTechnicianChange(projectId, selectedTechNames);
    }

    // Show success animation before closing
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      onClose();
    }, 600);
  };

  const handleDelete = async () => {
    if (!event) return;

    setIsDeleting(true);
    try {
      await onDelete(event.id);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClose = () => {
    setShowDeleteConfirm(false);
    onClose();
  };

  // Generate time options in 15-minute increments
  const timeOptions = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const label = new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
      timeOptions.push({ value: time, label });
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Edit Event" size="md">
      {showDeleteConfirm ? (
        <ConfirmationDialog
          title="Delete Event?"
          message={
            <>
              This will permanently delete "{title}" from Google Calendar.
              <br />
              This action cannot be undone.
            </>
          }
          confirmLabel="Delete Event"
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
          isLoading={isDeleting}
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">
              Event Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors({});
              }}
              className={`w-full dark:bg-white/5 bg-slate-50 border dark:text-white text-slate-900 rounded-xl px-4 py-3 focus:outline-none transition-colors dark:placeholder:text-zinc-600 placeholder:text-slate-400 ${
                errors.title
                  ? 'border-red-500/50 focus:border-red-500'
                  : 'dark:border-white/10 border-slate-200 focus:border-brand-orange/50'
              }`}
              placeholder="Event title"
            />
            {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title}</p>}
          </div>

          {/* Client */}
          <div>
            <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">
              Client
            </label>
            <input
              type="text"
              value={client}
              onChange={(e) => setClient(e.target.value)}
              className="w-full dark:bg-white/5 bg-slate-50 border dark:border-white/10 border-slate-200 dark:text-white text-slate-900 rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors dark:placeholder:text-zinc-600 placeholder:text-slate-400"
              placeholder="Client name"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full dark:bg-white/5 bg-slate-50 border dark:border-white/10 border-slate-200 dark:text-white text-slate-900 rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors dark:placeholder:text-zinc-600 placeholder:text-slate-400"
              placeholder="Event location"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">
              Notes
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full dark:bg-white/5 bg-slate-50 border dark:border-white/10 border-slate-200 dark:text-white text-slate-900 rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors min-h-[80px] dark:placeholder:text-zinc-600 placeholder:text-slate-400"
              placeholder="Additional notes..."
            />
          </div>

          {/* Schedule Section */}
          <div className="border-t dark:border-white/10 border-slate-200 pt-4">
            <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-3">
              Schedule
            </label>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] dark:text-zinc-500 text-slate-500 mb-1">Date</label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full dark:bg-white/5 bg-slate-50 border dark:border-white/10 border-slate-200 dark:text-white text-slate-900 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange/50 transition-colors"
                />
              </div>
              <div>
                <label className="block text-[10px] dark:text-zinc-500 text-slate-500 mb-1">Start Time</label>
                <select
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full dark:bg-white/5 bg-slate-50 border dark:border-white/10 border-slate-200 dark:text-white text-slate-900 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange/50 transition-colors"
                >
                  {timeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value} className="dark:bg-zinc-900 bg-white">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] dark:text-zinc-500 text-slate-500 mb-1">End Time</label>
                <select
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full dark:bg-white/5 bg-slate-50 border dark:border-white/10 border-slate-200 dark:text-white text-slate-900 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange/50 transition-colors"
                >
                  {timeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value} className="dark:bg-zinc-900 bg-white">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Technician Selection - Multi-select */}
          <div>
            <label className="block text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider mb-2">
              Assign Technicians
              {selectedTechNames.length > 0 && (
                <span className="ml-2 text-brand-orange">({selectedTechNames.length} selected)</span>
              )}
            </label>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_TECHS.map((tech) => {
                const isSelected = selectedTechNames.includes(tech.name);
                return (
                  <button
                    type="button"
                    key={tech.name}
                    onClick={() => {
                      setSelectedTechNames((prev) =>
                        isSelected
                          ? prev.filter((n) => n !== tech.name)
                          : [...prev, tech.name]
                      );
                    }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                      isSelected
                        ? 'bg-brand-orange/20 border-brand-orange dark:text-white text-slate-900'
                        : 'dark:bg-white/5 bg-slate-100 dark:border-white/10 border-slate-200 dark:text-zinc-400 text-slate-600 dark:hover:bg-white/10 hover:bg-slate-200'
                    }`}
                  >
                    {isSelected ? (
                      <CheckCircle2 size={14} className="text-brand-orange" />
                    ) : (
                      <Circle size={14} className="dark:text-zinc-600 text-slate-400" />
                    )}
                    <img src={tech.avatar} alt="" className="w-4 h-4 rounded-full" />
                    {tech.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isSaving}
              className="px-4 py-3 rounded-xl font-bold text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-red-500/30 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Trash2 size={16} />
              Delete
            </button>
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
                'Save Changes'
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default EditEventModal;
