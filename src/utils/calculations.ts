import { formatNumber } from './formatters';
import {
  BIG_BAG_M3,
  BRICK_CATALOG,
  CEMENT_BAG_KG,
  CONCRETE_MIXES,
  LIME_BAG_KG,
  MORTAR_PER_M3,
  PLASTER_PER_M2,
  REBAR_BAR_METERS,
} from '../data/catalog';
import {
  BeamItem,
  ColumnItem,
  ConcreteMixId,
  ConsolidatedMaterial,
  Project,
  RebarDiameter,
  RebarGroup,
  SlabItem,
  WallItem,
} from '../types/obra';

export interface WallCalculation {
  grossAreaM2: number;
  openingsAreaM2: number;
  netAreaM2: number;
  hasOpeningOverflow: boolean;
  brickName: string;
  bricksPerM2: number;
  bricksCount: number; // con desperdicio
  mortarVolumeM3: number; // con desperdicio
  cementKg: number;
  hydraulicLimeKg: number;
  aerialLimeKg: number;
  coarseSandM3: number;
  fineSandM3: number;
  waterprooferLiters: number;
}

export interface StructureCalculation {
  volumeM3: number; // con desperdicio
  cementKg: number;
  coarseSandM3: number;
  stoneM3: number;
  rebarMetersByDiameter: Partial<Record<RebarDiameter, number>>;
}

export function getBrickDimensions(wall: WallItem) {
  const catalogBrick = BRICK_CATALOG.find((b) => b.id === wall.brickId) ?? BRICK_CATALOG[1];
  if (wall.brickId === 'custom' && wall.customBrick) {
    return {
      id: 'custom',
      name: 'Ladrillo Personalizado',
      thicknessCm: Math.max(1, wall.customBrick.thicknessCm || 12),
      heightCm: Math.max(1, wall.customBrick.heightCm || 18),
      lengthCm: Math.max(1, wall.customBrick.lengthCm || 33),
    };
  }
  return {
    id: catalogBrick.id,
    name: catalogBrick.name,
    thicknessCm: catalogBrick.thicknessCm,
    heightCm: catalogBrick.heightCm,
    lengthCm: catalogBrick.lengthCm,
  };
}

