import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Search, Briefcase, /* REPORTS_DISABLED: FileText, */ Users, ArrowRight } from 'lucide-react';
import { useCommandPalette } from '@/contexts/CommandPaletteContext';
import { useProjects, type KanbanCard } from '@/contexts/ProjectsContext';
import { TECHNICIANS } from '@/data/technicians';
import { useDebounce } from '@/hooks';
// REPORTS_DISABLED: import { mockReports } from '@/data/mockReports';
// REPORTS_DISABLED: import type { Report } from '@/types';

interface SearchResult {
  id: string;
  type: 'project' | 'report' | 'technician';
  title: string;
  subtitle: string;
  page: string;
}

function matchesQuery(text: string | undefined, query: string): boolean {
  if (!text) return false;
  return text.toLowerCase().includes(query);
}

function searchProjects(projects: KanbanCard[], query: string): SearchResult[] {
  return projects
    .filter(p =>
      matchesQuery(p.title, query) ||
      matchesQuery(p.client, query) ||
      matchesQuery(p.description, query) ||
      matchesQuery(p.location, query)
    )
    .slice(0, 5)
    .map(p => ({
      id: p.id,
      type: 'project' as const,
      title: p.title,
      subtitle: p.client,
      page: 'projects',
    }));
}

/* REPORTS_DISABLED:
function searchReports(reports: Report[], query: string): SearchResult[] {
  return reports
    .filter(r =>
      matchesQuery(r.projectName, query) ||
      matchesQuery(r.id, query) ||
      matchesQuery(r.technicianName, query) ||
      matchesQuery(r.type, query)
    )
    .slice(0, 5)
    .map(r => ({
      id: r.id,
      type: 'report' as const,
      title: r.projectName,
      subtitle: `${r.type} - ${r.technicianName}`,
      page: 'reports',
    }));
}
*/

function searchTechnicians(query: string): SearchResult[] {
  return TECHNICIANS
    .filter(name => matchesQuery(name, query))
    .slice(0, 5)
    .map(name => ({
      id: name,
      type: 'technician' as const,
      title: name,
      subtitle: 'Technician',
      page: 'technicians',
    }));
}

interface ResultItemProps {
  result: SearchResult;
  isActive: boolean;
  onClick: () => void;
  onMouseEnter: () => void;
}

