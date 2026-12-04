import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ConsolidatedMaterial, PurchaseTicketItem } from '../types/obra';

interface PurchaseModalProps {
  open: boolean;
  materials: ConsolidatedMaterial[];
  purchasedTotals: Record<string, number>;
  onClose: () => void;
  onSave: (date: string, note: string, items: PurchaseTicketItem[]) => void;
}

export function PurchaseModal({
  open,
  materials,
  purchasedTotals,
  onClose,
  onSave,
}: PurchaseModalProps) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [quantities, setQuantities] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setDate(new Date().toISOString().slice(0, 10));
      setNote('');
      setQuantities({});
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const items: PurchaseTicketItem[] = [];
    for (const mat of materials) {
      const val = parseFloat(quantities[mat.key] || '');
      if (val > 0) {
        items.push({ materialKey: mat.key, quantity: val });
      }
    }
    if (items.length === 0) return;
    onSave(date, note.trim(), items);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[640px] rounded-xl bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[17px] font-bold">Cargar nueva compra</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Fecha de compra
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border-input)] px-2.5 text-sm outline-none focus:border-[var(--primary)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Proveedor o nota (opcional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ej: Corralón Norte · Cuota 1"
                className="h-9 w-full rounded-lg border border-[var(--border-input)] px-3 text-sm outline-none focus:border-[var(--primary)]"
              />
            </div>
          </div>

          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Ingresá las cantidades compradas hoy (dejá vacío lo que no compraste)
          </div>

          <div className="num mb-4 max-h-[340px] overflow-y-auto rounded-lg border border-[var(--border)]">
            {materials.length === 0 ? (
              <div className="p-4 text-sm text-[var(--text-muted)]">
                Todavía no hay materiales calculados en la obra.
              </div>
            ) : (
              materials.map((m) => {
                const bought = purchasedTotals[m.key] ?? 0;
                const remaining = Math.max(0, m.neededPurchaseQty - bought);
                return (
                  <div
                    key={m.key}
                    className="grid grid-cols-[1fr_140px_auto] items-center gap-2.5 border-b border-[var(--border)] px-3 py-2.5 last:border-b-0"
                  >
                    <div>
                      <div className="text-[13px] font-semibold">{m.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {remaining === 0
                          ? 'Ya completo'
                          : `Faltan ${remaining} ${m.unitLabel}`}
                      </div>
                    </div>

                    <div className="flex h-8 items-center overflow-hidden rounded-lg border border-[var(--border-input)]">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        placeholder="0"
                        value={quantities[m.key] ?? ''}
                        onChange={(e) =>
                          setQuantities((prev) => ({ ...prev, [m.key]: e.target.value }))
                        }
                        className="h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
                      />
                      <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2 text-[11px] font-semibold text-[var(--text-muted)]">
                        {m.unitLabel}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={remaining === 0}
                      onClick={() =>
                        setQuantities((prev) => ({ ...prev, [m.key]: String(remaining) }))
                      }
                      className="h-7 cursor-pointer rounded-md px-2 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--text)] disabled:cursor-default disabled:opacity-35"
                    >
                      Todo
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-lg border border-[var(--border-input)] bg-white px-4 text-sm font-semibold hover:bg-[var(--surface-soft)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 cursor-pointer rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[var(--primary-hover)]"
            >
              Guardar compra
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
