import React, { useState } from 'react';
import { Calendar, MoreHorizontal, ArrowRight, Building, AlignLeft, Users, Clock, CheckCircle2, MapPin, Plus, X } from 'lucide-react';

// Define types for the Kanban board
interface TechnicianRef {
  name: string;
  avatar: string;
}

interface KanbanCard {
  id: string;
  title: string;
  date: string;
  priority: 'High' | 'Medium' | 'Low';
  assigneeAvatar: string;
  colorTheme: 'orange' | 'dark' | 'yellow';
  client: string;
  description: string;
  technicians: TechnicianRef[];
  location?: string;
}

interface KanbanColumn {
  id: string;
  title: string;
  cards: KanbanCard[];
}

// Available Technicians for Assignment
const AVAILABLE_TECHS: TechnicianRef[] = [
    { name: 'Sarah Connor', avatar: 'https://picsum.photos/seed/1/100' },
    { name: 'Mike Ross', avatar: 'https://picsum.photos/seed/mike/100' },
    { name: 'Jane Smith', avatar: 'https://picsum.photos/seed/2/100' },
    { name: 'David Green', avatar: 'https://picsum.photos/seed/david/100' },
    { name: 'Emily White', avatar: 'https://picsum.photos/seed/4/100' },
    { name: 'John Doe', avatar: 'https://picsum.photos/seed/11/100' },
    { name: 'Chen Wei', avatar: 'https://picsum.photos/seed/6/100' },
    { name: 'Alex Johnson', avatar: 'https://picsum.photos/seed/12/100' },
];

// Initial Mock Data
const INITIAL_COLUMNS: KanbanColumn[] = [
  {
    id: 'backlog',
    title: 'Pending',
    cards: [
      {
        id: '1',
        title: 'Profile UI Updates',
        date: 'Today',
        priority: 'High',
        assigneeAvatar: 'https://picsum.photos/seed/1/100',
        colorTheme: 'orange',
        client: 'Apex Construction',
        description: 'Create high-fidelity mockups for the new user profile section, focusing on the technician certification upload flow and bio editing.',
        technicians: [
            { name: 'Sarah Connor', avatar: 'https://picsum.photos/seed/1/100' },
            { name: 'Mike Ross', avatar: 'https://picsum.photos/seed/mike/100' }
        ],
        location: 'HQ Design Studio'
      },
      {
        id: '2',
        title: 'User Feedback Sessions',
        date: 'Tomorrow',
        priority: 'Low',
        assigneeAvatar: 'https://picsum.photos/seed/2/100',
        colorTheme: 'dark',
        client: 'Internal',
        description: 'Schedule calls with 5 field technicians to gather feedback on the new mobile app dispatch notification sound.',
        technicians: [
            { name: 'Jane Smith', avatar: 'https://picsum.photos/seed/2/100' }
        ],
        location: 'Remote'
      },
      {
        id: '4',
        title: 'Q2 Audit Reports',
        date: 'May 2, 2024',
        priority: 'High',
        assigneeAvatar: 'https://picsum.photos/seed/4/100',
        colorTheme: 'dark',
        client: 'Govt. Dept of Transport',
        description: 'Compile all soil density reports for the Highway 401 expansion project for the Q2 audit.',
        technicians: [
             { name: 'Emily White', avatar: 'https://picsum.photos/seed/4/100' }
        ],
        location: 'Site Office B'
      },
    ]
  },
  {
    id: 'inprogress',
    title: 'In Progress',
    cards: [
      {
        id: '5',
        title: 'Drag-and-Drop Prototype',
        date: 'Today',
        priority: 'Low',
        assigneeAvatar: 'https://picsum.photos/seed/5/100',
        colorTheme: 'yellow',
        client: 'Internal',
        description: 'Conduct A/B testing on the new scheduling drag-and-drop interface.',
        technicians: [
            { name: 'Mike Ross', avatar: 'https://picsum.photos/seed/5/100' }
        ],
        location: 'Lab 3'
      },
      {
        id: '6',
        title: 'Landing Page Copy',
        date: 'Apr 27, 2024',
        priority: 'High',
        assigneeAvatar: 'https://picsum.photos/seed/6/100',
        colorTheme: 'orange',
        client: 'Marketing Team',
        description: 'Finalize the copy and hero images for the DispatchPro 2.0 launch landing page.',
        technicians: [
            { name: 'Chen Wei', avatar: 'https://picsum.photos/seed/6/100' }
        ],
        location: 'Remote'
      },
    ]
  },
  {
    id: 'done',
    title: 'Done',
    cards: [
      {
        id: '7',
        title: 'Contrast Theme Update',
        date: 'Today',
        priority: 'High',
        assigneeAvatar: 'https://picsum.photos/seed/7/100',
        colorTheme: 'dark',
        client: 'Design Team',
        description: 'Updated the application theme to support high-contrast mode for field visibility.',
        technicians: [
            { name: 'Sarah Connor', avatar: 'https://picsum.photos/seed/7/100' }
        ],
        location: 'Remote'
      },
      {
        id: '8',
        title: 'Frontend Deployment',
        date: 'Apr 25, 2024',
        priority: 'High',
        assigneeAvatar: 'https://picsum.photos/seed/8/100',
        colorTheme: 'dark',
        client: 'Internal',
        description: 'Successful deployment of the new React-based frontend to production.',
        technicians: [
            { name: 'Dev Ops', avatar: 'https://picsum.photos/seed/8/100' }
        ],
        location: 'Server Room'
      },
    ]
  }
];