export function calculateWall(wall: WallItem, wastePercent: number): WallCalculation {
  const wasteFactor = 1 + Math.max(0, wastePercent) / 100;

  const grossAreaM2 = Math.max(0, (wall.widthCm * wall.heightCm) / 10000);
  const openingsAreaM2 = wall.openings.reduce(
    (sum, op) => sum + Math.max(0, (op.widthCm * op.heightCm) / 10000),
    0
  );
  const hasOpeningOverflow = openingsAreaM2 > grossAreaM2 && grossAreaM2 > 0;
  const netAreaM2 = Math.max(0, grossAreaM2 - openingsAreaM2);

  const brick = getBrickDimensions(wall);
  const jointCm = Math.max(0, wall.jointCm);

  const cellAreaM2 = ((brick.lengthCm + jointCm) / 100) * ((brick.heightCm + jointCm) / 100);
  const bricksPerM2 = cellAreaM2 > 0 ? 1 / cellAreaM2 : 0;
  const baseBricks = netAreaM2 * bricksPerM2;
  const bricksCount = netAreaM2 > 0 ? Math.ceil(baseBricks * wasteFactor) : 0;

  // Mortero de pegado (diferencia entre volumen de muro neto y volumen ocupado por los ladrillos)
  const wallVolumeM3 = netAreaM2 * (brick.thicknessCm / 100);
  const singleBrickVolM3 =
    (brick.thicknessCm / 100) * (brick.heightCm / 100) * (brick.lengthCm / 100);
  const baseMortarVolumeM3 = Math.max(0, wallVolumeM3 - baseBricks * singleBrickVolM3);
  const mortarVolumeM3 = baseMortarVolumeM3 * wasteFactor;

  let cementKg = mortarVolumeM3 * MORTAR_PER_M3.cementKg;
  let hydraulicLimeKg = mortarVolumeM3 * MORTAR_PER_M3.hydraulicLimeKg;
  let aerialLimeKg = 0;
  let coarseSandM3 = mortarVolumeM3 * MORTAR_PER_M3.coarseSandM3;
  let fineSandM3 = 0;
  let waterprooferLiters = 0;

  // Revoques sobre área neta (aplicando desperdicio)
  const plasterArea = netAreaM2 * wasteFactor;
  const { mode, interior, exterior } = wall.plaster;

  if (mode === 'interior' || mode === 'both') {
    if (interior.grueso) {
      cementKg += plasterArea * PLASTER_PER_M2.interiorGrueso.cementKg;
      hydraulicLimeKg += plasterArea * PLASTER_PER_M2.interiorGrueso.hydraulicLimeKg;
      coarseSandM3 += plasterArea * PLASTER_PER_M2.interiorGrueso.coarseSandM3;
    }
    if (interior.fino) {
      cementKg += plasterArea * PLASTER_PER_M2.interiorFino.cementKg;
      aerialLimeKg += plasterArea * PLASTER_PER_M2.interiorFino.aerialLimeKg;
      fineSandM3 += plasterArea * PLASTER_PER_M2.interiorFino.fineSandM3;
    }
  }

  if (mode === 'exterior' || mode === 'both') {
    if (exterior.capaAisladora) {
      cementKg += plasterArea * PLASTER_PER_M2.exteriorCapaAisladora.cementKg;
      coarseSandM3 += plasterArea * PLASTER_PER_M2.exteriorCapaAisladora.coarseSandM3;
      waterprooferLiters += plasterArea * PLASTER_PER_M2.exteriorCapaAisladora.waterprooferLiters;
    }
    if (exterior.grueso) {
      cementKg += plasterArea * PLASTER_PER_M2.exteriorGrueso.cementKg;
      hydraulicLimeKg += plasterArea * PLASTER_PER_M2.exteriorGrueso.hydraulicLimeKg;
      coarseSandM3 += plasterArea * PLASTER_PER_M2.exteriorGrueso.coarseSandM3;
    }
    if (exterior.fino) {
      cementKg += plasterArea * PLASTER_PER_M2.exteriorFino.cementKg;
      aerialLimeKg += plasterArea * PLASTER_PER_M2.exteriorFino.aerialLimeKg;
      fineSandM3 += plasterArea * PLASTER_PER_M2.exteriorFino.fineSandM3;
    }
  }

  return {
    grossAreaM2,
    openingsAreaM2,
    netAreaM2,
    hasOpeningOverflow,
    brickName: brick.name,
    bricksPerM2,
    bricksCount,
    mortarVolumeM3,
    cementKg,
    hydraulicLimeKg,
    aerialLimeKg,
    coarseSandM3,
    fineSandM3,
    waterprooferLiters,
  };
}

export function getElementRebars(item: {
  rebars?: RebarGroup[];
  rebarCount?: number;
  rebarDiameter?: RebarDiameter;
}): RebarGroup[] {
  if (Array.isArray(item.rebars)) {
    return item.rebars;
  }
  const legacyCount = item.rebarCount ?? 0;
  if (legacyCount > 0) {
    return [
      {
        id: 'legacy-rebar',
        count: legacyCount,
        diameter: item.rebarDiameter ?? 10,
      },
    ];
  }
  return [];
}

function addRebarMeters(
  map: Partial<Record<RebarDiameter, number>>,
  diameter: RebarDiameter,
  meters: number
) {
  if (meters <= 0) return;
  map[diameter] = (map[diameter] ?? 0) + meters;
}

