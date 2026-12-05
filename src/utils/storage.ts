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

function normalizeProject(raw: Partial<Project>): Project {
  if (!raw || typeof raw.name !== 'string' || !Array.isArray(raw.walls)) {
    throw new Error('Proyecto inválido en el respaldo JSON');
  }
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : crypto.randomUUID(),
    name: raw.name,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    settings: {
      wastePercent:
        typeof raw.settings?.wastePercent === 'number' ? raw.settings.wastePercent : 10,
      concreteMix: raw.settings?.concreteMix === '1:3:3' ? '1:3:3' : '1:2:3',
    },
    walls: raw.walls,
    columns: Array.isArray(raw.columns) ? raw.columns : [],
    beams: Array.isArray(raw.beams) ? raw.beams : [],
    slabs: Array.isArray(raw.slabs) ? raw.slabs : [],
    purchases: Array.isArray(raw.purchases) ? raw.purchases : [],
    prices: raw.prices && typeof raw.prices === 'object' ? raw.prices : {},
  };
}

export function serializeFullBackup(state: AppState): string {
  return JSON.stringify(
    {
      app: 'obracalc',
      version: 1,
      exportedAt: new Date().toISOString(),
      activeProjectId: state.activeProjectId,
      projects: state.projects,
    },
    null,
    2
  );
}

export function serializeProjectBackup(project: Project): string {
  return JSON.stringify(
    {
      app: 'obracalc',
      version: 1,
      exportedAt: new Date().toISOString(),
      project,
    },
    null,
    2
  );
}

export type ParsedBackup =
  | { kind: 'full'; state: AppState }
  | { kind: 'single'; project: Project };

export function parseBackupJson(jsonText: string): ParsedBackup {
  const parsed = JSON.parse(jsonText) as {
    activeProjectId?: string;
    projects?: Partial<Project>[];
    project?: Partial<Project>;
    name?: string;
    walls?: unknown;
  };

  if (parsed && Array.isArray(parsed.projects) && parsed.projects.length > 0) {
    const projects = parsed.projects.map(normalizeProject);
    const activeExists = projects.some((p) => p.id === parsed.activeProjectId);
    return {
      kind: 'full',
      state: {
        activeProjectId: activeExists ? parsed.activeProjectId! : projects[0].id,
        projects,
      },
    };
  }

  if (parsed && parsed.project) {
    return {
      kind: 'single',
      project: normalizeProject(parsed.project),
    };
  }

  if (parsed && typeof parsed.name === 'string' && Array.isArray(parsed.walls)) {
    return {
      kind: 'single',
      project: normalizeProject(parsed as Partial<Project>),
    };
  }

  throw new Error('El archivo no es un respaldo válido de ObraCalc.');
}
