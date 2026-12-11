import { describe, expect, it } from 'vitest';
import {
  calculateBeam,
  calculateColumn,
  calculateProjectSummary,
  calculateSlab,
  calculateWall,
  getPurchasedByMaterial,
} from './calculations';
import { Project, WallItem } from '../types/obra';

const baseWall: WallItem = {
  id: 'w1',
  alias: 'Pared Living',
  widthCm: 450,
  heightCm: 280,
  openings: [{ id: 'op1', alias: 'Ventana', widthCm: 200, heightCm: 210 }],
  brickId: 'hueco_12',
  jointCm: 2,
  plaster: {
    mode: 'none',
    interior: { grueso: true, fino: false },
    exterior: { capaAisladora: true, grueso: true, fino: false },
  },
};

describe('Cálculo de paredes, aberturas, ladrillos y mortero', () => {
  it('descuenta aberturas correctamente en cm -> m²', () => {
    const res = calculateWall(baseWall, 0);
    expect(res.grossAreaM2).toBeCloseTo(12.6, 4);
    expect(res.openingsAreaM2).toBeCloseTo(4.2, 4);
    expect(res.netAreaM2).toBeCloseTo(8.4, 4);
    expect(res.hasOpeningOverflow).toBe(false);
  });

  it('limita el área neta a 0 si las aberturas superan el área bruta', () => {
    const wallOverflow: WallItem = {
      ...baseWall,
      widthCm: 200,
      heightCm: 200,
      openings: [{ id: 'op1', alias: 'Portón', widthCm: 300, heightCm: 200 }],
    };
    const res = calculateWall(wallOverflow, 10);
    expect(res.netAreaM2).toBe(0);
    expect(res.hasOpeningOverflow).toBe(true);
    expect(res.bricksCount).toBe(0);
    expect(res.cementKg).toBe(0);
  });

  it('calcula ladrillos hueco 12 con junta de 2 cm y desperdicio del 10%', () => {
    // Cara: 33x18 cm + junta 2 cm -> 0.35 x 0.20 = 0.07 m²/u -> 14.2857 u/m²
    // 8.40 m² * 14.2857 = 120 ladrillos base -> * 1.10 = 132 ladrillos
    const res = calculateWall(baseWall, 10);
    expect(res.bricksPerM2).toBeCloseTo(1 / 0.07, 4);
    expect(res.bricksCount).toBe(132);
    expect(res.mortarVolumeM3).toBeGreaterThan(0.15);
    expect(res.cementKg).toBeGreaterThan(0);
    expect(res.hydraulicLimeKg).toBeGreaterThan(0);
    expect(res.coarseSandM3).toBeGreaterThan(0);
  });

  it('suma revoque interior y exterior según checkboxes seleccionados', () => {
    const wallWithPlaster: WallItem = {
      ...baseWall,
      openings: [],
      widthCm: 100,
      heightCm: 100, // 1 m² neto
      plaster: {
        mode: 'both',
        interior: { grueso: true, fino: true },
        exterior: { capaAisladora: true, grueso: true, fino: true },
      },
    };
    const withoutPlaster = calculateWall({ ...wallWithPlaster, plaster: { ...wallWithPlaster.plaster, mode: 'none' } }, 0);
    const withPlaster = calculateWall(wallWithPlaster, 0);

    // Cemento extra por revoques en 1 m²: 2.4 + 0.4 + 2.6 + 2.4 + 0.8 = 8.6 kg
    expect(withPlaster.cementKg - withoutPlaster.cementKg).toBeCloseTo(8.6, 4);
    // Cal hidráulica extra: 4.3 + 3.6 = 7.9 kg
    expect(withPlaster.hydraulicLimeKg - withoutPlaster.hydraulicLimeKg).toBeCloseTo(7.9, 4);
    // Cal aérea: 1.7 + 1.5 = 3.2 kg
    expect(withPlaster.aerialLimeKg).toBeCloseTo(3.2, 4);
    // Aditivo aislante: 0.15 L
    expect(withPlaster.waterprooferLiters).toBeCloseTo(0.15, 4);
  });
});

