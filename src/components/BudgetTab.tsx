import { Project } from '../types/obra';
import { getPurchasedByMaterial, ProjectSummary } from '../utils/calculations';
import { formatCurrency } from '../utils/formatters';

interface BudgetTabProps {
  project: Project;
  summary: ProjectSummary;
  onUpdatePrice: (materialKey: string, price: number) => void;
}

export function BudgetTab({ project, summary, onUpdatePrice }: BudgetTabProps) {
  const materials = summary.consolidated;
  const purchasedTotals = getPurchasedByMaterial(project);

  let totalEstimated = 0;
  let totalInvested = 0;
  let totalRemaining = 0;

  for (const m of materials) {
    const unitPrice = project.prices[m.key] ?? 0;
    const bought = purchasedTotals[m.key] ?? 0;
    const remaining = Math.max(0, m.neededPurchaseQty - bought);
    totalEstimated += m.neededPurchaseQty * unitPrice;
    totalInvested += Math.min(m.neededPurchaseQty, bought) * unitPrice;
    totalRemaining += remaining * unitPrice;
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-xl font-bold tracking-tight">Presupuesto Estimado</h1>
      </div>

      <div className="num mb-4.5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Total estimado de obra</div>
          <div className="mt-1 text-2xl font-bold">{formatCurrency(totalEstimated)}</div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Ya invertido</div>
          <div className="mt-1 text-2xl font-bold text-[var(--green)]">
            {formatCurrency(totalInvested)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-[var(--text-muted)]">Falta gastar</div>
          <div className="mt-1 text-2xl font-bold text-[var(--primary)]">
            {formatCurrency(totalRemaining)}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-white shadow-sm">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-left text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <th className="px-4 py-2.5">Material</th>
              <th className="px-4 py-2.5">Total necesario</th>
              <th className="w-48 px-4 py-2.5">Precio unitario</th>
              <th className="px-4 py-2.5 text-right">Subtotal</th>
              <th className="px-4 py-2.5 text-right">Saldo pendiente</th>
            </tr>
          </thead>
          <tbody className="num">
            {materials.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-[var(--text-muted)]">
                  Cargá paredes o estructuras para presupuestar los materiales.
                </td>
              </tr>
            ) : (
              materials.map((m) => {
                const price = project.prices[m.key] ?? 0;
                const bought = purchasedTotals[m.key] ?? 0;
                const remaining = Math.max(0, m.neededPurchaseQty - bought);
                const subtotal = m.neededPurchaseQty * price;
                const pendingCost = remaining * price;

                return (
                  <tr key={m.key} className="border-b border-[var(--border)] last:border-b-0">
                    <td className="px-4 py-3">
                      <div className="font-semibold">{m.name}</div>
                      {m.detail && <div className="text-xs text-[var(--text-muted)]">{m.detail}</div>}
                    </td>
                    <td className="px-4 py-3">
                      {m.neededPurchaseQty} {m.unitLabel}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex h-9 items-center overflow-hidden rounded-lg border border-[var(--border-input)]">
                        <input
                          type="number"
                          min={0}
                          placeholder="0"
                          value={price || ''}
                          onChange={(e) => onUpdatePrice(m.key, Math.max(0, Number(e.target.value) || 0))}
                          className="h-full min-w-0 flex-1 px-2.5 text-sm font-medium outline-none"
                        />
                        <span className="grid h-full place-items-center border-l border-[var(--border)] bg-[var(--surface-soft)] px-2 text-xs font-semibold text-[var(--text-muted)]">
                          $/{m.unitLabel === 'bolsas' ? 'bolsa' : m.unitLabel === 'bolsones' ? 'bolsón' : m.unitLabel === 'barras' ? 'barra' : m.unitLabel}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">{formatCurrency(subtotal)}</td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${
                        pendingCost === 0 && price > 0 ? 'text-[var(--green)]' : 'text-[var(--primary)]'
                      }`}
                    >
                      {formatCurrency(pendingCost)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
