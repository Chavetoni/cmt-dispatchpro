import React from 'react';
import { X, Trash2, Mail } from 'lucide-react';
import { Technician } from '@/types';

interface TechnicianProfileModalProps {
    technician: Technician;
    onClose: () => void;
    onDelete: (id: string) => void;
}

const TechnicianProfileModal: React.FC<TechnicianProfileModalProps> = ({ technician, onClose, onDelete }) => {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-zinc-900 border border-white/10 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">

                {/* Header */}
                <div className="relative h-32 bg-gradient-to-r from-zinc-800 to-zinc-900">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Profile Content */}
                <div className="px-6 pb-6 -mt-12">
                    <div className="flex flex-col items-center">
                        <img
                            src={technician.avatar}
                            alt={technician.name}
                            className="w-24 h-24 rounded-full border-4 border-zinc-900 shadow-lg object-cover"
                        />

                        <h2 className="mt-4 text-2xl font-bold text-white">{technician.name}</h2>
                        <div className="flex items-center gap-2 text-zinc-400 mt-1">
                            <Mail size={14} />
                            <span className="text-sm">{technician.email}</span>
                        </div>

                        <div className="mt-8 w-full flex flex-col gap-3">
                            <button
                                onClick={() => {
                                    if (confirm('Are you sure you want to delete this technician?')) {
                                        onDelete(technician.id);
                                        onClose();
                                    }
                                }}
                                className="w-full py-3 px-4 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all"
                            >
                                <Trash2 size={18} />
                                Delete Technician
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TechnicianProfileModal;