const ResultItem: React.FC<ResultItemProps> = ({ result, isActive, onClick, onMouseEnter }) => {
  const icons: Record<string, React.ElementType> = {
    project: Briefcase,
    // REPORTS_DISABLED: report: FileText,
    technician: Users,
  };
  const Icon = icons[result.type] || Briefcase; // Fallback to Briefcase if type not found

  return (
    <button
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-all ${
        isActive
          ? 'bg-brand-orange/10 border-l-2 border-brand-orange'
          : 'border-l-2 border-transparent dark:hover:bg-white/5 hover:bg-slate-100'
      }`}
    >
      <div className={`p-2 rounded-lg ${isActive ? 'bg-brand-orange/20' : 'dark:bg-white/5 bg-slate-100'}`}>
        <Icon size={16} className={isActive ? 'text-brand-orange' : 'dark:text-zinc-400 text-slate-500'} />
      </div>
      <div className="flex-1 min-w-0">
        <div className={`text-sm font-medium truncate ${isActive ? 'dark:text-white text-slate-900' : 'dark:text-zinc-200 text-slate-700'}`}>
          {result.title}
        </div>
        <div className="text-xs dark:text-zinc-500 text-slate-500 truncate">{result.subtitle}</div>
      </div>
      {isActive && (
        <div className="flex items-center gap-1 dark:text-zinc-500 text-slate-500">
          <ArrowRight size={14} className="text-brand-orange" />
        </div>
      )}
    </button>
  );
};

interface SectionHeaderProps {
  icon: React.ElementType;
  title: string;
  count: number;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ icon: Icon, title, count }) => (
  <div className="px-4 py-2 text-xs font-bold dark:text-zinc-500 text-slate-500 uppercase tracking-wider dark:bg-white/[0.02] bg-slate-50 border-b dark:border-white/5 border-slate-200 flex items-center justify-between">
    <span className="flex items-center gap-2">
      <Icon size={14} />
      {title}
    </span>
    <span className="dark:text-zinc-600 text-slate-400">{count}</span>
  </div>
);

export const CommandPalette: React.FC = () => {
  const { isOpen, closePalette, navigate } = useCommandPalette();
  const { columns } = useProjects();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const debouncedQuery = useDebounce(query, 150);

  // Get all projects from all columns
  const allProjects = useMemo(() => {
    return columns.flatMap(col => col.cards);
  }, [columns]);

  // Search results
  const results = useMemo(() => {
    const q = debouncedQuery.toLowerCase().trim();
    if (!q) return { projects: [], /* REPORTS_DISABLED: reports: [], */ technicians: [] };

    return {
      projects: searchProjects(allProjects, q),
      // REPORTS_DISABLED: reports: searchReports(mockReports, q),
      technicians: searchTechnicians(q),
    };
  }, [debouncedQuery, allProjects]);

  // Flatten results for keyboard navigation
  const flatResults = useMemo(() => {
    return [...results.projects, /* REPORTS_DISABLED: ...results.reports, */ ...results.technicians];
  }, [results]);

  const hasResults = flatResults.length > 0;
  const hasQuery = debouncedQuery.trim().length > 0;

  // Reset active index when results change
  useEffect(() => {
    setActiveIndex(0);
  }, [flatResults]);

  // Focus input when palette opens
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isOpen]);

  // Scroll active item into view
  useEffect(() => {
    if (resultsRef.current && flatResults.length > 0) {
      const activeElement = resultsRef.current.querySelector(`[data-index="${activeIndex}"]`);
      activeElement?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, flatResults.length]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (flatResults.length > 0) {
          setActiveIndex(prev => (prev + 1) % flatResults.length);
        }
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (flatResults.length > 0) {
          setActiveIndex(prev => (prev - 1 + flatResults.length) % flatResults.length);
        }
        break;
      case 'Enter':
        e.preventDefault();
        if (flatResults[activeIndex]) {
          handleSelect(flatResults[activeIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        closePalette();
        break;
    }
  };

  const handleSelect = (result: SearchResult) => {
    navigate(result.page);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      closePalette();
    }
  };

  // Calculate the flat index for each result item
  let currentFlatIndex = 0;

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] p-4 dark:bg-black/60 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={handleBackdropClick}
    >
      <div
        className="dark:bg-zinc-900 bg-white border dark:border-white/10 border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="p-4 border-b dark:border-white/10 border-slate-200">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-orange" size={20} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects, technicians..."
              className="w-full dark:bg-white/5 bg-slate-50 border dark:border-white/10 border-slate-200 dark:text-white text-slate-900 rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:border-brand-orange/50 dark:placeholder:text-zinc-500 placeholder:text-slate-400 text-base"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </div>
        </div>

        {/* Results */}
        <div ref={resultsRef} className="max-h-[400px] overflow-y-auto custom-scrollbar">
          {!hasQuery && (
            <div className="py-12 text-center dark:text-zinc-500 text-slate-500">
              <Search size={32} className="mx-auto mb-3 dark:text-zinc-600 text-slate-400" />
              <p className="text-sm">Start typing to search...</p>
            </div>
          )}

          {hasQuery && !hasResults && (
            <div className="py-12 text-center dark:text-zinc-500 text-slate-500">
              <Search size={32} className="mx-auto mb-3 dark:text-zinc-600 text-slate-400" />
              <p className="text-sm">No results found for "{debouncedQuery}"</p>
            </div>
          )}

          {hasQuery && hasResults && (
            <>
              {/* Projects Section */}
              {results.projects.length > 0 && (
                <div>
                  <SectionHeader icon={Briefcase} title="Projects" count={results.projects.length} />
                  {results.projects.map((result) => {
                    const index = currentFlatIndex++;
                    return (
                      <div key={result.id} data-index={index}>
                        <ResultItem
                          result={result}
                          isActive={activeIndex === index}
                          onClick={() => handleSelect(result)}
                          onMouseEnter={() => setActiveIndex(index)}
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* REPORTS_DISABLED:
              {results.reports.length > 0 && (
                <div>
                  <SectionHeader icon={FileText} title="Reports" count={results.reports.length} />
                  {results.reports.map((result) => {
                    const index = currentFlatIndex++;
                    return (
                      <div key={result.id} data-index={index}>
                        <ResultItem
                          result={result}
                          isActive={activeIndex === index}
                          onClick={() => handleSelect(result)}
                          onMouseEnter={() => setActiveIndex(index)}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
              */}

              {/* Technicians Section */}
              {results.technicians.length > 0 && (
                <div>
                  <SectionHeader icon={Users} title="Technicians" count={results.technicians.length} />
                  {results.technicians.map((result) => {
                    const index = currentFlatIndex++;
                    return (
                      <div key={result.id} data-index={index}>
                        <ResultItem
                          result={result}
                          isActive={activeIndex === index}
                          onClick={() => handleSelect(result)}
                          onMouseEnter={() => setActiveIndex(index)}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer with keyboard hints */}
        <div className="px-4 py-3 border-t dark:border-white/10 border-slate-200 dark:bg-white/[0.02] bg-slate-50 flex items-center justify-between text-xs dark:text-zinc-500 text-slate-500">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded dark:bg-white/10 bg-slate-200 font-mono text-[10px]">↑</kbd>
              <kbd className="px-1.5 py-0.5 rounded dark:bg-white/10 bg-slate-200 font-mono text-[10px]">↓</kbd>
              <span className="ml-1">Navigate</span>
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded dark:bg-white/10 bg-slate-200 font-mono text-[10px]">Enter</kbd>
              <span className="ml-1">Select</span>
            </span>
          </div>
          <span className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded dark:bg-white/10 bg-slate-200 font-mono text-[10px]">Esc</kbd>
            <span className="ml-1">Close</span>
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default CommandPalette;
