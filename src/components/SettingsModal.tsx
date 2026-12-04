import { useRef, useState } from 'react';
import { Download, Upload, Trash2, Copy, X } from 'lucide-react';
import { ConcreteMixId, Project } from '../types/obra';
import { CONCRETE_MIXES } from '../data/catalog';

interface SettingsModalProps {
  open: boolean;
  project: Project;
  canDeleteProject: boolean;
  onClose: () => void;
  onUpdateProjectName: (name: string) => void;
  onUpdateSettings: (wastePercent: number, concreteMix: ConcreteMixId) => void;
  onDuplicateProject: () => void;
  onDeleteProject: () => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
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
  onExportJson,
  onImportJson,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportJson(String(reader.result));
        setImportError(null);
        onClose();
      } catch {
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

          <div className="flex gap-2 border-t border-[var(--border)] pt-3">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white text-xs font-semibold hover:bg-[var(--surface-soft)]"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white text-xs font-semibold hover:bg-[var(--surface-soft)]"
            >
              <Upload className="h-3.5 w-3.5" />
              Importar JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {importError && <p className="text-xs font-medium text-red-600">{importError}</p>}
        </div>
      </div>
    </div>
  );
}