export function calculateColumn(
  col: ColumnItem,
  mixId: ConcreteMixId,
  wastePercent: number
): StructureCalculation {
  const wasteFactor = 1 + Math.max(0, wastePercent) / 100;
  const qty = Math.max(0, col.quantity);
  const baseVol =
    qty * (Math.max(0, col.widthCm) / 100) * (Math.max(0, col.depthCm) / 100) * (Math.max(0, col.heightCm) / 100);
  const volumeM3 = baseVol * wasteFactor;

  const mix = CONCRETE_MIXES[mixId];
  const rebarMetersByDiameter: Partial<Record<RebarDiameter, number>> = {};

  for (const group of getElementRebars(col)) {
    const longitudinalMeters =
      qty * Math.max(0, group.count) * (Math.max(0, col.heightCm) / 100) * wasteFactor;
    addRebarMeters(rebarMetersByDiameter, group.diameter, longitudinalMeters);
  }

  if (col.stirrupsEnabled && col.stirrupSpacingCm > 0 && col.heightCm > 0) {
    const stirrupCountPerCol = Math.floor(col.heightCm / col.stirrupSpacingCm) + 1;
    const innerW = Math.max(4, col.widthCm - 5);
    const innerD = Math.max(4, col.depthCm - 5);
    const perimeterM = (2 * (innerW + innerD) + 10) / 100;
    const stirrupMeters = qty * stirrupCountPerCol * perimeterM * wasteFactor;
    addRebarMeters(rebarMetersByDiameter, 6, stirrupMeters);
  }

  return {
    volumeM3,
    cementKg: volumeM3 * mix.cementKgPerM3,
    coarseSandM3: volumeM3 * mix.sandM3PerM3,
    stoneM3: volumeM3 * mix.stoneM3PerM3,
    rebarMetersByDiameter,
  };
}

export function calculateBeam(
  beam: BeamItem,
  mixId: ConcreteMixId,
  wastePercent: number
): StructureCalculation {
  const wasteFactor = 1 + Math.max(0, wastePercent) / 100;
  const qty = Math.max(0, beam.quantity);
  const baseVol =
    qty * (Math.max(0, beam.widthCm) / 100) * (Math.max(0, beam.heightCm) / 100) * (Math.max(0, beam.lengthCm) / 100);
  const volumeM3 = baseVol * wasteFactor;

  const mix = CONCRETE_MIXES[mixId];
  const rebarMetersByDiameter: Partial<Record<RebarDiameter, number>> = {};

  for (const group of getElementRebars(beam)) {
    const longitudinalMeters =
      qty * Math.max(0, group.count) * (Math.max(0, beam.lengthCm) / 100) * wasteFactor;
    addRebarMeters(rebarMetersByDiameter, group.diameter, longitudinalMeters);
  }

  if (beam.stirrupsEnabled && beam.stirrupSpacingCm > 0 && beam.lengthCm > 0) {
    const stirrupCountPerBeam = Math.floor(beam.lengthCm / beam.stirrupSpacingCm) + 1;
    const innerW = Math.max(4, beam.widthCm - 5);
    const innerH = Math.max(4, beam.heightCm - 5);
    const perimeterM = (2 * (innerW + innerH) + 10) / 100;
    const stirrupMeters = qty * stirrupCountPerBeam * perimeterM * wasteFactor;
    addRebarMeters(rebarMetersByDiameter, 6, stirrupMeters);
  }

  return {
    volumeM3,
    cementKg: volumeM3 * mix.cementKgPerM3,
    coarseSandM3: volumeM3 * mix.sandM3PerM3,
    stoneM3: volumeM3 * mix.stoneM3PerM3,
    rebarMetersByDiameter,
  };
}

export function calculateSlab(
  slab: SlabItem,
  mixId: ConcreteMixId,
  wastePercent: number
): StructureCalculation {
  const wasteFactor = 1 + Math.max(0, wastePercent) / 100;
  const baseVol =
    (Math.max(0, slab.widthCm) / 100) *
    (Math.max(0, slab.lengthCm) / 100) *
    (Math.max(0, slab.thicknessCm) / 100);
  const volumeM3 = baseVol * wasteFactor;

  const mix = CONCRETE_MIXES[mixId];

  return {
    volumeM3,
    cementKg: volumeM3 * mix.cementKgPerM3,
    coarseSandM3: volumeM3 * mix.sandM3PerM3,
    stoneM3: volumeM3 * mix.stoneM3PerM3,
    rebarMetersByDiameter: {},
  };
}

