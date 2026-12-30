import { useEffect, useMemo, useState } from 'react';
import { AppState, ConcreteMixId, ManualMaterialItem, Project, PurchaseTicketItem } from './types/obra';
import { calculateProjectSummary } from './utils/calculations';
import {
  createDefaultProject,
  loadAppState,
  saveAppState,
  serializeFullBackup,
  serializeProjectBackup,
} from './utils/storage';
import { ActiveTab, Navbar } from './components/Navbar';
import { WallsTab } from './components/WallsTab';
import { StructuresTab } from './components/StructuresTab';
import { ShoppingTab } from './components/ShoppingTab';
import { BudgetTab } from './components/BudgetTab';
import { LaborTab } from './components/LaborTab';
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

  const downloadJsonFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAllJson = () => {
    const today = new Date().toISOString().slice(0, 10);
    downloadJsonFile(`obracalc-respaldo-${today}.json`, serializeFullBackup(state));
  };

  const handleExportProjectJson = () => {
    const slug = activeProject.name.toLowerCase().replace(/\s+/g, '-') || 'obra';
    downloadJsonFile(`${slug}.json`, serializeProjectBackup(activeProject));
  };

  const handleImportFullBackup = (importedState: AppState, mode: 'replace' | 'merge') => {
    if (mode === 'replace') {
      setState(importedState);
      return;
    }
    const existingIds = new Set(state.projects.map((p) => p.id));
    const mergedProjects = importedState.projects.map((p) =>
      existingIds.has(p.id)
        ? { ...p, id: crypto.randomUUID(), name: `${p.name} (Importada)` }
        : p
    );
    setState((prev) => ({
      activeProjectId: mergedProjects[0]?.id ?? prev.activeProjectId,
      projects: [...prev.projects, ...mergedProjects],
    }));
  };

  const handleImportSingleProject = (imported: Project) => {
    const withFreshId: Project = {
      ...imported,
      id: crypto.randomUUID(),
      name: `${imported.name} (Importada)`,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      activeProjectId: withFreshId.id,
      projects: [...prev.projects, withFreshId],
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
            onSaveManualMaterial={(item: Omit<ManualMaterialItem, 'id'>, existingId?: string) =>
              updateActiveProject((p) => {
                const current = p.manualMaterials ?? [];
                if (existingId) {
                  return {
                    ...p,
                    manualMaterials: current.map((m) =>
                      m.id === existingId ? { ...item, id: existingId } : m
                    ),
                  };
                }
                return {
                  ...p,
                  manualMaterials: [...current, { ...item, id: crypto.randomUUID() }],
                };
              })
            }
            onDeleteManualMaterial={(manualId) =>
              updateActiveProject((p) => ({
                ...p,
                manualMaterials: (p.manualMaterials ?? []).filter((m) => m.id !== manualId),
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

        {activeTab === 'labor' && (
          <LaborTab
            project={activeProject}
            summary={summary}
            onUpdateLaborPrice={(key, price) =>
              updateActiveProject((p) => ({
                ...p,
                laborPrices: { ...(p.laborPrices ?? {}), [key]: price },
              }))
            }
            onUpdateLaborOverride={(key, area) =>
              updateActiveProject((p) => {
                const next = { ...(p.laborAreaOverrides ?? {}) };
                if (area === null) delete next[key];
                else next[key] = area;
                return { ...p, laborAreaOverrides: next };
              })
            }
            onChangeManualLabor={(manualLaborItems) =>
              updateActiveProject((p) => ({ ...p, manualLaborItems }))
            }
            onAddLaborPayment={(date, amount, note) =>
              updateActiveProject((p) => ({
                ...p,
                laborPayments: [
                  { id: crypto.randomUUID(), date, amount, note },
                  ...(p.laborPayments ?? []),
                ],
              }))
            }
            onDeleteLaborPayment={(paymentId) =>
              updateActiveProject((p) => ({
                ...p,
                laborPayments: (p.laborPayments ?? []).filter((pay) => pay.id !== paymentId),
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
        onExportAllJson={handleExportAllJson}
        onExportProjectJson={handleExportProjectJson}
        onImportFullBackup={handleImportFullBackup}
        onImportSingleProject={handleImportSingleProject}
      />

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}

export default App;
