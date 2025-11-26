import React, { useState } from 'react';
import { Search, Filter, Download, Plus } from 'lucide-react';
import { Technician } from '@/types';
import TechnicianProfileModal from './TechnicianProfileModal';

const mockTechnicians: Technician[] = [
  { id: '1', name: 'John Doe', email: 'j.doe@example.com', status: 'Available', currentAssignment: 'Project #1234 - Concrete Pour', avatar: 'https://picsum.photos/seed/john/200', certs: ['ACI', 'NICET'] },
  { id: '2', name: 'Jane Smith', email: 'j.smith@example.com', status: 'On-Site', currentAssignment: 'Project #5678 - Soil Compaction', avatar: 'https://picsum.photos/seed/jane/200', certs: ['ACI'] },
  { id: '3', name: 'Mike Ross', email: 'm.ross@example.com', status: 'Traveling', currentAssignment: 'Project #9101 - Rebar Inspection', avatar: 'https://picsum.photos/seed/mike/200', certs: ['NICET'] },
  { id: '4', name: 'Emily White', email: 'e.white@example.com', status: 'Off-Duty', currentAssignment: 'N/A', avatar: 'https://picsum.photos/seed/emily/200', certs: ['ACI', 'NICET II'] },
  { id: '5', name: 'David Green', email: 'd.green@example.com', status: 'Available', currentAssignment: 'N/A', avatar: 'https://picsum.photos/seed/david/200', certs: ['ACI'] },
];



const Technicians = () => {
  const [technicians, setTechnicians] = useState<Technician[]>(mockTechnicians);
  const [selectedTechnician, setSelectedTechnician] = useState<Technician | null>(null);

  const handleDelete = (id: string) => {
    setTechnicians(prev => prev.filter(t => t.id !== id));
    setSelectedTechnician(null);
  };

  const filteredTechs = technicians;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Technicians</h2>
          <p className="text-zinc-500 mt-1">Manage your field team and certifications.</p>
        </div>
        <button className="btn-primary px-6 py-2.5 rounded-full font-medium flex items-center gap-2 shadow-lg shadow-orange-900/20">
          <Plus size={18} />
          Add Technician
        </button>
      </div>

      {/* Controls */}
      <div className="glass-card p-2 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="flex items-center gap-2 w-full md:w-auto p-2">
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
            <input
              type="text"
              placeholder="Search technicians..."
              className="w-full bg-white/5 border border-white/10 text-white rounded-xl pl-12 pr-4 py-2.5 focus:outline-none focus:border-brand-orange/50 transition-colors placeholder:text-zinc-600"
            />
          </div>
          <button className="p-2.5 text-zinc-400 hover:text-white bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors">
            <Filter size={20} />
          </button>
        </div>

        <div className="flex items-center gap-3 pr-2">

          <button className="flex items-center gap-2 text-zinc-300 hover:text-white px-4 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm font-medium">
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
              <tr className="border-b border-white/10 bg-white/5">
                <th className="px-6 py-5 text-xs font-bold text-zinc-500 uppercase tracking-wider">Technician</th>
                <th className="px-6 py-5 text-xs font-bold text-zinc-500 uppercase tracking-wider">Current Assignment</th>
                <th className="px-6 py-5 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredTechs.map((tech) => (
                <tr key={tech.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-5 whitespace-nowrap">
                    <div className="flex items-center gap-4">
                      <img src={tech.avatar} alt="" className="w-10 h-10 rounded-full object-cover border-2 border-white/10 group-hover:border-brand-orange/50 transition-colors" />
                      <div>
                        <div className="font-bold text-white text-sm">{tech.name}</div>
                        <div className="text-xs text-zinc-500">{tech.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap">
                    <span className={`text-sm font-medium ${tech.currentAssignment === 'N/A' ? 'text-zinc-600' : 'text-zinc-300'}`}>
                      {tech.currentAssignment}
                    </span>
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap text-right">
                    <button
                      onClick={() => setSelectedTechnician(tech)}
                      className="text-brand-orange hover:text-white text-sm font-bold mr-4 hover:underline transition-all"
                    >
                      View Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTechnician && (
        <TechnicianProfileModal
          technician={selectedTechnician}
          onClose={() => setSelectedTechnician(null)}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
};

export default Technicians;