export interface ProjectSummary {
  walls: {
    totalNetAreaM2: number;
    bricksByKey: Record<string, { name: string; count: number }>;
    cementKg: number;
    hydraulicLimeKg: number;
    aerialLimeKg: number;
    coarseSandM3: number;
    fineSandM3: number;
    waterprooferLiters: number;
  };
  structures: {
    totalConcreteM3: number;
    onsiteConcreteM3: number;
    truckConcreteM3: number;
    cementKg: number;
    coarseSandM3: number;
    stoneM3: number;
    rebarMetersByDiameter: Partial<Record<RebarDiameter, number>>;
  };
  labor: {
    masonryM2: number;
    plasterM2: number;
    waterproofingM2: number;
    beamM2: number;
    beamLinearM: number;
    slabM2: number;
  };
  consolidated: ConsolidatedMaterial[];
}

export function calculateProjectSummary(project: Project): ProjectSummary {
  const { wastePercent, concreteMix } = project.settings;

  let wallsNetArea = 0;
  let plasterM2 = 0;
  let waterproofingM2 = 0;
  let wallsCementKg = 0;
  let wallsHydraulicLimeKg = 0;
  let wallsAerialLimeKg = 0;
  let wallsCoarseSandM3 = 0;
  let wallsFineSandM3 = 0;
  let wallsWaterprooferL = 0;
  const bricksByKey: Record<string, { name: string; count: number }> = {};

  for (const wall of project.walls) {
    const res = calculateWall(wall, wastePercent);
    wallsNetArea += res.netAreaM2;
    const { mode, interior, exterior } = wall.plaster;
    if ((mode === 'interior' || mode === 'both') && (interior.grueso || interior.fino)) {
      plasterM2 += res.netAreaM2;
    }
    if ((mode === 'exterior' || mode === 'both') && (exterior.grueso || exterior.fino)) {
      plasterM2 += res.netAreaM2;
    }
    if ((mode === 'exterior' || mode === 'both') && exterior.capaAisladora) {
      waterproofingM2 += res.netAreaM2;
    }
    wallsCementKg += res.cementKg;
    wallsHydraulicLimeKg += res.hydraulicLimeKg;
    wallsAerialLimeKg += res.aerialLimeKg;
    wallsCoarseSandM3 += res.coarseSandM3;
    wallsFineSandM3 += res.fineSandM3;
    wallsWaterprooferL += res.waterprooferLiters;

    if (res.bricksCount > 0) {
      const brickKey =
        wall.brickId === 'custom' && wall.customBrick
          ? `brick_custom_${wall.customBrick.thicknessCm}x${wall.customBrick.heightCm}x${wall.customBrick.lengthCm}`
          : `brick_${wall.brickId}`;
      const existing = bricksByKey[brickKey];
      bricksByKey[brickKey] = {
        name: res.brickName,
        count: (existing?.count ?? 0) + res.bricksCount,
      };
    }
  }

  let onsiteConcreteM3 = 0;
  let truckConcreteM3 = 0;
  let structCementKg = 0;
  let structSandM3 = 0;
  let structStoneM3 = 0;
  const rebarMetersByDiameter: Partial<Record<RebarDiameter, number>> = {};

  const mergeStruct = (s: StructureCalculation, source: 'onsite' | 'truck' = 'onsite') => {
    if (source === 'truck') {
      truckConcreteM3 += s.volumeM3;
    } else {
      onsiteConcreteM3 += s.volumeM3;
      structCementKg += s.cementKg;
      structSandM3 += s.coarseSandM3;
      structStoneM3 += s.stoneM3;
    }
    for (const [dStr, m] of Object.entries(s.rebarMetersByDiameter)) {
      const d = Number(dStr) as RebarDiameter;
      addRebarMeters(rebarMetersByDiameter, d, m ?? 0);
    }
  };

  project.columns.forEach((c) =>
    mergeStruct(calculateColumn(c, concreteMix, wastePercent), c.concreteSource ?? 'onsite')
  );
  project.beams.forEach((b) =>
    mergeStruct(calculateBeam(b, concreteMix, wastePercent), b.concreteSource ?? 'onsite')
  );
  project.slabs.forEach((s) =>
    mergeStruct(calculateSlab(s, concreteMix, wastePercent), s.concreteSource ?? 'onsite')
  );

  const beamM2 = project.beams.reduce(
    (sum, b) =>
      sum + Math.max(0, b.quantity) * (Math.max(0, b.lengthCm) / 100) * (Math.max(0, b.heightCm) / 100),
    0
  );
  const beamLinearM = project.beams.reduce(
    (sum, b) => sum + Math.max(0, b.quantity) * (Math.max(0, b.lengthCm) / 100),
    0
  );
  const slabM2 = project.slabs.reduce(
    (sum, s) => sum + (Math.max(0, s.widthCm) / 100) * (Math.max(0, s.lengthCm) / 100),
    0
  );

  const consolidated: ConsolidatedMaterial[] = [];

  for (const [key, info] of Object.entries(bricksByKey)) {
    consolidated.push({
      key,
      category: 'Ladrillos',
      name: info.name,
      unitLabel: 'u.',
      neededPurchaseQty: info.count,
    });
  }

  const totalCementKg = wallsCementKg + structCementKg;
  if (totalCementKg > 0) {
    consolidated.push({
      key: 'cement_25kg',
      category: 'Cemento, Cal y Aditivos',
      name: 'Cemento Portland',
      unitLabel: 'bolsas',
      neededPurchaseQty: Math.ceil(totalCementKg / CEMENT_BAG_KG),
      rawExactText: `${Math.round(totalCementKg)} kg totales`,
      detail: 'bolsas de 25 kg',
    });
  }

  if (wallsHydraulicLimeKg > 0) {
    consolidated.push({
      key: 'hydraulic_lime_30kg',
      category: 'Cemento, Cal y Aditivos',
      name: 'Cal Hidráulica',
      unitLabel: 'bolsas',
      neededPurchaseQty: Math.ceil(wallsHydraulicLimeKg / LIME_BAG_KG),
      rawExactText: `${Math.round(wallsHydraulicLimeKg)} kg totales`,
      detail: 'bolsas de 30 kg',
    });
  }

  if (wallsAerialLimeKg > 0) {
    consolidated.push({
      key: 'aerial_lime_30kg',
      category: 'Cemento, Cal y Aditivos',
      name: 'Cal Aérea',
      unitLabel: 'bolsas',
      neededPurchaseQty: Math.ceil(wallsAerialLimeKg / LIME_BAG_KG),
      rawExactText: `${Math.round(wallsAerialLimeKg)} kg totales`,
      detail: 'bolsas de 30 kg',
    });
  }

  if (wallsWaterprooferL > 0) {
    consolidated.push({
      key: 'waterproofer_l',
      category: 'Cemento, Cal y Aditivos',
      name: 'Aditivo para capa aisladora',
      unitLabel: 'L',
      neededPurchaseQty: Math.ceil(wallsWaterprooferL),
      rawExactText: `${formatNumber(wallsWaterprooferL, 1)} L exactos`,
    });
  }

  const totalCoarseSandM3 = wallsCoarseSandM3 + structSandM3;
  if (totalCoarseSandM3 > 0) {
    consolidated.push({
      key: 'coarse_sand_m3',
      category: 'Áridos',
      name: 'Arena gruesa / mediana',
      unitLabel: 'bolsones',
      neededPurchaseQty: Math.ceil(totalCoarseSandM3 / BIG_BAG_M3),
      rawExactText: `${formatNumber(totalCoarseSandM3)} m³`,
      detail: 'bolsones de 1 m³',
    });
  }

  if (wallsFineSandM3 > 0) {
    consolidated.push({
      key: 'fine_sand_m3',
      category: 'Áridos',
      name: 'Arena fina',
      unitLabel: 'bolsones',
      neededPurchaseQty: Math.ceil(wallsFineSandM3 / BIG_BAG_M3),
      rawExactText: `${formatNumber(wallsFineSandM3)} m³`,
      detail: 'bolsones de 1 m³',
    });
  }

  if (structStoneM3 > 0) {
    consolidated.push({
      key: 'stone_m3',
      category: 'Áridos',
      name: 'Piedra partida',
      unitLabel: 'bolsones',
      neededPurchaseQty: Math.ceil(structStoneM3 / BIG_BAG_M3),
      rawExactText: `${formatNumber(structStoneM3)} m³`,
      detail: 'bolsones de 1 m³',
    });
  }

  if (truckConcreteM3 > 0) {
    const roundedTruckM3 = Math.round(truckConcreteM3 * 100) / 100;
    consolidated.push({
      key: 'ready_mix_m3',
      category: 'Hormigón elaborado',
      name: 'Hormigón elaborado (camión)',
      unitLabel: 'm³',
      neededPurchaseQty: roundedTruckM3,
      detail: 'Pedido a hormigonera',
    });
  }

  const sortedDiameters = Object.keys(rebarMetersByDiameter)
    .map(Number)
    .sort((a, b) => a - b) as RebarDiameter[];

  for (const d of sortedDiameters) {
    const meters = rebarMetersByDiameter[d] ?? 0;
    if (meters > 0) {
      consolidated.push({
        key: `rebar_${d}mm`,
        category: 'Hierros',
        name: `Hierro Ø ${d} mm`,
        unitLabel: 'barras',
        neededPurchaseQty: Math.ceil(meters / REBAR_BAR_METERS),
        rawExactText: `${formatNumber(meters, 1)} m lineales`,
        detail: 'barras de 12 m',
      });
    }
  }

  for (const manual of project.manualMaterials ?? []) {
    if (manual.quantity > 0 && manual.name.trim()) {
      consolidated.push({
        key: `manual_${manual.id}`,
        category: manual.category || 'Otros',
        name: manual.name.trim(),
        unitLabel: manual.unitLabel.trim() || 'u.',
        neededPurchaseQty: manual.quantity,
        detail: manual.detail?.trim() || undefined,
        isManual: true,
        manualId: manual.id,
      });
    }
  }

  return {
    walls: {
      totalNetAreaM2: wallsNetArea,
      bricksByKey,
      cementKg: wallsCementKg,
      hydraulicLimeKg: wallsHydraulicLimeKg,
      aerialLimeKg: wallsAerialLimeKg,
      coarseSandM3: wallsCoarseSandM3,
      fineSandM3: wallsFineSandM3,
      waterprooferLiters: wallsWaterprooferL,
    },
    structures: {
      totalConcreteM3: onsiteConcreteM3 + truckConcreteM3,
      onsiteConcreteM3,
      truckConcreteM3,
      cementKg: structCementKg,
      coarseSandM3: structSandM3,
      stoneM3: structStoneM3,
      rebarMetersByDiameter,
    },
    labor: {
      masonryM2: wallsNetArea,
      plasterM2,
      waterproofingM2,
      beamM2,
      beamLinearM,
      slabM2,
    },
    consolidated,
  };
}

export function getPurchasedByMaterial(project: Project): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const ticket of project.purchases) {
    for (const item of ticket.items) {
      if (item.quantity > 0) {
        totals[item.materialKey] = (totals[item.materialKey] ?? 0) + item.quantity;
      }
    }
  }
  return totals;
}
