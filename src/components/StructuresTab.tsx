import { useState } from 'react';
import { Plus, Trash2, ChevronDown } from 'lucide-react';
import {
  BIG_BAG_M3,
  CEMENT_BAG_KG,
  CONCRETE_MIXES,
  REBAR_BAR_METERS,
  REBAR_DIAMETERS,
} from '../data/catalog';
import { BeamItem, ColumnItem, ConcreteSource, Project, RebarDiameter, RebarGroup, SlabItem } from '../types/obra';
import {
  calculateBeam,
  calculateColumn,
  calculateSlab,
  getElementRebars,
  ProjectSummary,
  StructureCalculation,
} from '../utils/calculations';
import { formatNumber } from '../utils/formatters';

interface StructuresTabProps {
  project: Project;
  summary: ProjectSummary;
  onChangeColumns: (cols: ColumnItem[]) => void;
  onChangeBeams: (beams: BeamItem[]) => void;
  onChangeSlabs: (slabs: SlabItem[]) => void;
  onGoToShopping: () => void;
}

export function StructuresTab({
  project,
  summary,
  onChangeColumns,
  onChangeBeams,
  onChangeSlabs,
  onGoToShopping,
}: StructuresTabProps) {
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    if (project.columns[0]) initial.add(`col:${project.columns[0].id}`);
    else if (project.beams[0]) initial.add(`beam:${project.beams[0].id}`);
    else if (project.slabs[0]) initial.add(`slab:${project.slabs[0].id}`);
    return initial;
  });

  const toggleExpanded = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const { wastePercent, concreteMix } = project.settings;

  const addColumn = () => {
    const col: ColumnItem = {
      id: crypto.randomUUID(),
      alias: `Columnas #${project.columns.length + 1}`,
      quantity: 2,
      widthCm: 20,
      depthCm: 20,
      heightCm: 300,
      rebars: [{ id: crypto.randomUUID(), count: 4, diameter: 12 }],
      stirrupsEnabled: true,
      stirrupSpacingCm: 18,
    };
    onChangeColumns([...project.columns, col]);
    setExpandedKeys((prev) => new Set(prev).add(`col:${col.id}`));
  };

  const addBeam = () => {
    const beam: BeamItem = {
      id: crypto.randomUUID(),
      alias: `Viga #${project.beams.length + 1}`,
      quantity: 1,
      widthCm: 20,
      heightCm: 30,
      lengthCm: 400,
      rebars: [{ id: crypto.randomUUID(), count: 4, diameter: 10 }],
      stirrupsEnabled: true,
      stirrupSpacingCm: 20,
    };
    onChangeBeams([...project.beams, beam]);
    setExpandedKeys((prev) => new Set(prev).add(`beam:${beam.id}`));
  };

  const addSlab = () => {
    const slab: SlabItem = {
      id: crypto.randomUUID(),
      alias: `Losa #${project.slabs.length + 1}`,
      widthCm: 400,
      lengthCm: 350,
      thicknessCm: 12,
    };
    onChangeSlabs([...project.slabs, slab]);
    setExpandedKeys((prev) => new Set(prev).add(`slab:${slab.id}`));
  };

  const { structures: sSum } = summary;
  const cementBags = Math.ceil(sSum.cementKg / CEMENT_BAG_KG);
  const sandBags = Math.ceil(sSum.coarseSandM3 / BIG_BAG_M3);
  const stoneBags = Math.ceil(sSum.stoneM3 / BIG_BAG_M3);
  const rebarEntries = (Object.entries(sSum.rebarMetersByDiameter) as [string, number][]).sort(
    (a, b) => Number(a[0]) - Number(b[0])
  );

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_330px]">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight">Columnas, Vigas y Losas</h1>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={addColumn}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-[var(--blue)] px-3 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Columna
            </button>
            <button
              type="button"
              onClick={addBeam}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-[var(--blue)] px-3 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Viga
            </button>
            <button
              type="button"
              onClick={addSlab}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-[var(--blue)] px-3 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Losa
            </button>
          </div>
        </div>

        {project.columns.length === 0 && project.beams.length === 0 && project.slabs.length === 0 && (
          <div className="rounded-xl border border-dashed border-[var(--border-input)] bg-white p-8 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              Agregá columnas, vigas o losas (todas las medidas en cm) usando los botones de arriba.
            </p>
          </div>
        )}

        {/* COLUMNAS */}
        {project.columns.map((col, idx) => {
          const key = `col:${col.id}`;
          const isExpanded = expandedKeys.has(key);
          const res = calculateColumn(col, concreteMix, wastePercent);
          const updateCol = (patch: Partial<ColumnItem>) =>
            onChangeColumns(project.columns.map((c) => (c.id === col.id ? { ...c, ...patch } : c)));

          return (
            <article
              key={col.id}
              className={`mb-3.5 overflow-hidden rounded-xl border bg-white ${
                isExpanded ? 'border-blue-200 shadow-md' : 'border-[var(--border)] shadow-sm'
              }`}
            >
              <div
                onClick={() => toggleExpanded(key)}
                className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4.5 py-3.5"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-[var(--blue-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--blue)]">
                    Columnas
                  </span>
                  <strong className="text-[14px]">
                    {col.alias.trim() || `Columnas #${idx + 1}`} (×{col.quantity})
                  </strong>
                  {!isExpanded && (
                    <span className="num text-[13px] text-[var(--text-muted)]">
                      {col.widthCm} × {col.depthCm} × {col.heightCm} cm
                      {getElementRebars(col).length > 0 &&
                        ` · ${getElementRebars(col)
                          .map((r) => `${r.count} Ø${r.diameter}`)
                          .join(' + ')}`}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {(col.concreteSource ?? 'onsite') === 'truck' && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      Camión
                    </span>
                  )}
                  <span className="num rounded-full bg-[var(--blue-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--blue)]">
                    {formatNumber(res.volumeM3)} m³
                  </span>
                  <button
                    type="button"
                    aria-label={isExpanded ? 'Contraer' : 'Expandir'}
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
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Medidas en centímetros
                    </span>
                    <div className="flex items-center gap-2">
                      <ConcreteSourceSelector
                        value={col.concreteSource ?? 'onsite'}
                        onChange={(concreteSource) => updateCol({ concreteSource })}
                      />
                      <button
                        type="button"
                        onClick={() => onChangeColumns(project.columns.filter((c) => c.id !== col.id))}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div className="col-span-2 sm:col-span-1">
                      <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">Alias</label>
                      <input
                        type="text"
                        value={col.alias}
                        onChange={(e) => updateCol({ alias: e.target.value })}
                        className="h-9 w-full rounded-lg border border-[var(--border-input)] px-2.5 text-sm outline-none focus:border-[var(--blue)]"
                      />
                    </div>
                    <NumUnitField label="Cantidad" unit="u." value={col.quantity} onChange={(v) => updateCol({ quantity: v })} />
                    <NumUnitField label="Ancho" unit="cm" value={col.widthCm} onChange={(v) => updateCol({ widthCm: v })} />
                    <NumUnitField label="Profundidad" unit="cm" value={col.depthCm} onChange={(v) => updateCol({ depthCm: v })} />
                    <NumUnitField label="Altura" unit="cm" value={col.heightCm} onChange={(v) => updateCol({ heightCm: v })} />
                  </div>

                  <RebarSection
                    title="Armadura de hierro"
                    rebars={getElementRebars(col)}
                    stirrupsEnabled={col.stirrupsEnabled}
                    stirrupSpacingCm={col.stirrupSpacingCm}
                    onChangeRebars={(rebars) => updateCol({ rebars })}
                    onChangeStirrupsEnabled={(stirrupsEnabled) => updateCol({ stirrupsEnabled })}
                    onChangeStirrupSpacing={(stirrupSpacingCm) => updateCol({ stirrupSpacingCm })}
                  />

                  <ElementMaterialsStrip
                    calc={res}
                    concreteSource={col.concreteSource ?? 'onsite'}
                  />
                </div>
              )}
            </article>
          );
        })}

        {/* VIGAS */}
        {project.beams.map((beam, idx) => {
          const key = `beam:${beam.id}`;
          const isExpanded = expandedKeys.has(key);
          const res = calculateBeam(beam, concreteMix, wastePercent);
          const updateBeam = (patch: Partial<BeamItem>) =>
            onChangeBeams(project.beams.map((b) => (b.id === beam.id ? { ...b, ...patch } : b)));

          return (
            <article
              key={beam.id}
              className={`mb-3.5 overflow-hidden rounded-xl border bg-white ${
                isExpanded ? 'border-blue-200 shadow-md' : 'border-[var(--border)] shadow-sm'
              }`}
            >
              <div
                onClick={() => toggleExpanded(key)}
                className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4.5 py-3.5"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-[var(--blue-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--blue)]">
                    Vigas
                  </span>
                  <strong className="text-[14px]">
                    {beam.alias.trim() || `Viga #${idx + 1}`} (×{beam.quantity})
                  </strong>
                  {!isExpanded && (
                    <span className="num text-[13px] text-[var(--text-muted)]">
                      {beam.widthCm} × {beam.heightCm} × {beam.lengthCm} cm
                      {getElementRebars(beam).length > 0 &&
                        ` · ${getElementRebars(beam)
                          .map((r) => `${r.count} Ø${r.diameter}`)
                          .join(' + ')}`}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {(beam.concreteSource ?? 'onsite') === 'truck' && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      Camión
                    </span>
                  )}
                  <span className="num rounded-full bg-[var(--blue-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--blue)]">
                    {formatNumber(res.volumeM3)} m³
                  </span>
                  <button
                    type="button"
                    aria-label={isExpanded ? 'Contraer' : 'Expandir'}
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
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Medidas en centímetros
                    </span>
                    <div className="flex items-center gap-2">
                      <ConcreteSourceSelector
                        value={beam.concreteSource ?? 'onsite'}
                        onChange={(concreteSource) => updateBeam({ concreteSource })}
                      />
                      <button
                        type="button"
                        onClick={() => onChangeBeams(project.beams.filter((b) => b.id !== beam.id))}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div className="col-span-2 sm:col-span-1">
                      <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">Alias</label>
                      <input
                        type="text"
                        value={beam.alias}
                        onChange={(e) => updateBeam({ alias: e.target.value })}
                        className="h-9 w-full rounded-lg border border-[var(--border-input)] px-2.5 text-sm outline-none focus:border-[var(--blue)]"
                      />
                    </div>
                    <NumUnitField label="Cantidad" unit="u." value={beam.quantity} onChange={(v) => updateBeam({ quantity: v })} />
                    <NumUnitField label="Ancho" unit="cm" value={beam.widthCm} onChange={(v) => updateBeam({ widthCm: v })} />
                    <NumUnitField label="Alto" unit="cm" value={beam.heightCm} onChange={(v) => updateBeam({ heightCm: v })} />
                    <NumUnitField label="Largo / Prof." unit="cm" value={beam.lengthCm} onChange={(v) => updateBeam({ lengthCm: v })} />
                  </div>

                  <RebarSection
                    title="Armadura de hierro (opcional)"
                    rebars={getElementRebars(beam)}
                    stirrupsEnabled={beam.stirrupsEnabled}
                    stirrupSpacingCm={beam.stirrupSpacingCm}
                    onChangeRebars={(rebars) => updateBeam({ rebars })}
                    onChangeStirrupsEnabled={(stirrupsEnabled) => updateBeam({ stirrupsEnabled })}
                    onChangeStirrupSpacing={(stirrupSpacingCm) => updateBeam({ stirrupSpacingCm })}
                  />

                  <ElementMaterialsStrip
                    calc={res}
                    concreteSource={beam.concreteSource ?? 'onsite'}
                  />
                </div>
              )}
            </article>
          );
        })}

        {/* LOSAS */}
        {project.slabs.map((slab, idx) => {
          const key = `slab:${slab.id}`;
          const isExpanded = expandedKeys.has(key);
          const res = calculateSlab(slab, concreteMix, wastePercent);
          const updateSlab = (patch: Partial<SlabItem>) =>
            onChangeSlabs(project.slabs.map((s) => (s.id === slab.id ? { ...s, ...patch } : s)));

          return (
            <article
              key={slab.id}
              className={`mb-3.5 overflow-hidden rounded-xl border bg-white ${
                isExpanded ? 'border-blue-200 shadow-md' : 'border-[var(--border)] shadow-sm'
              }`}
            >
              <div
                onClick={() => toggleExpanded(key)}
                className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4.5 py-3.5"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-[var(--blue-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--blue)]">
                    Losa
                  </span>
                  <strong className="text-[14px]">{slab.alias.trim() || `Losa #${idx + 1}`}</strong>
                  {!isExpanded && (
                    <span className="num text-[13px] text-[var(--text-muted)]">
                      {slab.widthCm} × {slab.lengthCm} × {slab.thicknessCm} cm
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {(slab.concreteSource ?? 'onsite') === 'truck' && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      Camión
                    </span>
                  )}
                  <span className="num rounded-full bg-[var(--blue-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--blue)]">
                    {formatNumber(res.volumeM3)} m³
                  </span>
                  <button
                    type="button"
                    aria-label={isExpanded ? 'Contraer' : 'Expandir'}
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
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Medidas en centímetros
                    </span>
                    <div className="flex items-center gap-2">
                      <ConcreteSourceSelector
                        value={slab.concreteSource ?? 'onsite'}
                        onChange={(concreteSource) => updateSlab({ concreteSource })}
                      />
                      <button
                        type="button"
                        onClick={() => onChangeSlabs(project.slabs.filter((s) => s.id !== slab.id))}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">Alias</label>
                      <input
                        type="text"
                        value={slab.alias}
                        onChange={(e) => updateSlab({ alias: e.target.value })}
                        className="h-9 w-full rounded-lg border border-[var(--border-input)] px-2.5 text-sm outline-none focus:border-[var(--blue)]"
                      />
                    </div>
                    <NumUnitField label="Ancho" unit="cm" value={slab.widthCm} onChange={(v) => updateSlab({ widthCm: v })} />
                    <NumUnitField label="Largo" unit="cm" value={slab.lengthCm} onChange={(v) => updateSlab({ lengthCm: v })} />
                    <NumUnitField label="Espesor" unit="cm" value={slab.thicknessCm} onChange={(v) => updateSlab({ thicknessCm: v })} />
                  </div>

                  <ElementMaterialsStrip
                    calc={res}
                    concreteSource={slab.concreteSource ?? 'onsite'}
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* STICKY SUMMARY PANEL */}
      <aside className="sticky top-[84px] rounded-xl border border-[var(--border)] bg-white p-4.5 shadow-md">
        <h2 className="text-sm font-bold">Materiales de Estructura</h2>
        <p className="num mb-3.5 text-xs text-[var(--text-muted)]">
          {CONCRETE_MIXES[concreteMix].label} · {formatNumber(sSum.totalConcreteM3)} m³ (c/ {wastePercent}% desp.)
        </p>

        {/* Parcializado por rubro (Columnas / Vigas / Losas) */}
        {(project.columns.length > 0 || project.beams.length > 0 || project.slabs.length > 0) && (
          <PartialByRubro
            project={project}
            concreteMix={concreteMix}
            wastePercent={wastePercent}
          />
        )}

        <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Total de estructuras
        </div>

        <div className="num mb-4 flex flex-col gap-2.5">
          {sSum.onsiteConcreteM3 > 0 && (
            <>
              <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2">
                <div>
                  <div className="text-[13px] font-medium">Cemento Portland</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {Math.round(sSum.cementKg)} kg · en obra ({formatNumber(sSum.onsiteConcreteM3)} m³)
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-bold">{cementBags} bolsas</div>
                  <div className="text-[11px] text-[var(--text-muted)]">25 kg c/u</div>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2">
                <div>
                  <div className="text-[13px] font-medium">Arena gruesa</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {formatNumber(sSum.coarseSandM3)} m³
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-bold">
                    {sandBags} {sandBags === 1 ? 'bolsón' : 'bolsones'}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">1 m³ c/u</div>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2">
                <div>
                  <div className="text-[13px] font-medium">Piedra partida</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {formatNumber(sSum.stoneM3)} m³
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-bold">
                    {stoneBags} {stoneBags === 1 ? 'bolsón' : 'bolsones'}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">1 m³ c/u</div>
                </div>
              </div>
            </>
          )}

          {sSum.truckConcreteM3 > 0 && (
            <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2">
              <div>
                <div className="text-[13px] font-semibold text-[var(--blue)]">
                  Hormigón elaborado
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">Pedido a camión hormigonero</div>
              </div>
              <div className="text-right">
                <div className="text-[15px] font-bold text-[var(--blue)]">
                  {formatNumber(sSum.truckConcreteM3)} m³
                </div>
              </div>
            </div>
          )}

          {rebarEntries.map(([diam, meters]) => {
            const bars = Math.ceil(meters / REBAR_BAR_METERS);
            return (
              <div
                key={diam}
                className="flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2 last:border-b-0 last:pb-0"
              >
                <div>
                  <div className="text-[13px] font-medium">Hierro Ø {diam} mm</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {formatNumber(meters, 1)} m lineales
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-bold">{bars} barras</div>
                  <div className="text-[11px] text-[var(--text-muted)]">12 m c/u</div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onGoToShopping}
          className="flex h-9 w-full cursor-pointer items-center justify-center rounded-lg bg-[var(--blue)] text-[13px] font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          Ver lista de compras →
        </button>
      </aside>
    </div>
  );
}

function ElementMaterialsStrip({
  calc,
  concreteSource,
}: {
  calc: StructureCalculation;
  concreteSource: ConcreteSource;
}) {
  const cementBags = Math.ceil(calc.cementKg / CEMENT_BAG_KG);
  const rebars = (Object.entries(calc.rebarMetersByDiameter) as [string, number][]).sort(
    (a, b) => Number(a[0]) - Number(b[0])
  );

  return (
    <div className="num mt-4 rounded-lg border border-blue-100 bg-[var(--blue-soft)] px-3.5 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {concreteSource === 'truck' ? (
          <span>
            <strong>Hormigón elaborado:</strong> {formatNumber(calc.volumeM3)} m³ (camión)
          </span>
        ) : (
          <span>
            <strong>Hormigón ({formatNumber(calc.volumeM3)} m³):</strong> {cementBags}{' '}
            {cementBags === 1 ? 'bolsa' : 'bolsas'} cemento (25 kg) · {formatNumber(calc.coarseSandM3)}{' '}
            m³ arena · {formatNumber(calc.stoneM3)} m³ piedra
          </span>
        )}
      </div>

      {rebars.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {rebars.map(([diam, meters]) => {
            const bars = Math.ceil(meters / REBAR_BAR_METERS);
            return (
              <span
                key={diam}
                className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-[var(--text)]"
              >
                <span className="text-[var(--blue)]">Ø {diam} mm:</span>
                <span>
                  {formatNumber(meters, 1)} m ({bars} {bars === 1 ? 'barra' : 'barras'} 12 m)
                </span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PartialByRubro({
  project,
  concreteMix,
  wastePercent,
}: {
  project: Project;
  concreteMix: Project['settings']['concreteMix'];
  wastePercent: number;
}) {
  const summarizeGroup = (calcs: StructureCalculation[]) => {
    let volumeM3 = 0;
    const rebars: Record<number, number> = {};
    for (const c of calcs) {
      volumeM3 += c.volumeM3;
      for (const [dStr, m] of Object.entries(c.rebarMetersByDiameter)) {
        const d = Number(dStr);
        rebars[d] = (rebars[d] ?? 0) + (m ?? 0);
      }
    }
    const sortedRebars = Object.entries(rebars).sort((a, b) => Number(a[0]) - Number(b[0]));
    return { volumeM3, sortedRebars };
  };

  const groups: { label: string; count: number; data: ReturnType<typeof summarizeGroup> }[] = [];
  if (project.columns.length > 0) {
    groups.push({
      label: 'Columnas',
      count: project.columns.length,
      data: summarizeGroup(
        project.columns.map((c) => calculateColumn(c, concreteMix, wastePercent))
      ),
    });
  }
  if (project.beams.length > 0) {
    groups.push({
      label: 'Vigas',
      count: project.beams.length,
      data: summarizeGroup(project.beams.map((b) => calculateBeam(b, concreteMix, wastePercent))),
    });
  }
  if (project.slabs.length > 0) {
    groups.push({
      label: 'Losas',
      count: project.slabs.length,
      data: summarizeGroup(project.slabs.map((s) => calculateSlab(s, concreteMix, wastePercent))),
    });
  }

  return (
    <div className="num mb-4 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
      <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
        Parcial por rubro
      </div>
      <div className="flex flex-col gap-2">
        {groups.map((g) => (
          <div key={g.label} className="border-b border-dashed border-[var(--border)] pb-2 last:border-b-0 last:pb-0">
            <div className="flex items-baseline justify-between text-xs font-semibold">
              <span>{g.label}</span>
              <span className="text-[var(--blue)]">{formatNumber(g.data.volumeM3)} m³</span>
            </div>
            {g.data.sortedRebars.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--text-muted)]">
                {g.data.sortedRebars.map(([diam, meters]) => {
                  const bars = Math.ceil(meters / REBAR_BAR_METERS);
                  return (
                    <span key={diam}>
                      <strong className="text-[var(--text)]">Ø{diam}:</strong> {formatNumber(meters, 1)} m ({bars}{' '}
                      {bars === 1 ? 'barra' : 'barras'})
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ConcreteSourceSelector({
  value,
  onChange,
}: {
  value: ConcreteSource;
  onChange: (source: ConcreteSource) => void;
}) {
  return (
    <div className="inline-flex rounded-lg bg-[var(--surface-soft)] p-0.5">
      <button
        type="button"
        onClick={() => onChange('onsite')}
        className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
          value === 'onsite'
            ? 'bg-white text-[var(--text)] shadow-sm'
            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
        }`}
      >
        En obra
      </button>
      <button
        type="button"
        onClick={() => onChange('truck')}
        className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
          value === 'truck'
            ? 'bg-white text-[var(--blue)] shadow-sm'
            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
        }`}
      >
        Camión hormigonero
      </button>
    </div>
  );
}

function NumUnitField({
  label,
  unit,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">{label}</label>
      <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[var(--border-input)]">
        <input
          type="number"
          min={0}
          value={value || ''}
          onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
          className="num h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
        />
        <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2 text-xs font-semibold text-[var(--text-muted)]">
          {unit}
        </span>
      </div>
    </div>
  );
}

function RebarSection({
  title,
  rebars,
  stirrupsEnabled,
  stirrupSpacingCm,
  onChangeRebars,
  onChangeStirrupsEnabled,
  onChangeStirrupSpacing,
}: {
  title: string;
  rebars: RebarGroup[];
  stirrupsEnabled: boolean;
  stirrupSpacingCm: number;
  onChangeRebars: (next: RebarGroup[]) => void;
  onChangeStirrupsEnabled: (enabled: boolean) => void;
  onChangeStirrupSpacing: (cm: number) => void;
}) {
  const addRebarRow = () => {
    onChangeRebars([
      ...rebars,
      { id: crypto.randomUUID(), count: 2, diameter: 8 },
    ]);
  };

  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          {title}
        </span>
        <button
          type="button"
          onClick={addRebarRow}
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[var(--border-input)] bg-white px-2.5 text-xs font-semibold hover:bg-[var(--surface-soft)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Agregar hierro
        </button>
      </div>

      <div className="mb-3 flex flex-col gap-2">
        {rebars.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border)] px-3 py-2 text-xs text-[var(--text-muted)]">
            Sin hierros longitudinales cargados.
          </div>
        ) : (
          rebars.map((group) => (
            <div
              key={group.id}
              className="grid grid-cols-[1fr_1fr_auto] items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2 sm:grid-cols-[150px_170px_auto]"
            >
              <div className="flex h-8 items-center overflow-hidden rounded-md border border-[var(--border-input)] bg-white">
                <input
                  type="number"
                  min={0}
                  value={group.count || ''}
                  onChange={(e) =>
                    onChangeRebars(
                      rebars.map((r) =>
                        r.id === group.id
                          ? { ...r, count: Math.max(0, Number(e.target.value) || 0) }
                          : r
                      )
                    )
                  }
                  className="num h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
                />
                <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2 text-xs font-semibold text-[var(--text-muted)]">
                  u.
                </span>
              </div>

              <select
                value={group.diameter}
                onChange={(e) =>
                  onChangeRebars(
                    rebars.map((r) =>
                      r.id === group.id
                        ? { ...r, diameter: Number(e.target.value) as RebarDiameter }
                        : r
                    )
                  )
                }
                className="h-8 w-full rounded-md border border-[var(--border-input)] bg-white px-2.5 text-sm outline-none"
              >
                {REBAR_DIAMETERS.map((d) => (
                  <option key={d} value={d}>
                    Ø {d} mm
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => onChangeRebars(rebars.filter((r) => r.id !== group.id))}
                title="Quitar diámetro"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={stirrupsEnabled}
            onChange={(e) => onChangeStirrupsEnabled(e.target.checked)}
            className="h-4 w-4 accent-[var(--blue)]"
          />
          Estribos Ø 6
        </label>
        {stirrupsEnabled && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--text-muted)]">cada</span>
            <div className="flex h-8 w-28 items-center overflow-hidden rounded-lg border border-[var(--border-input)] bg-white">
              <input
                type="number"
                min={1}
                value={stirrupSpacingCm || ''}
                onChange={(e) => onChangeStirrupSpacing(Math.max(0, Number(e.target.value) || 0))}
                className="num h-full min-w-0 flex-1 px-2 text-sm font-medium outline-none"
              />
              <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2 text-xs font-semibold text-[var(--text-muted)]">
                cm
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
