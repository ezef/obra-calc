import { useState } from 'react';
import { Check, Copy, Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import { ManualMaterialItem, MaterialCategory, Project, PurchaseTicketItem } from '../types/obra';
import { getPurchasedByMaterial, ProjectSummary } from '../utils/calculations';
import { buildWhatsAppList } from '../utils/formatters';
import { PurchaseModal } from './PurchaseModal';
import { ManualMaterialModal } from './ManualMaterialModal';

interface ShoppingTabProps {
  project: Project;
  summary: ProjectSummary;
  onAddPurchase: (date: string, note: string, items: PurchaseTicketItem[]) => void;
  onDeletePurchase: (ticketId: string) => void;
  onSaveManualMaterial: (item: Omit<ManualMaterialItem, 'id'>, existingId?: string) => void;
  onDeleteManualMaterial: (manualId: string) => void;
}

export function ShoppingTab({
  project,
  summary,
  onAddPurchase,
  onDeletePurchase,
  onSaveManualMaterial,
  onDeleteManualMaterial,
}: ShoppingTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [editingManual, setEditingManual] = useState<ManualMaterialItem | null>(null);
  const [copiedMode, setCopiedMode] = useState<'remaining' | 'all' | null>(null);

  const materials = summary.consolidated;
  const purchasedTotals = getPurchasedByMaterial(project);

  let completedCount = 0;
  let totalNeededSum = 0;
  let totalBoughtClamped = 0;

  for (const m of materials) {
    const bought = purchasedTotals[m.key] ?? 0;
    const remaining = Math.max(0, Math.round((m.neededPurchaseQty - bought) * 100) / 100);
    if (remaining === 0) completedCount++;
    totalNeededSum += m.neededPurchaseQty;
    totalBoughtClamped += Math.min(m.neededPurchaseQty, bought);
  }

  const progressPct = totalNeededSum > 0 ? Math.round((totalBoughtClamped / totalNeededSum) * 100) : 0;

  const handleCopy = async (onlyRemaining: boolean) => {
    const text = buildWhatsAppList(project, materials, onlyRemaining);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(onlyRemaining ? 'remaining' : 'all');
      setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      // Fallback silencioso si el navegador bloquea clipboard
    }
  };

  const categoriesOrder: MaterialCategory[] = [
    'Ladrillos',
    'Cemento, Cal y Aditivos',
    'Áridos',
    'Hormigón elaborado',
    'Hierros',
    'Otros',
  ];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight">Lista de Compras</h1>
        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            Cargar nueva compra
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingManual(null);
              setManualModalOpen(true);
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white px-3 text-xs font-semibold hover:bg-[var(--surface-soft)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar material
          </button>
          <button
            type="button"
            onClick={() => handleCopy(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white px-3 text-xs font-semibold hover:bg-[var(--surface-soft)]"
          >
            {copiedMode === 'remaining' ? <Check className="h-3.5 w-3.5 text-green-700" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedMode === 'remaining' ? '¡Copiado!' : 'Copiar faltantes (WhatsApp)'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white px-3 text-xs font-semibold hover:bg-[var(--surface-soft)]"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="mb-4.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Progreso de compra</div>
          <div className="num mt-1 text-2xl font-bold">{progressPct}%</div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[var(--surface-soft)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d95d39] to-[#ea7b4f] transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Estado general</div>
          <div className="num mt-1 text-2xl font-bold text-[var(--green)]">
            {completedCount} / {materials.length} completos
          </div>
        </div>
      </div>

      {/* Tabla consolidada a ancho completo */}
      <div className="mb-6 overflow-x-auto rounded-xl border border-[var(--border)] bg-white shadow-sm">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-left text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <th className="px-4 py-2.5">Material</th>
              <th className="px-4 py-2.5">Total necesario</th>
              <th className="px-4 py-2.5">Ya comprado</th>
              <th className="px-4 py-2.5">Falta comprar</th>
              <th className="px-4 py-2.5">Estado</th>
            </tr>
          </thead>
          <tbody className="num">
            {materials.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-[var(--text-muted)]">
                  Cargá paredes o estructuras para generar la lista de materiales.
                </td>
              </tr>
            ) : (
              categoriesOrder.map((cat) => {
                const catItems = materials.filter((m) => m.category === cat);
                if (catItems.length === 0) return null;
                return (
                  <FragmentGroup key={cat} category={cat}>
                    {catItems.map((m) => {
                      const bought = purchasedTotals[m.key] ?? 0;
                      const remaining = Math.max(0, Math.round((m.neededPurchaseQty - bought) * 100) / 100);
                      const isDone = remaining === 0;
                      return (
                        <tr key={m.key} className="border-b border-[var(--border)] last:border-b-0">
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold">{m.name}</span>
                              {m.isManual && (
                                <span className="rounded-full bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                                  Manual
                                </span>
                              )}
                            </div>
                            {(m.detail || m.rawExactText) && (
                              <div className="text-xs text-[var(--text-muted)]">
                                {[m.detail, m.rawExactText].filter(Boolean).join(' · ')}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {m.neededPurchaseQty} {m.unitLabel}
                          </td>
                          <td className="px-4 py-3 font-semibold">
                            {bought} {m.unitLabel}
                          </td>
                          <td className="px-4 py-3 font-semibold">
                            {remaining} {m.unitLabel}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-between gap-2">
                              {isDone ? (
                                <span className="inline-block rounded-full bg-[var(--green-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--green)]">
                                  Completo
                                </span>
                              ) : (
                                <span className="inline-block rounded-full bg-[var(--amber-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--amber)]">
                                  Falta comprar
                                </span>
                              )}
                              {m.isManual && m.manualId && (
                                <div className="no-print flex items-center gap-1">
                                  <button
                                    type="button"
                                    title="Editar material manual"
                                    onClick={() => {
                                      const found = (project.manualMaterials ?? []).find(
                                        (item) => item.id === m.manualId
                                      );
                                      if (found) {
                                        setEditingManual(found);
                                        setManualModalOpen(true);
                                      }
                                    }}
                                    className="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--text)]"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Eliminar material manual"
                                    onClick={() => onDeleteManualMaterial(m.manualId!)}
                                    className="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </FragmentGroup>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Histórico de compras abajo */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[17px] font-bold">Histórico de compras</h2>
          <span className="rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--primary)]">
            {project.purchases.length} {project.purchases.length === 1 ? 'compra' : 'compras'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="no-print inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-input)] bg-white px-3 text-xs font-semibold hover:bg-[var(--surface-soft)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Cargar nueva compra
        </button>
      </div>

      <div className="num flex flex-col gap-2.5">
        {project.purchases.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-white p-4 text-sm text-[var(--text-muted)]">
            Todavía no cargaste ninguna compra. Usá el botón <strong>+ Cargar nueva compra</strong> para registrar lo que vayas comprando.
          </div>
        ) : (
          project.purchases.map((ticket) => (
            <div
              key={ticket.id}
              className="rounded-xl border border-[var(--border)] bg-white px-4 py-3.5 shadow-sm"
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-sm">{ticket.date}</strong>
                  {ticket.note && (
                    <span className="ml-1.5 text-[13px] text-[var(--text-muted)]">· {ticket.note}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeletePurchase(ticket.id)}
                  className="no-print inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Eliminar
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {ticket.items.map((item, idx) => {
                  const mat = materials.find((m) => m.key === item.materialKey);
                  return (
                    <span
                      key={`${ticket.id}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-1 text-[13px]"
                    >
                      <strong>
                        +{item.quantity} {mat?.unitLabel ?? ''}
                      </strong>
                      <span>{mat?.name ?? item.materialKey}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      <PurchaseModal
        open={modalOpen}
        materials={materials}
        purchasedTotals={purchasedTotals}
        onClose={() => setModalOpen(false)}
        onSave={onAddPurchase}
      />

      <ManualMaterialModal
        open={manualModalOpen}
        editingItem={editingManual}
        onClose={() => {
          setManualModalOpen(false);
          setEditingManual(null);
        }}
        onSave={onSaveManualMaterial}
      />
    </div>
  );
}

function FragmentGroup({ category, children }: { category: string; children: React.ReactNode }) {
  return (
    <>
      <tr className="bg-[#faf9f6]">
        <td colSpan={5} className="px-4 py-2 text-xs font-bold text-[var(--primary)]">
          {category}
        </td>
      </tr>
      {children}
    </>
  );
}