interface CardProps {
  card: KanbanCard;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, id: string) => void;
  onClick: (card: KanbanCard) => void;
}

const Card: React.FC<CardProps> = ({ card, onDragStart, onClick }) => {
  // Brand aligned color mapping
  const colorStyles = {
    orange: 'bg-gradient-to-br from-brand-orange/20 to-brand-red/10 border-brand-orange/30',
    yellow: 'bg-yellow-500/10 border-yellow-500/20',
    dark: 'glass-card border-white/5'
  };

  const theme = colorStyles[card.colorTheme];
  const isHighPriority = card.priority === 'High';

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, card.id)}
      onClick={() => onClick(card)}
      className={`
        p-4 rounded-[20px] mb-3 relative group transition-all duration-300
        hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(0,0,0,0.4)]
        cursor-pointer active:cursor-grabbing border ${theme}
        hover:border-brand-orange/50
      `}
    >
      {/* Concise View: Title & Priority */}
      <div className="flex justify-between items-start mb-3">
         <h3 className={`text-sm font-bold leading-snug pr-2 ${card.colorTheme === 'orange' ? 'text-white' : 'text-zinc-200'}`}>
            {card.title}
         </h3>
         {isHighPriority && (
            <div className="w-2 h-2 rounded-full bg-brand-red shadow-[0_0_5px_currentColor] shrink-0 mt-1"></div>
         )}
      </div>

      <div className="flex justify-between items-center pointer-events-none">
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
            isHighPriority
            ? 'bg-brand-orange text-white'
            : 'bg-white/10 text-zinc-400'
        }`}>
          {card.priority}
        </span>

        {/* Concise: Avatars only */}
        <div className="flex -space-x-1.5">
           {card.technicians.slice(0, 3).map((tech, i) => (
               <img key={i} src={tech.avatar} alt="Assignee" className={`w-6 h-6 rounded-full object-cover border-2 ${card.colorTheme === 'orange' ? 'border-brand-orange/50' : 'border-black'}`} />
           ))}
        </div>
      </div>
    </div>
  );
};

const CreateProjectModal = ({ isOpen, onClose, onCreate }: { isOpen: boolean; onClose: () => void; onCreate: (data: any) => void }) => {
    const [title, setTitle] = useState('');
    const [client, setClient] = useState('');
    const [description, setDescription] = useState('');
    const [location, setLocation] = useState('');
    const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
    const [selectedTechs, setSelectedTechs] = useState<string[]>([]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const technicians = AVAILABLE_TECHS.filter(t => selectedTechs.includes(t.name));
        onCreate({ title, client, description, location, priority, technicians });
        // Reset
        setTitle('');
        setClient('');
        setDescription('');
        setLocation('');
        setPriority('Medium');
        setSelectedTechs([]);
        onClose();
    };

    const toggleTech = (name: string) => {
        if (selectedTechs.includes(name)) {
            setSelectedTechs(prev => prev.filter(t => t !== name));
        } else {
            setSelectedTechs(prev => [...prev, name]);
        }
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

                <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
                    <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Project Title</label>
                        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors" required placeholder="e.g. Website Redesign" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Client</label>
                        <input type="text" value={client} onChange={(e) => setClient(e.target.value)} className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors" required placeholder="e.g. Acme Corp" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Location</label>
                        <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors" placeholder="e.g. Remote / Site A" />
                    </div>
                     <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Description</label>
                        <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-brand-orange/50 transition-colors min-h-[80px]" required placeholder="Brief project description..." />
                    </div>
                     <div>
                        <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Priority</label>
                        <div className="flex gap-2">
                            {(['High', 'Medium', 'Low'] as const).map(p => (
                                <button type="button" key={p} onClick={() => setPriority(p)} className={`flex-1 py-2 rounded-lg text-sm font-bold border transition-all ${priority === p ? 'bg-white/10 text-white border-brand-orange' : 'border-white/10 text-zinc-500 hover:bg-white/5'}`}>{p}</button>
                            ))}
                        </div>
                    </div>

                    {/* Tech Selection */}
                    <div>
                         <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Assign Technicians</label>
                         <div className="flex flex-wrap gap-2">
                            {AVAILABLE_TECHS.map(tech => {
                                const isSelected = selectedTechs.includes(tech.name);
                                return (
                                    <button
                                        type="button"
                                        key={tech.name}
                                        onClick={() => toggleTech(tech.name)}
                                        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${isSelected ? 'bg-brand-orange/20 border-brand-orange text-white' : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'}`}
                                    >
                                        <img src={tech.avatar} alt="" className="w-4 h-4 rounded-full" />
                                        {tech.name}
                                    </button>
                                );
                            })}
                         </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl font-bold text-zinc-400 hover:text-white hover:bg-white/5 transition-colors">Cancel</button>
                        <button type="submit" className="flex-1 btn-primary py-3 rounded-xl font-bold text-white shadow-lg shadow-orange-900/20">Create Project</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const ProjectModal = ({ project, onClose }: { project: KanbanCard; onClose: () => void }) => {
    if (!project) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity animate-in fade-in duration-300"
                onClick={onClose}
            ></div>
            <div className="relative w-full max-w-2xl bg-[#121212] border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">

                {/* Header */}
                <div className="p-8 pb-4 relative">
                   <button
                        onClick={onClose}
                        className="absolute top-6 right-6 p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                    >
                        <X size={24} />
                    </button>

                    <div className="flex items-center gap-3 mb-4">
                         <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                            project.priority === 'High' ? 'bg-brand-orange text-white shadow-[0_0_10px_rgba(255,97,41,0.4)]' :
                            project.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/20' :
                            'bg-zinc-800 text-zinc-400 border border-white/10'
                         }`}>
                             {project.priority} Priority
                         </span>
                         <span className="text-zinc-500 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                             <Clock size={12} /> {project.date}
                         </span>
                    </div>

                    <h2 className="text-3xl font-bold text-white leading-tight mb-2">{project.title}</h2>
                </div>

                {/* Content */}
                <div className="px-8 pb-8 overflow-y-auto custom-scrollbar space-y-8">

                    {/* Key Details Grid */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/5 border border-white/5 rounded-2xl p-4">
                            <div className="flex items-center gap-2 text-zinc-400 mb-1">
                                <Building size={16} />
                                <span className="text-xs font-bold uppercase tracking-wide">Client</span>
                            </div>
                            <p className="text-white font-medium">{project.client}</p>
                        </div>
                        <div className="bg-white/5 border border-white/5 rounded-2xl p-4">
                            <div className="flex items-center gap-2 text-zinc-400 mb-1">
                                <CheckCircle2 size={16} />
                                <span className="text-xs font-bold uppercase tracking-wide">Status</span>
                            </div>
                            <p className="text-white font-medium">Active Project</p>
                        </div>
                         <div className="col-span-2 bg-white/5 border border-white/5 rounded-2xl p-4">
                            <div className="flex items-center gap-2 text-zinc-400 mb-1">
                                <MapPin size={16} />
                                <span className="text-xs font-bold uppercase tracking-wide">Location</span>
                            </div>
                            <p className="text-white font-medium">{project.location || 'Remote/TBD'}</p>
                        </div>
                    </div>

                    {/* Description */}
                    <div>
                        <div className="flex items-center gap-2 text-zinc-400 mb-3">
                             <AlignLeft size={18} />
                             <h3 className="text-sm font-bold uppercase tracking-wide">Description</h3>
                        </div>
                        <div className="text-zinc-300 leading-relaxed bg-white/[0.02] p-4 rounded-2xl border border-white/5">
                            {project.description}
                        </div>
                    </div>

                    {/* Team */}
                    <div>
                        <div className="flex items-center gap-2 text-zinc-400 mb-4">
                             <Users size={18} />
                             <h3 className="text-sm font-bold uppercase tracking-wide">Assigned Technicians</h3>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {project.technicians.map((tech, i) => (
                                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/10 transition-colors cursor-pointer group">
                                    <img src={tech.avatar} alt={tech.name} className="w-10 h-10 rounded-full border border-white/10 group-hover:border-brand-orange transition-colors" />
                                    <div>
                                        <p className="text-sm font-bold text-white">{tech.name}</p>
                                        <p className="text-xs text-zinc-500">Technician</p>
                                    </div>
                                </div>
                            ))}
                            <button className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-white/20 text-zinc-500 hover:text-white hover:border-brand-orange/50 hover:bg-brand-orange/5 transition-all text-sm font-bold">
                                <Plus size={16} /> Assign Tech
                            </button>
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="p-6 border-t border-white/10 bg-black/20 backdrop-blur-md flex justify-end gap-3">
                     <button onClick={onClose} className="px-5 py-2.5 rounded-xl text-zinc-400 font-medium hover:text-white hover:bg-white/5 transition-colors">
                        Close
                     </button>
                     <button className="px-6 py-2.5 rounded-xl bg-brand-orange text-white font-bold hover:bg-brand-red transition-colors shadow-lg shadow-orange-900/20">
                        Edit Project
                     </button>
                </div>
            </div>
        </div>
    );
};

const Projects = () => {
  const [columns, setColumns] = useState<KanbanColumn[]>(INITIAL_COLUMNS);
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<KanbanCard | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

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
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetColumnId: string) => {
    e.preventDefault();
    const cardId = draggedCardId;
    if (!cardId) return;

    const sourceColumn = columns.find(col => col.cards.some(c => c.id === cardId));
    if (!sourceColumn) return;

    if (sourceColumn.id === targetColumnId) return;

    const cardToMove = sourceColumn.cards.find(c => c.id === cardId);
    if (!cardToMove) return;

    setColumns(prev => prev.map(col => {
      if (col.id === sourceColumn.id) {
        return { ...col, cards: col.cards.filter(c => c.id !== cardId) };
      }
      if (col.id === targetColumnId) {
        return { ...col, cards: [...col.cards, cardToMove] };
      }
      return col;
    }));
    setDraggedCardId(null);
  };

  const handleCreateProject = (data: any) => {
      const newCard: KanbanCard = {
          id: Date.now().toString(),
          title: data.title,
          date: 'Today',
          priority: data.priority,
          assigneeAvatar: data.technicians[0]?.avatar || 'https://picsum.photos/seed/new/100',
          colorTheme: data.priority === 'High' ? 'orange' : 'dark',
          client: data.client,
          description: data.description,
          technicians: data.technicians,
          location: data.location
      };

      setColumns(prev => prev.map(col => {
          if (col.id === 'backlog') {
              return { ...col, cards: [newCard, ...col.cards] };
          }
          return col;
      }));
  };

  return (
    <div className="h-full flex flex-col">
       <div className="flex justify-between items-end mb-6 shrink-0">
          <div>
            <h2 className="text-3xl font-bold text-white tracking-tight">Projects Board</h2>
            <p className="text-zinc-500 mt-1">Manage tasks and project stages.</p>
          </div>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="btn-primary px-5 py-2.5 rounded-full font-bold flex items-center gap-2 shadow-lg shadow-orange-900/20 text-sm hover:scale-105 transition-transform"
          >
             <Plus size={18} /> New Project
          </button>
       </div>

       {/* Kanban Container */}
       <div className="flex-1 min-h-0">
         <div className="grid grid-cols-3 gap-6 h-full">
            {columns.map(col => (
            <div
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className="flex flex-col h-full min-h-0 bg-white/[0.02] rounded-3xl p-4 border border-white/5 transition-colors hover:bg-white/[0.04]"
            >
                {/* Column Header */}
                <div className="flex justify-between items-center mb-4 px-1 shrink-0">
                    <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{col.title}</span>
                        <span className="bg-zinc-800 text-zinc-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-zinc-700 min-w-[24px] text-center">{col.cards.length}</span>
                    </div>
                    <div className="flex gap-1">
                        <button className="text-zinc-500 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"><MoreHorizontal size={16} /></button>
                    </div>
                </div>

                {/* Cards Scroll Area */}
                <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 pb-2">
                    {col.cards.map(card => (
                    <div key={card.id} onDragEnd={handleDragEnd}>
                        <Card card={card} onDragStart={handleDragStart} onClick={setSelectedProject} />
                    </div>
                    ))}
                </div>
            </div>
            ))}
         </div>
       </div>

       {/* Modals */}
       <ProjectModal project={selectedProject!} onClose={() => setSelectedProject(null)} />
       <CreateProjectModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onCreate={handleCreateProject} />
    </div>
  );
};

export default Projects;
