import React, { useState } from 'react';
import { Search, Calendar as CalendarIcon, FileText, CheckCircle2, X, Plus, ChevronLeft, ChevronRight, Download, Eye, MoreHorizontal, Filter } from 'lucide-react';
import { Report } from '@/types';

const mockReports: Report[] = [
  { id: 'REP-2024-00123', projectId: 'PRJ-101', projectName: 'Downtown Tower Crane Foundation', type: 'Concrete Compression Test', technicianName: 'John Doe', submittedDate: '2024-07-21', status: 'Approved' },
  { id: 'REP-2024-00124', projectId: 'PRJ-202', projectName: 'Highway 401 Expansion', type: 'Soil Compaction', technicianName: 'Jane Smith', submittedDate: '2024-07-20', status: 'Pending' },
  { id: 'REP-2024-00125', projectId: 'PRJ-305', projectName: 'East-Side Medical Center', type: 'Rebar Inspection', technicianName: 'Mike Ross', submittedDate: '2024-07-19', status: 'Rejected' },
  { id: 'REP-2024-00126', projectId: 'PRJ-101', projectName: 'North Bridge Retrofit', type: 'Asphalt Density', technicianName: 'Sarah Chen', submittedDate: '2024-07-18', status: 'Approved' },
  { id: 'REP-2024-00127', projectId: 'PRJ-404', projectName: 'Metro Line Extension', type: 'Concrete Strength', technicianName: 'John Doe', submittedDate: '2024-07-17', status: 'Pending' },
  { id: 'REP-2024-00128', projectId: 'PRJ-505', projectName: 'Ocean View Condos', type: 'Fireproofing Thickness', technicianName: 'Mike Ross', submittedDate: '2024-07-16', status: 'Approved' },
  { id: 'REP-2024-00129', projectId: 'PRJ-606', projectName: 'Westfield Mall Parking', type: 'Concrete Slump', technicianName: 'David Green', submittedDate: '2024-07-15', status: 'Approved' },
  { id: 'REP-2024-00130', projectId: 'PRJ-707', projectName: 'City Library Renovation', type: 'Bolt Torque', technicianName: 'Emily White', submittedDate: '2024-07-15', status: 'Pending' },
];

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    'Approved': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    'Pending': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    'Rejected': 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  };

  const dotColor: Record<string, string> = {
    'Approved': 'bg-emerald-400',
    'Pending': 'bg-amber-400',
    'Rejected': 'bg-rose-400',
  };

  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${styles[status]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor[status]} shadow-[0_0_6px_currentColor]`}></span>
      {status}
    </div>
  );
};

const Reports = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredReports = mockReports.filter(report => {
    const term = searchTerm.toLowerCase();
    return (
      report.projectName.toLowerCase().includes(term) ||
      report.id.toLowerCase().includes(term) ||
      report.technicianName.toLowerCase().includes(term)
    );
  });

  return (
    <div className="flex h-[calc(100vh-2rem)] gap-6">
      {/* Filters Sidebar */}
      <div className="w-64 shrink-0 hidden xl:flex flex-col gap-6">
        <div className="glass-card p-6 rounded-2xl h-full">
            <div className="mb-6">
                <h3 className="text-white font-bold text-lg">Filters</h3>
                <p className="text-zinc-500 text-sm">Refine report results</p>
            </div>

            <div className="space-y-3">
                <button className="w-full flex items-center justify-between bg-brand-orange/10 p-3 rounded-xl text-brand-orange border border-brand-orange/30 transition-colors group">
                    <div className="flex items-center gap-3">
                        <CalendarIcon size={18} />
                        <span className="text-sm font-bold">Date Range</span>
                    </div>
                </button>
                <button className="w-full flex items-center gap-3 hover:bg-white/5 p-3 rounded-xl text-zinc-400 hover:text-white transition-colors border border-transparent hover:border-white/10">
                    <FileText size={18} />
                    <span className="text-sm font-medium">Project</span>
                </button>
                <button className="w-full flex items-center gap-3 hover:bg-white/5 p-3 rounded-xl text-zinc-400 hover:text-white transition-colors border border-transparent hover:border-white/10">
                    <CheckCircle2 size={18} />
                    <span className="text-sm font-medium">Status</span>
                </button>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 space-y-3">
                <button className="w-full btn-primary text-white font-bold py-2.5 rounded-xl transition-all shadow-lg shadow-orange-900/20 text-sm">
                    Apply Filters
                </button>
                <button
                  onClick={() => setSearchTerm('')}
                  className="w-full flex items-center justify-center gap-2 text-zinc-500 hover:text-white py-2 text-sm font-medium transition-colors"
                >
                    <X size={14} /> Clear All
                </button>
            </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex justify-between items-end mb-6">
          <div>
              <h2 className="text-3xl font-bold text-white tracking-tight">Reports</h2>
              <p className="text-zinc-500 mt-1">View and manage filed reports.</p>
          </div>
          <button className="btn-primary text-white px-5 py-2.5 rounded-full font-bold flex items-center gap-2 shadow-lg shadow-orange-900/20 text-sm">
             <Plus size={18} /> Generate Report
          </button>
        </div>

        {/* Toolbar */}
        <div className="glass-card p-2 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center mb-6">
           <div className="flex items-center gap-2 w-full md:w-auto p-1">
             <div className="relative flex-1 md:w-96">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by Project, Report ID, or Technician..."
                  className="w-full bg-white/5 border border-white/10 text-white rounded-xl pl-12 pr-4 py-2.5 focus:outline-none focus:border-brand-orange/50 transition-colors placeholder:text-zinc-600 text-sm"
                />
             </div>
             <button className="xl:hidden p-2.5 text-zinc-400 hover:text-white bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors">
                <Filter size={20} />
             </button>
           </div>

           <div className="flex items-center gap-3 pr-2">
              <span className="text-sm text-zinc-500 font-medium hidden md:block">
                Showing <span className="text-white">{filteredReports.length}</span> of <span className="text-white">{mockReports.length}</span>
              </span>
              <div className="h-6 w-px bg-white/10 hidden md:block mx-2"></div>
              <button className="flex items-center gap-2 text-zinc-400 hover:text-white px-3 py-2 rounded-lg hover:bg-white/5 transition-colors text-sm font-medium">
                <Download size={16} />
                Export CSV
              </button>
           </div>
        </div>

        {/* List View */}
        <div className="glass-card rounded-2xl overflow-hidden flex-1 flex flex-col border border-white/10">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02]">
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider w-32">Report ID</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Project Name</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Technician</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredReports.length > 0 ? (
                  filteredReports.map((report) => (
                    <tr key={report.id} className="hover:bg-white/[0.03] transition-colors group cursor-pointer">
                      <td className="px-6 py-4 whitespace-nowrap">
                          <span className="font-mono text-xs font-medium text-zinc-500 group-hover:text-brand-orange transition-colors">{report.id}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-bold text-white">{report.projectName}</div>
                          <div className="text-[10px] text-zinc-500">{report.projectId}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-zinc-300">{report.type}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] font-bold text-zinc-400 border border-white/10">
                                  {report.technicianName.split(' ').map(n => n[0]).join('')}
                              </div>
                              <span className="text-sm text-zinc-300">{report.technicianName}</span>
                          </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-zinc-400 font-medium">{report.submittedDate}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                          <StatusBadge status={report.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
                                  <Eye size={16} />
                              </button>
                              <button className="p-2 text-zinc-400 hover:text-brand-orange hover:bg-brand-orange/10 rounded-lg transition-colors">
                                  <Download size={16} />
                              </button>
                              <button className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
                                  <MoreHorizontal size={16} />
                              </button>
                          </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-zinc-500">
                      No reports found matching "{searchTerm}"
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="mt-auto border-t border-white/10 p-4 flex items-center justify-between bg-white/[0.02]">
             <span className="text-xs text-zinc-500">Showing page 1 of 1</span>
             <div className="flex items-center gap-2">
                <button className="p-2 text-zinc-500 hover:text-white disabled:opacity-50 hover:bg-white/5 rounded-lg transition-colors">
                    <ChevronLeft size={16} />
                </button>
                <div className="flex gap-1">
                    <button className="w-8 h-8 rounded-lg bg-brand-orange text-white text-xs font-bold shadow-lg shadow-orange-900/20">1</button>
                </div>
                <button className="p-2 text-zinc-500 hover:text-white hover:bg-white/5 rounded-lg transition-colors">
                    <ChevronRight size={16} />
                </button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
