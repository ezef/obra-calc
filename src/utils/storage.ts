import { AppState, Project } from '../types/obra';

const STORAGE_KEY = 'obracalc_proyectos_v1';

export function createDefaultProject(name = 'Obra Principal'): Project {
  return {
    id: crypto.randomUUID(),
    name,
    updatedAt: new Date().toISOString(),
    settings: {
      wastePercent: 10,
      concreteMix: '1:2:3',
    },
    walls: [
      {
        id: crypto.randomUUID(),
        alias: 'Pared Living Norte',
        widthCm: 450,
        heightCm: 280,
        openings: [
          {
            id: crypto.randomUUID(),
            alias: 'Ventana balcón',
            widthCm: 200,
            heightCm: 210,
          },
        ],
        brickId: 'hueco_12',
        jointCm: 2,
        plaster: {
          mode: 'both',
          interior: { grueso: true, fino: false },
          exterior: { capaAisladora: true, grueso: true, fino: false },
        },
      },
    ],
    columns: [
      {
        id: crypto.randomUUID(),
        alias: 'Columnas galería',
        quantity: 4,
        widthCm: 20,
        depthCm: 20,
        heightCm: 300,
        rebarCount: 4,
        rebarDiameter: 12,
        stirrupsEnabled: true,
        stirrupSpacingCm: 18,
      },
    ],
    beams: [],
    slabs: [],
    purchases: [],
    prices: {},
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.projects) && parsed.projects.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback al proyecto inicial si localStorage falla o está corrupto
  }
  const initial = createDefaultProject('Mi Primera Obra');
  return {
    activeProjectId: initial.id,
    projects: [initial],
  };
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar error de cuota si el navegador restringe almacenamiento
  }
}
