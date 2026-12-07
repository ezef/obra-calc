import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ManualMaterialItem, MaterialCategory } from '../types/obra';

interface ManualMaterialModalProps {
  open: boolean;
  editingItem: ManualMaterialItem | null;
  onClose: () => void;
  onSave: (item: Omit<ManualMaterialItem, 'id'>, existingId?: string) => void;
}

const CATEGORIES: MaterialCategory[] = [
  'Otros',
  'Ladrillos',
  'Cemento, Cal y Aditivos',
  'Áridos',
  'Hormigón elaborado',
  'Hierros',
];

const COMMON_UNITS = ['u.', 'm', 'm²', 'm³', 'bolsas', 'bolsones', 'L', 'kg', 'rollos', 'cajas'];

export function ManualMaterialModal({
  open,
  editingItem,
  onClose,
  onSave,
}: ManualMaterialModalProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitLabel, setUnitLabel] = useState('u.');
  const [category, setCategory] = useState<MaterialCategory>('Otros');
  const [detail, setDetail] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setName(editingItem.name);
      setQuantity(String(editingItem.quantity));
      setUnitLabel(editingItem.unitLabel);
      setCategory(editingItem.category);
      setDetail(editingItem.detail ?? '');
    } else {
      setName('');
      setQuantity('');
      setUnitLabel('u.');
      setCategory('Otros');
      setDetail('');
    }
  }, [open, editingItem]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(quantity);
    if (!name.trim() || !qty || qty <= 0) return;
    onSave(
      {
        name: name.trim(),
        quantity: qty,
        unitLabel: unitLabel.trim() || 'u.',
        category,
        detail: detail.trim() || undefined,
      },
      editingItem?.id
    );
    onClose();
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
          <h3 className="text-[17px] font-bold">
            {editingItem ? 'Editar material manual' : 'Agregar material manual'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Nombre del material
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Viguetas pretensadas 4,20 m"
              className="h-9 w-full rounded-lg border border-[var(--border-input)] px-3 text-sm outline-none focus:border-[var(--primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Cantidad necesaria
              </label>
              <input
                type="number"
                required
                min={0.01}
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Ej: 12"
                className="num h-9 w-full rounded-lg border border-[var(--border-input)] px-3 text-sm font-medium outline-none focus:border-[var(--primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Unidad
              </label>
              <input
                type="text"
                list="manual-units-list"
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                placeholder="u., m, bolsas..."
                className="h-9 w-full rounded-lg border border-[var(--border-input)] px-3 text-sm outline-none focus:border-[var(--primary)]"
              />
              <datalist id="manual-units-list">
                {COMMON_UNITS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Categoría en la lista
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MaterialCategory)}
              className="h-9 w-full rounded-lg border border-[var(--border-input)] bg-white px-2.5 text-sm outline-none focus:border-[var(--primary)]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Detalle / nota (opcional)
            </label>
            <input
              type="text"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="Ej: Para techo galería"
              className="h-9 w-full rounded-lg border border-[var(--border-input)] px-3 text-sm outline-none focus:border-[var(--primary)]"
            />
          </div>

          <div className="mt-1 flex justify-end gap-2">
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
              {editingItem ? 'Guardar cambios' : 'Agregar a la lista'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
