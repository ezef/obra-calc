import { useState } from 'react';
import { Plus, Trash2, AlertTriangle, ChevronDown } from 'lucide-react';
import { BIG_BAG_M3, BRICK_CATALOG, CEMENT_BAG_KG, LIME_BAG_KG } from '../data/catalog';
import { PlasterSideMode, Project, WallItem } from '../types/obra';
import { calculateWall, ProjectSummary } from '../utils/calculations';
import { formatNumber } from '../utils/formatters';

interface WallsTabProps {
  project: Project;
  summary: ProjectSummary;
  onChangeWalls: (walls: WallItem[]) => void;
  onGoToShopping: () => void;
}

export function WallsTab({ project, summary, onChangeWalls, onGoToShopping }: WallsTabProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(project.walls[0] ? [project.walls[0].id] : [])
  );
  const [addingOpeningFor, setAddingOpeningFor] = useState<string | null>(null);
  const [newOpAlias, setNewOpAlias] = useState('');
  const [newOpWidth, setNewOpWidth] = useState('150');
  const [newOpHeight, setNewOpHeight] = useState('120');

  const toggleWallExpanded = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addWall = () => {
    const newWall: WallItem = {
      id: crypto.randomUUID(),
      alias: `Pared #${project.walls.length + 1}`,
      widthCm: 350,
      heightCm: 280,
      openings: [],
      brickId: 'hueco_12',
      jointCm: 2,
      plaster: {
        mode: 'both',
        interior: { grueso: true, fino: false },
        exterior: { capaAisladora: true, grueso: true, fino: false },
      },
    };
    onChangeWalls([...project.walls, newWall]);
    setExpandedIds((prev) => new Set(prev).add(newWall.id));
  };

  const updateWall = (id: string, patch: Partial<WallItem>) => {
    onChangeWalls(project.walls.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  };

  const deleteWall = (id: string) => {
    const next = project.walls.filter((w) => w.id !== id);
    onChangeWalls(next);
    setExpandedIds((prev) => {
      const updated = new Set(prev);
      updated.delete(id);
      return updated;
    });
  };

  const handleAddOpening = (wall: WallItem) => {
    const w = Math.max(1, Number(newOpWidth) || 0);
    const h = Math.max(1, Number(newOpHeight) || 0);
    if (w <= 0 || h <= 0) return;

    updateWall(wall.id, {
      openings: [
        ...wall.openings,
        {
          id: crypto.randomUUID(),
          alias: newOpAlias.trim() || `Abertura ${wall.openings.length + 1}`,
          widthCm: w,
          heightCm: h,
        },
      ],
    });
    setNewOpAlias('');
    setNewOpWidth('150');
    setNewOpHeight('120');
    setAddingOpeningFor(null);
  };

  const removeOpening = (wall: WallItem, openingId: string) => {
    updateWall(wall.id, {
      openings: wall.openings.filter((o) => o.id !== openingId),
    });
  };

  const { walls: wSum } = summary;
  const cementBags = Math.ceil(wSum.cementKg / CEMENT_BAG_KG);
  const hydraulicLimeBags = Math.ceil(wSum.hydraulicLimeKg / LIME_BAG_KG);
  const aerialLimeBags = Math.ceil(wSum.aerialLimeKg / LIME_BAG_KG);
  const coarseSandBags = Math.ceil(wSum.coarseSandM3 / BIG_BAG_M3);
  const fineSandBags = Math.ceil(wSum.fineSandM3 / BIG_BAG_M3);

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_330px]">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight">Paredes y Revoques</h1>
          <button
            type="button"
            onClick={addWall}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3.5 text-[13px] font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            Agregar pared
          </button>
        </div>

        {project.walls.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-input)] bg-white p-8 text-center">
            <p className="mb-3 text-sm text-[var(--text-muted)]">
              Todavía no cargaste ninguna pared en esta obra.
            </p>
            <button
              type="button"
              onClick={addWall}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--primary-hover)]"
            >
              <Plus className="h-4 w-4" />
              Agregar primera pared
            </button>
          </div>
        ) : (
          project.walls.map((wall, idx) => {
            const calc = calculateWall(wall, project.settings.wastePercent);
            const isExpanded = expandedIds.has(wall.id);
            const selectedBrick = BRICK_CATALOG.find((b) => b.id === wall.brickId);

            return (
              <article
                key={wall.id}
                className={`mb-3.5 overflow-hidden rounded-xl border bg-white transition-shadow ${
                  isExpanded
                    ? 'border-[#ebc2b5] shadow-md'
                    : 'border-[var(--border)] shadow-sm'
                }`}
              >
                <div
                  onClick={() => toggleWallExpanded(wall.id)}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4.5 py-3.5"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <strong className="text-[14px]">
                      {wall.alias.trim() || `Pared #${idx + 1}`}
                    </strong>
                    {!isExpanded && (
                      <span className="num text-[13px] text-[var(--text-muted)]">
                        {wall.widthCm} × {wall.heightCm} cm · {calc.brickName} · {calc.bricksCount} u.
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="num rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--primary)]">
                      {formatNumber(calc.netAreaM2)} m² netos
                    </span>
                    <button
                      type="button"
                      aria-label={isExpanded ? 'Contraer pared' : 'Expandir pared'}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWallExpanded(wall.id);
                      }}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--text)]"
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[var(--border)] px-4.5 pb-5">
                    {/* Paso 1: Medidas */}
                    <div className="mt-4">
                      <div className="mb-2.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          1. Medidas de la pared
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                            Nombre o alias (opcional)
                          </label>
                          <input
                            type="text"
                            value={wall.alias}
                            onChange={(e) => updateWall(wall.id, { alias: e.target.value })}
                            placeholder="Ej: Pared Living Norte"
                            className="h-9 w-full rounded-lg border border-[var(--border-input)] px-3 text-sm outline-none focus:border-[var(--primary)]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                            Ancho
                          </label>
                          <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[var(--border-input)]">
                            <input
                              type="number"
                              min={0}
                              value={wall.widthCm || ''}
                              onChange={(e) =>
                                updateWall(wall.id, { widthCm: Math.max(0, Number(e.target.value) || 0) })
                              }
                              className="num h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
                            />
                            <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2.5 text-xs font-semibold text-[var(--text-muted)]">
                              cm
                            </span>
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                            Alto
                          </label>
                          <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[var(--border-input)]">
                            <input
                              type="number"
                              min={0}
                              value={wall.heightCm || ''}
                              onChange={(e) =>
                                updateWall(wall.id, { heightCm: Math.max(0, Number(e.target.value) || 0) })
                              }
                              className="num h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
                            />
                            <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2.5 text-xs font-semibold text-[var(--text-muted)]">
                              cm
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Paso 2: Aberturas */}
                    <div className="mt-5">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="num text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          2. Aberturas a restar ({calc.openingsAreaM2 > 0 ? `−${formatNumber(calc.openingsAreaM2)} m²` : '0 m²'})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setAddingOpeningFor(addingOpeningFor === wall.id ? null : wall.id)
                          }
                          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-input)] bg-white px-2.5 text-xs font-semibold hover:bg-[var(--surface-soft)]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Abertura
                        </button>
                      </div>

                      {calc.hasOpeningOverflow && (
                        <div className="mb-2 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          Las aberturas superan el área bruta de la pared; el área neta quedó en 0 m².
                        </div>
                      )}

                      {addingOpeningFor === wall.id && (
                        <div className="mb-2.5 grid grid-cols-1 gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
                          <input
                            type="text"
                            placeholder="Nombre (ej. Ventana)"
                            value={newOpAlias}
                            onChange={(e) => setNewOpAlias(e.target.value)}
                            className="h-8 rounded-md border border-[var(--border-input)] bg-white px-2.5 text-xs outline-none"
                          />
                          <div className="flex h-8 items-center overflow-hidden rounded-md border border-[var(--border-input)] bg-white">
                            <input
                              type="number"
                              min={1}
                              value={newOpWidth}
                              onChange={(e) => setNewOpWidth(e.target.value)}
                              className="num h-full min-w-0 flex-1 px-2 text-xs outline-none"
                            />
                            <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2 text-[11px] font-semibold text-[var(--text-muted)]">
                              cm ancho
                            </span>
                          </div>
                          <div className="flex h-8 items-center overflow-hidden rounded-md border border-[var(--border-input)] bg-white">
                            <input
                              type="number"
                              min={1}
                              value={newOpHeight}
                              onChange={(e) => setNewOpHeight(e.target.value)}
                              className="num h-full min-w-0 flex-1 px-2 text-xs outline-none"
                            />
                            <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2 text-[11px] font-semibold text-[var(--text-muted)]">
                              cm alto
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddOpening(wall)}
                            className="h-8 cursor-pointer rounded-md bg-[var(--primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--primary-hover)]"
                          >
                            Sumar
                          </button>
                        </div>
                      )}

                      {wall.openings.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-[var(--border)] px-3 py-2.5 text-xs text-[var(--text-muted)]">
                          Sin aberturas cargadas.
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
                          <table className="w-full border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-left text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                <th className="px-3 py-2">Abertura</th>
                                <th className="w-28 px-3 py-2">Ancho</th>
                                <th className="w-28 px-3 py-2">Alto</th>
                                <th className="px-3 py-2 text-right">Área</th>
                                <th className="w-10 px-2 py-2" />
                              </tr>
                            </thead>
                            <tbody className="num">
                              {wall.openings.map((op) => {
                                const opAreaM2 = Math.max(0, (op.widthCm * op.heightCm) / 10000);
                                return (
                                  <tr
                                    key={op.id}
                                    className="border-b border-[var(--border)] last:border-b-0"
                                  >
                                    <td className="px-3 py-2">
                                      <input
                                        type="text"
                                        value={op.alias}
                                        onChange={(e) =>
                                          updateWall(wall.id, {
                                            openings: wall.openings.map((item) =>
                                              item.id === op.id ? { ...item, alias: e.target.value } : item
                                            ),
                                          })
                                        }
                                        className="h-7 w-full rounded border border-transparent px-1.5 text-[13px] font-medium outline-none hover:border-[var(--border-input)] focus:border-[var(--primary)] focus:bg-white"
                                      />
                                    </td>
                                    <td className="px-3 py-2">
                                      <div className="flex h-7 items-center overflow-hidden rounded border border-[var(--border-input)] bg-white">
                                        <input
                                          type="number"
                                          min={0}
                                          value={op.widthCm || ''}
                                          onChange={(e) =>
                                            updateWall(wall.id, {
                                              openings: wall.openings.map((item) =>
                                                item.id === op.id
                                                  ? { ...item, widthCm: Math.max(0, Number(e.target.value) || 0) }
                                                  : item
                                              ),
                                            })
                                          }
                                          className="h-full min-w-0 flex-1 px-2 text-xs font-medium outline-none"
                                        />
                                        <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-1.5 text-[10px] font-semibold text-[var(--text-muted)]">
                                          cm
                                        </span>
                                      </div>
                                    </td>
                                    <td className="px-3 py-2">
                                      <div className="flex h-7 items-center overflow-hidden rounded border border-[var(--border-input)] bg-white">
                                        <input
                                          type="number"
                                          min={0}
                                          value={op.heightCm || ''}
                                          onChange={(e) =>
                                            updateWall(wall.id, {
                                              openings: wall.openings.map((item) =>
                                                item.id === op.id
                                                  ? { ...item, heightCm: Math.max(0, Number(e.target.value) || 0) }
                                                  : item
                                              ),
                                            })
                                          }
                                          className="h-full min-w-0 flex-1 px-2 text-xs font-medium outline-none"
                                        />
                                        <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-1.5 text-[10px] font-semibold text-[var(--text-muted)]">
                                          cm
                                        </span>
                                      </div>
                                    </td>
                                    <td className="px-3 py-2 text-right font-semibold text-[var(--text-muted)]">
                                      −{formatNumber(opAreaM2)} m²
                                    </td>
                                    <td className="px-2 py-2 text-center">
                                      <button
                                        type="button"
                                        onClick={() => removeOpening(wall, op.id)}
                                        title="Quitar abertura"
                                        className="inline-flex cursor-pointer items-center justify-center rounded p-1 text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Paso 3: Ladrillo y Junta */}
                    <div className="mt-5">
                      <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        3. Ladrillo y mortero de unión
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                            Tipo de ladrillo
                          </label>
                          <select
                            value={wall.brickId}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              const brickObj = BRICK_CATALOG.find((b) => b.id === nextId);
                              updateWall(wall.id, {
                                brickId: nextId,
                                jointCm: brickObj ? brickObj.defaultJointCm : wall.jointCm,
                                customBrick:
                                  nextId === 'custom' && !wall.customBrick
                                    ? { thicknessCm: 12, heightCm: 18, lengthCm: 33 }
                                    : wall.customBrick,
                              });
                            }}
                            className="h-9 w-full rounded-lg border border-[var(--border-input)] bg-white px-2.5 text-sm outline-none focus:border-[var(--primary)]"
                          >
                            {BRICK_CATALOG.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.id === 'custom'
                                  ? b.name
                                  : `${b.name} (${b.thicknessCm} × ${b.heightCm} × ${b.lengthCm} cm)`}
                              </option>
                            ))}
                          </select>
                          {selectedBrick?.note && (
                            <p className="mt-1 text-[11px] text-[var(--text-muted)]">{selectedBrick.note}</p>
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                            Espesor junta
                          </label>
                          <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[var(--border-input)]">
                            <input
                              type="number"
                              min={0}
                              step="0.1"
                              value={wall.jointCm}
                              onChange={(e) =>
                                updateWall(wall.id, { jointCm: Math.max(0, Number(e.target.value) || 0) })
                              }
                              className="num h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
                            />
                            <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2.5 text-xs font-semibold text-[var(--text-muted)]">
                              cm
                            </span>
                          </div>
                        </div>
                      </div>

                      {wall.brickId === 'custom' && wall.customBrick && (
                        <div className="mt-2.5 grid grid-cols-3 gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                              Espesor (cm)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={wall.customBrick.thicknessCm}
                              onChange={(e) =>
                                updateWall(wall.id, {
                                  customBrick: {
                                    ...wall.customBrick!,
                                    thicknessCm: Math.max(1, Number(e.target.value) || 1),
                                  },
                                })
                              }
                              className="num h-8 w-full rounded border border-[var(--border-input)] bg-white px-2 text-xs outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                              Alto (cm)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={wall.customBrick.heightCm}
                              onChange={(e) =>
                                updateWall(wall.id, {
                                  customBrick: {
                                    ...wall.customBrick!,
                                    heightCm: Math.max(1, Number(e.target.value) || 1),
                                  },
                                })
                              }
                              className="num h-8 w-full rounded border border-[var(--border-input)] bg-white px-2 text-xs outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                              Largo (cm)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={wall.customBrick.lengthCm}
                              onChange={(e) =>
                                updateWall(wall.id, {
                                  customBrick: {
                                    ...wall.customBrick!,
                                    lengthCm: Math.max(1, Number(e.target.value) || 1),
                                  },
                                })
                              }
                              className="num h-8 w-full rounded border border-[var(--border-input)] bg-white px-2 text-xs outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Paso 4: Revoques */}
                    <div className="mt-5">
                      <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        4. Revoque
                      </div>
                      <div className="mb-2.5 inline-flex flex-wrap gap-0.5 rounded-lg bg-[var(--surface-soft)] p-1">
                        {(
                          [
                            ['both', 'Ambos lados'],
                            ['interior', 'Solo Interior'],
                            ['exterior', 'Solo Exterior'],
                            ['none', 'Sin revoque'],
                          ] as [PlasterSideMode, string][]
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() =>
                              updateWall(wall.id, {
                                plaster: { ...wall.plaster, mode },
                              })
                            }
                            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                              wall.plaster.mode === mode
                                ? 'bg-white text-[var(--text)] shadow-sm'
                                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      {wall.plaster.mode !== 'none' && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {(wall.plaster.mode === 'interior' || wall.plaster.mode === 'both') && (
                            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
                              <div className="mb-2 text-xs font-bold">Interior</div>
                              <label className="mb-1.5 flex cursor-pointer items-center gap-2 text-[13px]">
                                <input
                                  type="checkbox"
                                  checked={wall.plaster.interior.grueso}
                                  onChange={(e) =>
                                    updateWall(wall.id, {
                                      plaster: {
                                        ...wall.plaster,
                                        interior: {
                                          ...wall.plaster.interior,
                                          grueso: e.target.checked,
                                        },
                                      },
                                    })
                                  }
                                  className="h-4 w-4 accent-[var(--primary)]"
                                />
                                Grueso
                              </label>
                              <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                                <input
                                  type="checkbox"
                                  checked={wall.plaster.interior.fino}
                                  onChange={(e) =>
                                    updateWall(wall.id, {
                                      plaster: {
                                        ...wall.plaster,
                                        interior: {
                                          ...wall.plaster.interior,
                                          fino: e.target.checked,
                                        },
                                      },
                                    })
                                  }
                                  className="h-4 w-4 accent-[var(--primary)]"
                                />
                                Fino
                              </label>
                            </div>
                          )}

                          {(wall.plaster.mode === 'exterior' || wall.plaster.mode === 'both') && (
                            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
                              <div className="mb-2 text-xs font-bold">Exterior</div>
                              <label className="mb-1.5 flex cursor-pointer items-center gap-2 text-[13px]">
                                <input
                                  type="checkbox"
                                  checked={wall.plaster.exterior.capaAisladora}
                                  onChange={(e) =>
                                    updateWall(wall.id, {
                                      plaster: {
                                        ...wall.plaster,
                                        exterior: {
                                          ...wall.plaster.exterior,
                                          capaAisladora: e.target.checked,
                                        },
                                      },
                                    })
                                  }
                                  className="h-4 w-4 accent-[var(--primary)]"
                                />
                                Capa aisladora
                              </label>
                              <label className="mb-1.5 flex cursor-pointer items-center gap-2 text-[13px]">
                                <input
                                  type="checkbox"
                                  checked={wall.plaster.exterior.grueso}
                                  onChange={(e) =>
                                    updateWall(wall.id, {
                                      plaster: {
                                        ...wall.plaster,
                                        exterior: {
                                          ...wall.plaster.exterior,
                                          grueso: e.target.checked,
                                        },
                                      },
                                    })
                                  }
                                  className="h-4 w-4 accent-[var(--primary)]"
                                />
                                Grueso
                              </label>
                              <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                                <input
                                  type="checkbox"
                                  checked={wall.plaster.exterior.fino}
                                  onChange={(e) =>
                                    updateWall(wall.id, {
                                      plaster: {
                                        ...wall.plaster,
                                        exterior: {
                                          ...wall.plaster.exterior,
                                          fino: e.target.checked,
                                        },
                                      },
                                    })
                                  }
                                  className="h-4 w-4 accent-[var(--primary)]"
                                />
                                Fino
                              </label>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex justify-end border-t border-[var(--border)] pt-4">
                      <button
                        type="button"
                        onClick={() => deleteWall(wall.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar pared
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* STICKY SUMMARY PANEL */}
      <aside className="sticky top-[84px] rounded-xl border border-[var(--border)] bg-white p-4.5 shadow-md">
        <h2 className="text-sm font-bold">Materiales de Paredes</h2>
        <p className="num mb-3.5 text-xs text-[var(--text-muted)]">
          Incluye {project.settings.wastePercent}% de desperdicio · {formatNumber(wSum.totalNetAreaM2)} m² netos
        </p>

        <div className="num mb-4 flex flex-col gap-2.5">
          {Object.entries(wSum.bricksByKey).map(([key, info]) => (
            <div
              key={key}
              className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2"
            >
              <div className="text-[13px] font-medium">{info.name}</div>
              <div className="text-[15px] font-bold">{info.count} u.</div>
            </div>
          ))}

          {wSum.cementKg > 0 && (
            <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2">
              <div>
                <div className="text-[13px] font-medium">Cemento Portland</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {Math.round(wSum.cementKg)} kg · mortero y revoque
                </div>
              </div>
              <div className="text-right">
                <div className="text-[15px] font-bold">{cementBags} bolsas</div>
                <div className="text-[11px] text-[var(--text-muted)]">25 kg c/u</div>
              </div>
            </div>
          )}

          {wSum.hydraulicLimeKg > 0 && (
            <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2">
              <div>
                <div className="text-[13px] font-medium">Cal Hidráulica</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {Math.round(wSum.hydraulicLimeKg)} kg totales
                </div>
              </div>
              <div className="text-right">
                <div className="text-[15px] font-bold">{hydraulicLimeBags} bolsas</div>
                <div className="text-[11px] text-[var(--text-muted)]">30 kg c/u</div>
              </div>
            </div>
          )}

          {wSum.aerialLimeKg > 0 && (
            <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2">
              <div>
                <div className="text-[13px] font-medium">Cal Aérea</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {Math.round(wSum.aerialLimeKg)} kg totales
                </div>
              </div>
              <div className="text-right">
                <div className="text-[15px] font-bold">{aerialLimeBags} bolsas</div>
                <div className="text-[11px] text-[var(--text-muted)]">30 kg c/u</div>
              </div>
            </div>
          )}

          {wSum.coarseSandM3 > 0 && (
            <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2">
              <div>
                <div className="text-[13px] font-medium">Arena gruesa / mediana</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {formatNumber(wSum.coarseSandM3)} m³ totales
                </div>
              </div>
              <div className="text-right">
                <div className="text-[15px] font-bold">
                  {coarseSandBags} {coarseSandBags === 1 ? 'bolsón' : 'bolsones'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">1 m³ c/u</div>
              </div>
            </div>
          )}

          {wSum.fineSandM3 > 0 && (
            <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2">
              <div>
                <div className="text-[13px] font-medium">Arena fina</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {formatNumber(wSum.fineSandM3)} m³ totales
                </div>
              </div>
              <div className="text-right">
                <div className="text-[15px] font-bold">
                  {fineSandBags} {fineSandBags === 1 ? 'bolsón' : 'bolsones'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">1 m³ c/u</div>
              </div>
            </div>
          )}

          {wSum.waterprooferLiters > 0 && (
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div className="text-[13px] font-medium">Aditivo capa aisladora</div>
              </div>
              <div className="text-[15px] font-bold">{formatNumber(wSum.waterprooferLiters, 1)} L</div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onGoToShopping}
          className="flex h-9 w-full cursor-pointer items-center justify-center rounded-lg bg-[var(--primary)] text-[13px] font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)]"
        >
          Ver lista de compras →
        </button>
      </aside>
    </div>
  );
}
