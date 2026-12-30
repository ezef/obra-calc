import { useState } from 'react';
import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { LaborPayment, ManualLaborItem, Project } from '../types/obra';
import { ProjectSummary } from '../utils/calculations';
import { formatCurrency, formatNumber } from '../utils/formatters';

interface LaborTabProps {
  project: Project;
  summary: ProjectSummary;
  onUpdateLaborPrice: (key: string, price: number) => void;
  onUpdateLaborOverride: (key: string, area: number | null) => void;
  onChangeManualLabor: (items: ManualLaborItem[]) => void;
  onAddLaborPayment: (date: string, amount: number, note: string) => void;
  onDeleteLaborPayment: (paymentId: string) => void;
}

export function LaborTab({
  project,
  summary,
  onUpdateLaborPrice,
  onUpdateLaborOverride,
  onChangeManualLabor,
  onAddLaborPayment,
  onDeleteLaborPayment,
}: LaborTabProps) {
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');

  const laborPrices = project.laborPrices ?? {};
  const laborOverrides = project.laborAreaOverrides ?? {};
  const manualItems = project.manualLaborItems ?? [];
  const laborPayments: LaborPayment[] = project.laborPayments ?? [];

  const standardRows = [
    {
      key: 'masonry',
      name: 'Levantar pared',
      detail: `${project.walls.length} ${project.walls.length === 1 ? 'pared' : 'paredes'} (área neta)`,
      autoM2: summary.labor.masonryM2,
    },
    {
      key: 'plaster',
      name: 'Revoque',
      detail: 'Caras interiores y/o exteriores con revoque',
      autoM2: summary.labor.plasterM2,
    },
    {
      key: 'waterproofing',
      name: 'Capa aisladora',
      detail: 'Caras exteriores con capa aisladora',
      autoM2: summary.labor.waterproofingM2,
    },
    {
      key: 'beam',
      name: 'Viga de encadenado',
      detail: `${formatNumber(summary.labor.beamLinearM)} m lineales totales`,
      autoM2: summary.labor.beamM2,
    },
    {
      key: 'slab',
      name: 'Losa',
      detail: `${project.slabs.length} ${project.slabs.length === 1 ? 'losa' : 'losas'}`,
      autoM2: summary.labor.slabM2,
    },
  ];

  const getEffectiveArea = (key: string, autoM2: number) =>
    typeof laborOverrides[key] === 'number' ? laborOverrides[key] : autoM2;

  const standardTotal = standardRows.reduce((sum, row) => {
    const area = getEffectiveArea(row.key, row.autoM2);
    const price = laborPrices[row.key] ?? 0;
    return sum + area * price;
  }, 0);

  const manualTotal = manualItems.reduce(
    (sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitPrice),
    0
  );

  const totalLabor = standardTotal + manualTotal;
  const totalPaid = laborPayments.reduce((sum, p) => sum + Math.max(0, p.amount), 0);
  const remainingLabor = Math.max(0, totalLabor - totalPaid);
  const paidPct = totalLabor > 0 ? Math.min(100, Math.round((totalPaid / totalLabor) * 100)) : 0;

  const totalMaterials = summary.consolidated.reduce(
    (sum, m) => sum + m.neededPurchaseQty * (project.prices[m.key] ?? 0),
    0
  );

  const grandTotal = totalLabor + totalMaterials;

  const openPaymentModal = () => {
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayAmount('');
    setPayNote('');
    setPaymentModalOpen(true);
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(payAmount);
    if (!amt || amt <= 0) return;
    onAddLaborPayment(payDate || new Date().toISOString().slice(0, 10), amt, payNote.trim());
    setPaymentModalOpen(false);
  };

  const addManualLabor = () => {
    onChangeManualLabor([
      ...manualItems,
      {
        id: crypto.randomUUID(),
        name: `Trabajo #${manualItems.length + 1}`,
        quantity: 0,
        unitLabel: 'm²',
        unitPrice: 0,
      },
    ]);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Presupuesto de Mano de Obra</h1>
          <p className="text-[13px] text-[var(--text-muted)]">
            Los m² se calculan automáticamente desde tus paredes y estructuras (podés ajustarlos si necesitás).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openPaymentModal}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#7c3aed] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#6d28d9]"
          >
            <Plus className="h-4 w-4" />
            Cargar pago
          </button>
          <button
            type="button"
            onClick={addManualLabor}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-input)] bg-white px-3 text-xs font-semibold hover:bg-[var(--surface-soft)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar otro trabajo
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="num mb-4.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Total mano de obra</div>
          <div className="mt-1 text-2xl font-bold text-[#7c3aed]">{formatCurrency(totalLabor)}</div>
          <div className="mt-1 text-[11px] text-[var(--text-muted)]">
            Mat. + MO: {formatCurrency(grandTotal)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Ya pagado ({paidPct}%)</div>
          <div className="mt-1 text-2xl font-bold text-[var(--green)]">
            {formatCurrency(totalPaid)}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-soft)]">
            <div
              className="h-full rounded-full bg-[var(--green)] transition-all"
              style={{ width: `${paidPct}%` }}
            />
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Saldo por pagar</div>
          <div className="mt-1 text-2xl font-bold text-[var(--amber)]">
            {formatCurrency(remainingLabor)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Total materiales</div>
          <div className="mt-1 text-2xl font-bold">{formatCurrency(totalMaterials)}</div>
        </div>
      </div>

      {/* Tabla principal */}
      <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-white shadow-sm">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-left text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <th className="px-4 py-2.5">Trabajo</th>
              <th className="w-44 px-4 py-2.5">Cantidad (m²)</th>
              <th className="w-48 px-4 py-2.5">Precio ($/m²)</th>
              <th className="px-4 py-2.5 text-right">Subtotal</th>
              <th className="w-10 px-2 py-2.5" />
            </tr>
          </thead>
          <tbody className="num">
            {standardRows.map((row) => {
              const isOverridden = typeof laborOverrides[row.key] === 'number';
              const area = getEffectiveArea(row.key, row.autoM2);
              const price = laborPrices[row.key] ?? 0;
              const subtotal = area * price;

              return (
                <tr key={row.key} className="border-b border-[var(--border)] last:border-b-0">
                  <td className="px-4 py-3">
                    <div className="font-semibold">{row.name}</div>
                    <div className="text-xs text-[var(--text-muted)]">{row.detail}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-9 flex-1 items-center overflow-hidden rounded-lg border border-[var(--border-input)]">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={Number(area.toFixed(2)) || ''}
                          placeholder="0"
                          onChange={(e) =>
                            onUpdateLaborOverride(row.key, Math.max(0, Number(e.target.value) || 0))
                          }
                          className="h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
                        />
                        <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2 text-xs font-semibold text-[var(--text-muted)]">
                          m²
                        </span>
                      </div>
                      {isOverridden && (
                        <button
                          type="button"
                          title={`Volver al automático (${formatNumber(row.autoM2)} m²)`}
                          onClick={() => onUpdateLaborOverride(row.key, null)}
                          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--text)]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[var(--border-input)]">
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={price || ''}
                        onChange={(e) =>
                          onUpdateLaborPrice(row.key, Math.max(0, Number(e.target.value) || 0))
                        }
                        className="h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
                      />
                      <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2 text-xs font-semibold text-[var(--text-muted)]">
                        $/m²
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-bold">{formatCurrency(subtotal)}</td>
                  <td className="px-2 py-3" />
                </tr>
              );
            })}

            {manualItems.map((item) => {
              const subtotal = Math.max(0, item.quantity) * Math.max(0, item.unitPrice);
              return (
                <tr key={item.id} className="border-b border-[var(--border)] bg-[#faf9f6] last:border-b-0">
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) =>
                        onChangeManualLabor(
                          manualItems.map((m) => (m.id === item.id ? { ...m, name: e.target.value } : m))
                        )
                      }
                      className="h-8 w-full rounded border border-[var(--border-input)] bg-white px-2.5 text-sm font-semibold outline-none focus:border-[var(--primary)]"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[var(--border-input)] bg-white">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        placeholder="0"
                        value={item.quantity || ''}
                        onChange={(e) =>
                          onChangeManualLabor(
                            manualItems.map((m) =>
                              m.id === item.id
                                ? { ...m, quantity: Math.max(0, Number(e.target.value) || 0) }
                                : m
                            )
                          )
                        }
                        className="h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
                      />
                      <input
                        type="text"
                        value={item.unitLabel}
                        onChange={(e) =>
                          onChangeManualLabor(
                            manualItems.map((m) =>
                              m.id === item.id ? { ...m, unitLabel: e.target.value } : m
                            )
                          )
                        }
                        className="h-full w-12 border-l border-[var(--border)] bg-[var(--surface-soft)] px-1.5 text-center text-xs font-semibold text-[var(--text-muted)] outline-none"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[var(--border-input)] bg-white">
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={item.unitPrice || ''}
                        onChange={(e) =>
                          onChangeManualLabor(
                            manualItems.map((m) =>
                              m.id === item.id
                                ? { ...m, unitPrice: Math.max(0, Number(e.target.value) || 0) }
                                : m
                            )
                          )
                        }
                        className="h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
                      />
                      <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2 text-xs font-semibold text-[var(--text-muted)]">
                        $/{item.unitLabel || 'u.'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-bold">{formatCurrency(subtotal)}</td>
                  <td className="px-2 py-3 text-center">
                    <button
                      type="button"
                      title="Eliminar trabajo"
                      onClick={() => onChangeManualLabor(manualItems.filter((m) => m.id !== item.id))}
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

      {/* Histórico de pagos de mano de obra */}
      <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[17px] font-bold">Histórico de pagos</h2>
          <span className="rounded-full bg-[#f3e8ff] px-2.5 py-0.5 text-xs font-semibold text-[#7c3aed]">
            {laborPayments.length} {laborPayments.length === 1 ? 'pago' : 'pagos'}
          </span>
        </div>
        <button
          type="button"
          onClick={openPaymentModal}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-input)] bg-white px-3 text-xs font-semibold hover:bg-[var(--surface-soft)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Cargar pago
        </button>
      </div>

      <div className="num flex flex-col gap-2.5">
        {laborPayments.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-white p-4 text-sm text-[var(--text-muted)]">
            Todavía no cargaste pagos de mano de obra. Usá <strong>+ Cargar pago</strong> para ir registrando adelantos o cuotas.
          </div>
        ) : (
          laborPayments.map((payment) => (
            <div
              key={payment.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white px-4 py-3 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm">{payment.date}</strong>
                  {payment.note && (
                    <span className="text-[13px] text-[var(--text-muted)]">· {payment.note}</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[var(--green-soft)] px-2.5 py-0.5 text-sm font-bold text-[var(--green)]">
                  {formatCurrency(payment.amount)}
                </span>
                <button
                  type="button"
                  title="Eliminar pago"
                  onClick={() => onDeleteLaborPayment(payment.id)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md p-1.5 text-xs font-semibold text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {paymentModalOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPaymentModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-[17px] font-bold">Cargar pago de mano de obra</h3>
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-input)] px-2.5 text-sm outline-none focus:border-[#7c3aed]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-[var(--text-muted)]">
                      Monto ($)
                    </label>
                    {remainingLabor > 0 && (
                      <button
                        type="button"
                        onClick={() => setPayAmount(String(Math.round(remainingLabor)))}
                        className="cursor-pointer text-[11px] font-semibold text-[#7c3aed] hover:underline"
                      >
                        Saldar ({formatCurrency(remainingLabor)})
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    autoFocus
                    min={1}
                    step="any"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="Ej: 150000"
                    className="num h-9 w-full rounded-lg border border-[var(--border-input)] px-3 text-sm font-medium outline-none focus:border-[#7c3aed]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                  Concepto / nota (opcional)
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Ej: Adelanto semana 1 · Levantado de paredes"
                  className="h-9 w-full rounded-lg border border-[var(--border-input)] px-3 text-sm outline-none focus:border-[#7c3aed]"
                />
              </div>

              <div className="mt-1 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="h-9 cursor-pointer rounded-lg border border-[var(--border-input)] bg-white px-4 text-sm font-semibold hover:bg-[var(--surface-soft)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-9 cursor-pointer rounded-lg bg-[#7c3aed] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#6d28d9]"
                >
                  Guardar pago
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
