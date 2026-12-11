import { BookOpen, SlidersHorizontal } from 'lucide-react';
import { Project } from '../types/obra';

export type ActiveTab = 'walls' | 'structures' | 'shopping' | 'budget' | 'labor';

interface NavbarProps {
  projects: Project[];
  activeProject: Project;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onSelectProject: (id: string) => void;
  onCreateProject: () => void;
  onOpenGuide: () => void;
  onOpenSettings: () => void;
}

export function Navbar({
  projects,
  activeProject,
  activeTab,
  onSelectTab,
  onSelectProject,
  onCreateProject,
  onOpenGuide,
  onOpenSettings,
}: NavbarProps) {
  const tabs: { id: ActiveTab; label: string; dotClass: string }[] = [
    { id: 'walls', label: 'Paredes', dotClass: 'bg-[#d95d39]' },
    { id: 'structures', label: 'Estructuras', dotClass: 'bg-[#2563eb]' },
    { id: 'shopping', label: 'Lista de Compras', dotClass: 'bg-[#15803d]' },
    { id: 'budget', label: 'Presupuesto', dotClass: 'bg-[#b45309]' },
    { id: 'labor', label: 'Mano de Obra', dotClass: 'bg-[#7c3aed]' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-white">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-5 py-2.5">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center gap-2.5 font-bold tracking-tight">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#d95d39] to-[#ea7b4f] text-sm font-bold text-white shadow-sm">
              OC
            </div>
            <span className="text-[16px]">ObraCalc</span>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-1">
            <select
              aria-label="Seleccionar obra"
              value={activeProject.id}
              onChange={(e) => {
                if (e.target.value === '__new__') {
                  onCreateProject();
                } else {
                  onSelectProject(e.target.value);
                }
              }}
              className="cursor-pointer bg-transparent text-[13px] font-semibold text-[var(--text)] outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              <option value="__new__">+ Nueva obra...</option>
            </select>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto rounded-[10px] bg-[var(--surface-soft)] p-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[7px] px-3.5 py-1.5 text-[13px] font-semibold transition-all ${
                  isActive
                    ? 'bg-white text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${tab.dotClass}`} />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white px-2.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-soft)]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            Guía baldes
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white px-2.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-soft)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            Ajustes ({activeProject.settings.wastePercent}%)
          </button>
        </div>
      </div>
    </header>
  );
}