describe('Cálculo de columnas, vigas y losas en cm', () => {
  it('calcula volumen de columnas, cemento, arena, piedra, hierros y estribos', () => {
    const res = calculateColumn(
      {
        id: 'c1',
        alias: 'Columna galería',
        quantity: 4,
        widthCm: 20,
        depthCm: 20,
        heightCm: 300,
        rebarCount: 4,
        rebarDiameter: 12,
        stirrupsEnabled: true,
        stirrupSpacingCm: 20,
      },
      '1:2:3',
      0
    );
    // 4 * 0.20 * 0.20 * 3.00 = 0.48 m³
    expect(res.volumeM3).toBeCloseTo(0.48, 4);
    expect(res.cementKg).toBeCloseTo(0.48 * 368, 4);
    expect(res.coarseSandM3).toBeCloseTo(0.48 * 0.53, 4);
    expect(res.stoneM3).toBeCloseTo(0.48 * 0.79, 4);
    // 4 cols * 4 hierros * 3 m = 48 m
    expect(res.rebarMetersByDiameter[12]).toBeCloseTo(48, 4);
    // Estribos: floor(300/20)+1 = 16 por col -> 64 estribos. Perímetro (2*(15+15)+10)/100 = 0.70 m -> 44.8 m
    expect(res.rebarMetersByDiameter[6]).toBeCloseTo(44.8, 4);
  });

  it('calcula volumen de vigas y losas con mezcla 1:3:3', () => {
    const beamRes = calculateBeam(
      {
        id: 'b1',
        alias: 'Viga',
        quantity: 2,
        widthCm: 20,
        heightCm: 30,
        lengthCm: 500,
        rebarCount: 4,
        rebarDiameter: 10,
        stirrupsEnabled: false,
        stirrupSpacingCm: 20,
      },
      '1:3:3',
      0
    );
    // 2 * 0.20 * 0.30 * 5.00 = 0.60 m³
    expect(beamRes.volumeM3).toBeCloseTo(0.6, 4);
    expect(beamRes.cementKg).toBeCloseTo(0.6 * 310, 4);

    const slabRes = calculateSlab(
      { id: 's1', alias: 'Losa', widthCm: 400, lengthCm: 500, thicknessCm: 10 },
      '1:3:3',
      10
    );
    // Base: 4 * 5 * 0.10 = 2.00 m³ -> +10% = 2.20 m³
    expect(slabRes.volumeM3).toBeCloseTo(2.2, 4);
  });

  it('calcula viga con múltiples diámetros (2 Ø 8 + 2 Ø 10) y estribos cada 15 cm', () => {
    const res = calculateBeam(
      {
        id: 'b2',
        alias: 'Viga mixta',
        quantity: 1,
        widthCm: 20,
        heightCm: 30,
        lengthCm: 300,
        rebars: [
          { id: 'r1', count: 2, diameter: 8 },
          { id: 'r2', count: 2, diameter: 10 },
        ],
        stirrupsEnabled: true,
        stirrupSpacingCm: 15,
      },
      '1:2:3',
      0
    );
    // 2 hierros * 3 m = 6 m de Ø 8; 2 hierros * 3 m = 6 m de Ø 10
    expect(res.rebarMetersByDiameter[8]).toBeCloseTo(6, 4);
    expect(res.rebarMetersByDiameter[10]).toBeCloseTo(6, 4);
    // Estribos: floor(300/15)+1 = 21. Perímetro (2*(15+25)+10)/100 = 0.90 m -> 21 * 0.90 = 18.9 m
    expect(res.rebarMetersByDiameter[6]).toBeCloseTo(18.9, 4);
  });
});

