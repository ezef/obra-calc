import { useEffect, useMemo, useState } from 'react';
import { AppState, ConcreteMixId, Project, PurchaseTicketItem } from './types/obra';
import { calculateProjectSummary } from './utils/calculations';
import { createDefaultProject, loadAppState, saveAppState } from './utils/storage';
import { ActiveTab, Navbar } from './components/Navbar';
import { WallsTab } from './components/WallsTab';
import { StructuresTab } from './components/StructuresTab';
import { ShoppingTab } from './components/ShoppingTab';
import { BudgetTab } from './components/BudgetTab';
import { SettingsModal } from './components/SettingsModal';
import { GuideModal } from './components/GuideModal';

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('walls');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const activeProject =
    state.projects.find((p) => p.id === state.activeProjectId) ?? state.projects[0];

  const summary = useMemo(() => calculateProjectSummary(activeProject), [activeProject]);

  const updateActiveProject = (updater: (p: Project) => Project) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === activeProject.id ? { ...updater(p), updatedAt: new Date().toISOString() } : p
      ),
    }));
  };

  const handleCreateProject = () => {
    const newProj = createDefaultProject(`Obra #${state.projects.length + 1}`);
    setState((prev) => ({
      activeProjectId: newProj.id,
      projects: [...prev.projects, newProj],
    }));
  };

  const handleDuplicateProject = () => {
    const copy: Project = {
      ...structuredClone(activeProject),
      id: crypto.randomUUID(),
      name: `${activeProject.name} (Copia)`,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      activeProjectId: copy.id,
      projects: [...prev.projects, copy],
    }));
  };

  const handleDeleteProject = () => {
    if (state.projects.length <= 1) return;
    const remaining = state.projects.filter((p) => p.id !== activeProject.id);
    setState({
      activeProjectId: remaining[0].id,
      projects: remaining,
    });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(activeProject, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (jsonText: string) => {
    const parsed = JSON.parse(jsonText) as Project;
    if (!parsed || !parsed.name || !Array.isArray(parsed.walls)) {
      throw new Error('Formato inválido');
    }
    const imported: Project = {
      ...parsed,
      id: crypto.randomUUID(),
      name: `${parsed.name} (Importada)`,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      activeProjectId: imported.id,
      projects: [...prev.projects, imported],
    }));
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar
        projects={state.projects}
        activeProject={activeProject}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onSelectProject={(id) => setState((prev) => ({ ...prev, activeProjectId: id }))}
        onCreateProject={handleCreateProject}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto max-w-[1180px] px-5 pb-14 pt-6">
        {activeTab === 'walls' && (
          <WallsTab
            project={activeProject}
            summary={summary}
            onChangeWalls={(walls) => updateActiveProject((p) => ({ ...p, walls }))}
            onGoToShopping={() => setActiveTab('shopping')}
          />
        )}

        {activeTab === 'structures' && (
          <StructuresTab
            project={activeProject}
            summary={summary}
            onChangeColumns={(columns) => updateActiveProject((p) => ({ ...p, columns }))}
            onChangeBeams={(beams) => updateActiveProject((p) => ({ ...p, beams }))}
            onChangeSlabs={(slabs) => updateActiveProject((p) => ({ ...p, slabs }))}
            onGoToShopping={() => setActiveTab('shopping')}
          />
        )}

        {activeTab === 'shopping' && (
          <ShoppingTab
            project={activeProject}
            summary={summary}
            onAddPurchase={(date, note, items: PurchaseTicketItem[]) =>
              updateActiveProject((p) => ({
                ...p,
                purchases: [
                  { id: crypto.randomUUID(), date, note, items },
                  ...p.purchases,
                ],
              }))
            }
            onDeletePurchase={(ticketId) =>
              updateActiveProject((p) => ({
                ...p,
                purchases: p.purchases.filter((t) => t.id !== ticketId),
              }))
            }
          />
        )}

        {activeTab === 'budget' && (
          <BudgetTab
            project={activeProject}
            summary={summary}
            onUpdatePrice={(key, price) =>
              updateActiveProject((p) => ({
                ...p,
                prices: { ...p.prices, [key]: price },
              }))
            }
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        project={activeProject}
        canDeleteProject={state.projects.length > 1}
        onClose={() => setSettingsOpen(false)}
        onUpdateProjectName={(name) => updateActiveProject((p) => ({ ...p, name }))}
        onUpdateSettings={(wastePercent: number, concreteMix: ConcreteMixId) =>
          updateActiveProject((p) => ({
            ...p,
            settings: { wastePercent, concreteMix },
          }))
        }
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteProject}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
      />

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}

export default App;
