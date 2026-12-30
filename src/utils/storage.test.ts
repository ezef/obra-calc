import { describe, expect, it } from 'vitest';
import {
  createDefaultProject,
  parseBackupJson,
  serializeFullBackup,
  serializeProjectBackup,
} from './storage';
import { AppState } from '../types/obra';

describe('Exportación e importación de respaldos JSON', () => {
  it('exporta y reimporta un respaldo completo con todas las obras, compras y precios', () => {
    const p1 = createDefaultProject('Quincho');
    p1.purchases.push({
      id: 't1',
      date: '2026-12-05',
      note: 'Corralón Norte',
      items: [{ materialKey: 'brick_hueco_12', quantity: 50 }],
    });
    p1.prices['brick_hueco_12'] = 1000;

    const p2 = createDefaultProject('Casa Lote 4');
    const state: AppState = {
      activeProjectId: p2.id,
      projects: [p1, p2],
    };

    const json = serializeFullBackup(state);
    const parsed = parseBackupJson(json);

    expect(parsed.kind).toBe('full');
    if (parsed.kind === 'full') {
      expect(parsed.state.projects).toHaveLength(2);
      expect(parsed.state.activeProjectId).toBe(p2.id);
      expect(parsed.state.projects[0].purchases).toHaveLength(1);
      expect(parsed.state.projects[0].prices['brick_hueco_12']).toBe(1000);
    }
  });

  it('exporta y reimporta una obra individual', () => {
    const p1 = createDefaultProject('Obra Sola');
    const json = serializeProjectBackup(p1);
    const parsed = parseBackupJson(json);

    expect(parsed.kind).toBe('single');
    if (parsed.kind === 'single') {
      expect(parsed.project.name).toBe('Obra Sola');
      expect(parsed.project.walls.length).toBeGreaterThan(0);
    }
  });

  it('lanza error ante JSON inválido o estructura incompatible', () => {
    expect(() => parseBackupJson('{"foo": "bar"}')).toThrow();
    expect(() => parseBackupJson('no es json')).toThrow();
  });

  it('migra columnas y vigas legacy (rebarCount/rebarDiameter) a rebars[] sin perder datos', () => {
    const legacyJson = JSON.stringify({
      name: 'Obra Legacy',
      walls: [],
      columns: [
        {
          id: 'c1',
          alias: 'Col vieja',
          quantity: 2,
          widthCm: 20,
          depthCm: 20,
          heightCm: 280,
          rebarCount: 4,
          rebarDiameter: 12,
          stirrupsEnabled: true,
          stirrupSpacingCm: 20,
        },
      ],
      beams: [
        {
          id: 'b1',
          alias: 'Viga vieja',
          quantity: 1,
          widthCm: 20,
          heightCm: 30,
          lengthCm: 400,
          rebarCount: 4,
          rebarDiameter: 10,
          stirrupsEnabled: false,
          stirrupSpacingCm: 20,
        },
      ],
    });

    const parsed = parseBackupJson(legacyJson);
    expect(parsed.kind).toBe('single');
    if (parsed.kind === 'single') {
      expect(parsed.project.columns[0].rebars).toHaveLength(1);
      expect(parsed.project.columns[0].rebars?.[0]).toMatchObject({ count: 4, diameter: 12 });
      expect(parsed.project.beams[0].rebars).toHaveLength(1);
      expect(parsed.project.beams[0].rebars?.[0]).toMatchObject({ count: 4, diameter: 10 });
      expect(parsed.project.manualMaterials).toEqual([]);
      expect(parsed.project.laborPrices).toEqual({});
      expect(parsed.project.laborAreaOverrides).toEqual({});
      expect(parsed.project.manualLaborItems).toEqual([]);
      expect(parsed.project.laborPayments).toEqual([]);
    }
  });

  it('conserva concreteSource (truck/onsite) en columnas, vigas y losas al serializar y parsear', () => {
    const project = createDefaultProject('Con camión');
    project.columns[0].concreteSource = 'truck';
    project.beams.push({
      id: 'b-truck',
      alias: 'Viga camión',
      quantity: 1,
      widthCm: 20,
      heightCm: 30,
      lengthCm: 400,
      rebars: [{ id: 'r1', count: 4, diameter: 10 }],
      stirrupsEnabled: true,
      stirrupSpacingCm: 15,
      concreteSource: 'truck',
    });

    const parsed = parseBackupJson(serializeProjectBackup(project));
    expect(parsed.kind).toBe('single');
    if (parsed.kind === 'single') {
      expect(parsed.project.columns[0].concreteSource).toBe('truck');
      expect(parsed.project.beams[0].concreteSource).toBe('truck');
    }
  });
});