describe('Consolidado de proyecto y compras acumulativas en cuotas', () => {
  it('consolida bolsas de 25kg/30kg, bolsones de 1 m³ y suma tickets de compra', () => {
    const project: Project = {
      id: 'p1',
      name: 'Test',
      updatedAt: '',
      settings: { wastePercent: 10, concreteMix: '1:2:3' },
      walls: [baseWall],
      columns: [],
      beams: [],
      slabs: [{ id: 's1', alias: 'Losa', widthCm: 400, lengthCm: 500, thicknessCm: 10 }],
      purchases: [
        { id: 't1', date: '2026-12-03', note: 'Cuota 1', items: [{ materialKey: 'brick_hueco_12', quantity: 100 }] },
        { id: 't2', date: '2026-12-04', note: 'Cuota 2', items: [{ materialKey: 'brick_hueco_12', quantity: 32 }] },
      ],
      prices: {},
    };

    const summary = calculateProjectSummary(project);
    const brickItem = summary.consolidated.find((m) => m.key === 'brick_hueco_12');
    expect(brickItem?.neededPurchaseQty).toBe(132);

    const bought = getPurchasedByMaterial(project);
    expect(bought['brick_hueco_12']).toBe(132);
  });

  it('separa hormigón en obra de camión hormigonero en el resumen y lista de compras', () => {
    const project: Project = {
      id: 'p2',
      name: 'Mixto',
      updatedAt: '',
      settings: { wastePercent: 0, concreteMix: '1:2:3' },
      walls: [],
      columns: [
        {
          id: 'c1',
          alias: 'Columna en obra',
          quantity: 1,
          widthCm: 20,
          depthCm: 20,
          heightCm: 250, // 0.10 m³
          rebars: [{ id: 'r1', count: 4, diameter: 12 }],
          stirrupsEnabled: false,
          stirrupSpacingCm: 20,
          concreteSource: 'onsite',
        },
      ],
      beams: [],
      slabs: [
        {
          id: 's1',
          alias: 'Losa con camión',
          widthCm: 400,
          lengthCm: 500,
          thicknessCm: 10, // 2.00 m³
          concreteSource: 'truck',
        },
      ],
      purchases: [],
      prices: {},
    };

    const summary = calculateProjectSummary(project);
    expect(summary.structures.onsiteConcreteM3).toBeCloseTo(0.1, 4);
    expect(summary.structures.truckConcreteM3).toBeCloseTo(2.0, 4);
    expect(summary.structures.cementKg).toBeCloseTo(36.8, 4); // solo de la columna en obra

    const readyMix = summary.consolidated.find((m) => m.key === 'ready_mix_m3');
    expect(readyMix?.neededPurchaseQty).toBe(2);
    expect(readyMix?.unitLabel).toBe('m³');
    // Los hierros de la columna siguen estando
    expect(summary.consolidated.find((m) => m.key === 'rebar_12mm')?.neededPurchaseQty).toBe(1);
  });

  it('incluye materiales manuales en el consolidado y permite seguimiento de compras', () => {
    const project: Project = {
      id: 'p3',
      name: 'Con manuales',
      updatedAt: '',
      settings: { wastePercent: 10, concreteMix: '1:2:3' },
      walls: [],
      columns: [],
      beams: [],
      slabs: [],
      manualMaterials: [
        {
          id: 'v1',
          name: 'Viguetas pretensadas 4,20 m',
          category: 'Otros',
          unitLabel: 'u.',
          quantity: 14,
          detail: 'Techo galería',
        },
      ],
      purchases: [
        {
          id: 't1',
          date: '2026-12-07',
          note: 'Seña',
          items: [{ materialKey: 'manual_v1', quantity: 6 }],
        },
      ],
      prices: {},
    };

    const summary = calculateProjectSummary(project);
    const manualItem = summary.consolidated.find((m) => m.key === 'manual_v1');
    expect(manualItem).toBeDefined();
    expect(manualItem?.neededPurchaseQty).toBe(14);
    expect(manualItem?.isManual).toBe(true);

    const bought = getPurchasedByMaterial(project);
    expect(bought['manual_v1']).toBe(6);
  });

  it('calcula los m² de mano de obra (paredes, revoques, capa aisladora, vigas y losas)', () => {
    const project: Project = {
      id: 'p4',
      name: 'Mano de obra',
      updatedAt: '',
      settings: { wastePercent: 10, concreteMix: '1:2:3' },
      walls: [
        {
          ...baseWall,
          // 8.40 m² netos, ambos lados con grueso + capa aisladora exterior
          plaster: {
            mode: 'both',
            interior: { grueso: true, fino: false },
            exterior: { capaAisladora: true, grueso: true, fino: false },
          },
        },
      ],
      columns: [],
      beams: [
        {
          id: 'b1',
          alias: 'Viga encadenado',
          quantity: 2,
          widthCm: 20,
          heightCm: 30,
          lengthCm: 500, // 2 * 5m = 10 m lineales; 2 * 5m * 0.30m = 3.0 m²
          rebars: [],
          stirrupsEnabled: false,
          stirrupSpacingCm: 20,
        },
      ],
      slabs: [
        {
          id: 's1',
          alias: 'Losa',
          widthCm: 400,
          lengthCm: 300, // 12 m²
          thicknessCm: 12,
        },
      ],
      purchases: [],
      prices: {},
    };

    const summary = calculateProjectSummary(project);
    expect(summary.labor.masonryM2).toBeCloseTo(8.4, 4);
    expect(summary.labor.plasterM2).toBeCloseTo(16.8, 4); // 2 caras
    expect(summary.labor.waterproofingM2).toBeCloseTo(8.4, 4); // exterior
    expect(summary.labor.beamM2).toBeCloseTo(3.0, 4);
    expect(summary.labor.beamLinearM).toBeCloseTo(10, 4);
    expect(summary.labor.slabM2).toBeCloseTo(12, 4);
  });
});
