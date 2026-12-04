import { X } from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function GuideModal({ open, onClose }: GuideModalProps) {
  if (!open) return null;

  const guides = [
    {
      title: 'Mortero de pegado y Revoque grueso',
      desc: '¼ balde cemento + 1 balde cal hidráulica + 3 baldes arena gruesa.',
    },
    {
      title: 'Capa aisladora',
      desc: '1 balde cemento + 3 baldes arena mediana + agua con aditivo (1:10).',
    },
    {
      title: 'Revoque fino',
      desc: '1 balde cal aérea + 3 arena fina (+ ⅛ cemento interior / ½ exterior).',
    },
    {
      title: 'Hormigón (1:2:3 Estructural / 1:3:3 Estándar)',
      desc: '1 balde cemento + 2 (o 3) baldes arena + 3 baldes piedra partida.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[17px] font-bold">Guía rápida en baldes de albañil</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {guides.map((g) => (
            <div
              key={g.title}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-[13px]"
            >
              <strong className="mb-0.5 block text-[var(--primary)]">{g.title}</strong>
              <span className="text-[var(--text)]">{g.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
