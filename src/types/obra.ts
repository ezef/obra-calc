export type ConcreteMixId = '1:2:3' | '1:3:3';

export type ConcreteSource = 'onsite' | 'truck';

export type RebarDiameter = 6 | 8 | 10 | 12 | 16 | 20;

export type PlasterSideMode = 'both' | 'interior' | 'exterior' | 'none';

export interface BrickType {
  id: string;
  name: string;
  thicknessCm: number;
  heightCm: number;
  lengthCm: number;
  defaultJointCm: number;
  note?: string;
}

export interface Opening {
  id: string;
  alias: string;
  widthCm: number;
  heightCm: number;
}

export interface PlasterConfig {
  mode: PlasterSideMode;
  interior: {
    grueso: boolean;
    fino: boolean;
  };
  exterior: {
    capaAisladora: boolean;
    grueso: boolean;
    fino: boolean;
  };
}

export interface WallItem {
  id: string;
  alias: string;
  widthCm: number;
  heightCm: number;
  openings: Opening[];
  brickId: string;
  customBrick?: {
    thicknessCm: number;
    heightCm: number;
    lengthCm: number;
  };
  jointCm: number;
  plaster: PlasterConfig;
}

export interface RebarGroup {
  id: string;
  count: number;
  diameter: RebarDiameter;
}

export interface ColumnItem {
  id: string;
  alias: string;
  quantity: number;
  widthCm: number;
  depthCm: number;
  heightCm: number;
  rebars?: RebarGroup[];
  /** @deprecated Campos legacy conservados para retrocompatibilidad */
  rebarCount?: number;
  /** @deprecated Campos legacy conservados para retrocompatibilidad */
  rebarDiameter?: RebarDiameter;
  stirrupsEnabled: boolean;
  stirrupSpacingCm: number;
  concreteSource?: ConcreteSource;
}

export interface BeamItem {
  id: string;
  alias: string;
  quantity: number;
  widthCm: number;
  heightCm: number;
  lengthCm: number;
  rebars?: RebarGroup[];
  /** @deprecated Campos legacy conservados para retrocompatibilidad */
  rebarCount?: number;
  /** @deprecated Campos legacy conservados para retrocompatibilidad */
  rebarDiameter?: RebarDiameter;
  stirrupsEnabled: boolean;
  stirrupSpacingCm: number;
  concreteSource?: ConcreteSource;
}

export interface SlabItem {
  id: string;
  alias: string;
  widthCm: number;
  lengthCm: number;
  thicknessCm: number;
  concreteSource?: ConcreteSource;
}

export interface PurchaseTicketItem {
  materialKey: string;
  quantity: number;
}

export interface PurchaseTicket {
  id: string;
  date: string;
  note: string;
  items: PurchaseTicketItem[];
}

export interface ProjectSettings {
  wastePercent: number;
  concreteMix: ConcreteMixId;
}

export interface ManualMaterialItem {
  id: string;
  name: string;
  category: MaterialCategory;
  unitLabel: string;
  quantity: number;
  detail?: string;
}

export interface ManualLaborItem {
  id: string;
  name: string;
  quantity: number;
  unitLabel: string;
  unitPrice: number;
}

export interface LaborPayment {
  id: string;
  date: string;
  amount: number;
  note: string;
}

export interface Project {
  id: string;
  name: string;
  updatedAt: string;
  settings: ProjectSettings;
  walls: WallItem[];
  columns: ColumnItem[];
  beams: BeamItem[];
  slabs: SlabItem[];
  manualMaterials?: ManualMaterialItem[];
  purchases: PurchaseTicket[];
  prices: Record<string, number>;
  laborPrices?: Record<string, number>;
  laborAreaOverrides?: Record<string, number>;
  manualLaborItems?: ManualLaborItem[];
  laborPayments?: LaborPayment[];
}

export interface AppState {
  activeProjectId: string;
  projects: Project[];
}

export type MaterialCategory =
  | 'Ladrillos'
  | 'Cemento, Cal y Aditivos'
  | 'Áridos'
  | 'Hormigón elaborado'
  | 'Hierros'
  | 'Otros';

export interface ConsolidatedMaterial {
  key: string;
  category: MaterialCategory;
  name: string;
  unitLabel: string;       // unidad de compra: "u.", "bolsas", "bolsones", "L", "barras"
  neededPurchaseQty: number; // cantidad redondeada para pedir/comprar (entero para u., bolsas, bolsones, barras; 1 decimal para L)
  rawExactText?: string;   // ej. "1.275 kg" o "2,28 m³"
  detail?: string;         // ej. "bolsas de 25 kg" o "barras de 12 m"
  isManual?: boolean;
  manualId?: string;
}
