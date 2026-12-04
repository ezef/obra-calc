import { ConsolidatedMaterial, Project } from '../types/obra';
import { getPurchasedByMaterial } from './calculations';

export function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCurrency(value: number): string {
  return value.toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });
}

export function buildWhatsAppList(
  project: Project,
  materials: ConsolidatedMaterial[],
  onlyRemaining: boolean
): string {
  const purchased = getPurchasedByMaterial(project);
  const lines: string[] = [];

  lines.push(`*Lista de materiales — ${project.name}*`);
  lines.push(`(Desperdicio: ${project.settings.wastePercent}% · Hormigón: ${project.settings.concreteMix})`);
  lines.push('');

  for (const mat of materials) {
    const bought = purchased[mat.key] ?? 0;
    const qty = onlyRemaining ? Math.max(0, mat.neededPurchaseQty - bought) : mat.neededPurchaseQty;
    if (qty <= 0) continue;

    const detailPart = mat.detail ? ` (${mat.detail})` : '';
    const rawPart = !onlyRemaining && mat.rawExactText ? ` [${mat.rawExactText}]` : '';
    lines.push(`• ${mat.name}${detailPart}: *${qty} ${mat.unitLabel}*${rawPart}`);
  }

  if (lines.length === 3) {
    lines.push('¡Todo comprado!');
  }

  return lines.join('\n');
}
