import { useRef, useState } from 'react';
import { Download, Upload, Trash2, Copy, X } from 'lucide-react';
import { AppState, ConcreteMixId, Project } from '../types/obra';
import { CONCRETE_MIXES } from '../data/catalog';
import { parseBackupJson } from '../utils/storage';

interface SettingsModalProps {
  open: boolean;
  project: Project;
  canDeleteProject: boolean;
  onClose: () => void;
  onUpdateProjectName: (name: string) => void;
  onUpdateSettings: (wastePercent: number, concreteMix: ConcreteMixId) => void;
  onDuplicateProject: () => void;
  onDeleteProject: () => void;
  onExportAllJson: () => void;
  onExportProjectJson: () => void;
  onImportFullBackup: (state: AppState, mode: 'replace' | 'merge') => void;
  onImportSingleProject: (project: Project) => void;
}

export function SettingsModal({
  open,
  project,
  canDeleteProject,
  onClose,
  onUpdateProjectName,
  onUpdateSettings,
  onDuplicateProject,
  onDeleteProject,
  onExportAllJson,
  onExportProjectJson,
  onImportFullBackup,
  onImportSingleProject,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingFullBackup, setPendingFullBackup] = useState<AppState | null>(null);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseBackupJson(String(reader.result));
        setImportError(null);
        if (parsed.kind === 'full') {
          setPendingFullBackup(parsed.state);
        } else {
          setPendingFullBackup(null);
          onImportSingleProject(parsed.project);
          onClose();
        }
      } catch {
        setPendingFullBackup(null);
        setImportError('El archivo JSON no tiene un formato válido de ObraCalc.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[17px] font-bold">Ajustes de la Obra</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
              Nombre del proyecto
            </label>
            <input
              type="text"
              value={project.name}
              onChange={(e) => onUpdateProjectName(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-input)] px-3 text-sm outline-none focus:border-[var(--primary)]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
              Porcentaje de desperdicio
            </label>
            <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[var(--border-input)]">
              <input
                type="number"
                min={0}
                max={50}
                step={1}
                value={project.settings.wastePercent}
                onChange={(e) =>
                  onUpdateSettings(Math.max(0, Number(e.target.value) || 0), project.settings.concreteMix)
                }
                className="num h-full w-full px-3 text-sm font-medium outline-none"
              />
              <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-3 text-xs font-semibold text-[var(--text-muted)]">
                %
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
              Dosificación de hormigón
            </label>
            <select
              value={project.settings.concreteMix}
              onChange={(e) =>
                onUpdateSettings(project.settings.wastePercent, e.target.value as ConcreteMixId)
              }
              className="h-9 w-full rounded-lg border border-[var(--border-input)] bg-white px-2.5 text-sm outline-none focus:border-[var(--primary)]"
            >
              {(Object.keys(CONCRETE_MIXES) as ConcreteMixId[]).map((id) => (
                <option key={id} value={id}>
                  {CONCRETE_MIXES[id].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 border-t border-[var(--border)] pt-3">
            <button
              type="button"
              onClick={onDuplicateProject}
              className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white text-xs font-semibold hover:bg-[var(--surface-soft)]"
            >
              <Copy className="h-3.5 w-3.5" />
              Duplicar obra
            </button>
            {canDeleteProject && (
              <button
                type="button"
                onClick={() => {
                  onDeleteProject();
                  onClose();
                }}
                className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar obra
              </button>
            )}
          </div>

          <div className="border-t border-[var(--border)] pt-3">
            <div className="mb-2 text-xs font-semibold text-[var(--text-muted)]">
              Respaldo completo (JSON)
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onExportAllJson}
                  className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--primary)] px-2.5 text-xs font-semibold text-white hover:bg-[var(--primary-hover)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar todo
                </button>
                <button
                  type="button"
                  onClick={onExportProjectJson}
                  className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white px-2.5 text-xs font-semibold hover:bg-[var(--surface-soft)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Solo esta obra
                </button>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white text-xs font-semibold hover:bg-[var(--surface-soft)]"
              >
                <Upload className="h-3.5 w-3.5" />
                Importar respaldo JSON
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {pendingFullBackup && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="mb-2 font-semibold">
                El respaldo contiene {pendingFullBackup.projects.length}{' '}
                {pendingFullBackup.projects.length === 1 ? 'obra' : 'obras'}. ¿Cómo querés importarlo?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onImportFullBackup(pendingFullBackup, 'replace');
                    setPendingFullBackup(null);
                    onClose();
                  }}
                  className="h-7 flex-1 cursor-pointer rounded-md bg-[var(--primary)] px-2 font-semibold text-white hover:bg-[var(--primary-hover)]"
                >
                  Reemplazar todo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onImportFullBackup(pendingFullBackup, 'merge');
                    setPendingFullBackup(null);
                    onClose();
                  }}
                  className="h-7 flex-1 cursor-pointer rounded-md border border-amber-300 bg-white px-2 font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Sumar a mis obras
                </button>
              </div>
            </div>
          )}

          {importError && <p className="text-xs font-medium text-red-600">{importError}</p>}
        </div>
      </div>
    </div>
  );
}
