import React, { useState, useEffect } from 'react';
import { CheckCircle2, Circle, User } from 'lucide-react';
import { AVAILABLE_TECHS, type TechnicianRef } from '@/contexts/ProjectsContext';
import { useProjects } from '@/contexts/ProjectsContext';
import { useTechnicianAssignments } from '@/hooks/useTechnicianAssignments';
import { useCalendarSync } from '@/hooks/useCalendarSync';
import { useGoogleAuth } from '@/contexts/GoogleAuthContext';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import StatusBadge from '@/components/ui/StatusBadge';

interface TechnicianSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTechnicians: TechnicianRef[];
  onSave: (technicians: TechnicianRef[]) => void;
  isSaving?: boolean;
}

const TechnicianSelectorModal: React.FC<TechnicianSelectorModalProps> = ({
  isOpen,
  onClose,
  currentTechnicians,
  onSave,
  isSaving,
}) => {
  const [selectedNames, setSelectedNames] = useState<string[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);

  // Get project and calendar data for status derivation
  const { columns } = useProjects();
  const { isAuthenticated } = useGoogleAuth();

  // Get time range for today
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  const { events } = useCalendarSync({
    autoStart: isAuthenticated,
    pollInterval: 30000,
    timeMin: startOfDay.toISOString(),
    timeMax: endOfDay.toISOString(),
  });

  // Derive technician assignments
  const technicianAssignments = useTechnicianAssignments({ columns, events });

  // Initialize selected names from current technicians when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedNames(currentTechnicians.map((t) => t.name));
      setShowSuccess(false);
    }
  }, [isOpen, currentTechnicians]);

  const toggleTech = (name: string) => {
    setSelectedNames((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const handleSave = () => {
    const selectedTechs = AVAILABLE_TECHS.filter((t) =>
      selectedNames.includes(t.name)
    );

    // Show success animation
    setShowSuccess(true);
    setTimeout(() => {
      onSave(selectedTechs);
      setShowSuccess(false);
    }, 400);
  };

  const handleClose = () => {
    setSelectedNames([]);
    setShowSuccess(false);
    onClose();
  };

  // Check if selection has changed
  const hasChanges =
    selectedNames.length !== currentTechnicians.length ||
    selectedNames.some((name) => !currentTechnicians.find((t) => t.name === name));

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Assign Technicians" size="sm">
      <div className="space-y-4">
        <p className="dark:text-zinc-400 text-slate-500 text-sm">
          Select technicians to assign to this project.
        </p>

        {/* Technician List */}
        <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
          {AVAILABLE_TECHS.map((tech) => {
            const isSelected = selectedNames.includes(tech.name);
            const assignment = technicianAssignments.find(
              (a) => a.name === tech.name
            );
            const status = assignment?.status || 'Available';
            const projectCount = assignment?.activeProjectCount || 0;

            return (
              <button
                key={tech.name}
                type="button"
                onClick={() => toggleTech(tech.name)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-brand-orange/10 border-brand-orange/50'
                    : 'dark:bg-white/5 bg-slate-50 dark:border-white/10 border-slate-200 dark:hover:bg-white/10 hover:bg-slate-100 dark:hover:border-white/20 hover:border-slate-300'
                }`}
              >
                {/* Selection indicator */}
                <div className="shrink-0">
                  {isSelected ? (
                    <CheckCircle2
                      size={20}
                      className="text-brand-orange"
                    />
                  ) : (
                    <Circle size={20} className="dark:text-zinc-600 text-slate-400" />
                  )}
                </div>

                {/* Avatar */}
                <img
                  src={tech.avatar}
                  alt={tech.name}
                  className={`w-10 h-10 rounded-full border-2 transition-colors ${
                    isSelected ? 'border-brand-orange' : 'dark:border-white/10 border-slate-200'
                  }`}
                />

                {/* Info */}
                <div className="flex-1 text-left">
                  <p
                    className={`text-sm font-bold ${
                      isSelected ? 'dark:text-white text-slate-900' : 'dark:text-zinc-300 text-slate-700'
                    }`}
                  >
                    {tech.name}
                  </p>
                  <p className="text-xs dark:text-zinc-500 text-slate-500">
                    {projectCount > 0
                      ? `${projectCount} active project${projectCount > 1 ? 's' : ''}`
                      : 'No active projects'}
                  </p>
                </div>

                {/* Status badge */}
                <StatusBadge status={status} size="sm" />
              </button>
            );
          })}
        </div>

        {/* Summary */}
        <div className="flex items-center gap-2 text-xs dark:text-zinc-500 text-slate-500 pt-2 border-t dark:border-white/10 border-slate-200">
          <User size={14} />
          <span>
            {selectedNames.length} technician
            {selectedNames.length !== 1 ? 's' : ''} selected
          </span>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            className="flex-1 py-3 rounded-xl font-bold dark:text-zinc-400 text-slate-500 dark:hover:text-white hover:text-slate-900 dark:hover:bg-white/5 hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !hasChanges || showSuccess}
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
      </div>
    </Modal>
  );
};

export default TechnicianSelectorModal;
