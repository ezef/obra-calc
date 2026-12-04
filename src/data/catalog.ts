import { BrickType, ConcreteMixId, RebarDiameter } from '../types/obra';

export const CEMENT_BAG_KG = 25;
export const LIME_BAG_KG = 30;
export const BIG_BAG_M3 = 1; // Bolsón de 1 m³
export const REBAR_BAR_METERS = 12;

export const BRICK_CATALOG: BrickType[] = [
  {
    id: 'hueco_8',
    name: 'Ladrillo Hueco del 8',
    thicknessCm: 8,
    heightCm: 18,
    lengthCm: 33,
    defaultJointCm: 2,
  },
  {
    id: 'hueco_12',
    name: 'Ladrillo Hueco del 12',
    thicknessCm: 12,
    heightCm: 18,
    lengthCm: 33,
    defaultJointCm: 2,
  },
  {
    id: 'hueco_18',
    name: 'Ladrillo Hueco del 18',
    thicknessCm: 18,
    heightCm: 18,
    lengthCm: 33,
    defaultJointCm: 2,
  },
  {
    id: 'comun_soga',
    name: 'Ladrillo Común a soga (pared 15)',
    thicknessCm: 12,
    heightCm: 5,
    lengthCm: 25,
    defaultJointCm: 2,
  },
  {
    id: 'comun_tizon',
    name: 'Ladrillo Común a tizón (pared 30)',
    thicknessCm: 25,
    heightCm: 5,
    lengthCm: 12,
    defaultJointCm: 2,
  },
  {
    id: 'bloque_10',
    name: 'Bloque de Hormigón del 10',
    thicknessCm: 10,
    heightCm: 19,
    lengthCm: 39,
    defaultJointCm: 2,
  },
  {
    id: 'bloque_13',
    name: 'Bloque de Hormigón del 13',
    thicknessCm: 13,
    heightCm: 19,
    lengthCm: 39,
    defaultJointCm: 2,
  },
  {
    id: 'bloque_20',
    name: 'Bloque de Hormigón del 20',
    thicknessCm: 19,
    heightCm: 19,
    lengthCm: 39,
    defaultJointCm: 2,
  },
  {
    id: 'retak_15',
    name: 'Ladrillo Retak HCCA 15 cm',
    thicknessCm: 15,
    heightCm: 25,
    lengthCm: 50,
    defaultJointCm: 0.3,
    note: 'Usa adhesivo en junta delgada (0,3 cm)',
  },
  {
    id: 'custom',
    name: 'Personalizado (medidas manuales)',
    thicknessCm: 12,
    heightCm: 18,
    lengthCm: 33,
    defaultJointCm: 2,
  },
];

export const CONCRETE_MIXES: Record<
  ConcreteMixId,
  {
    label: string;
    cementKgPerM3: number;
    sandM3PerM3: number;
    stoneM3PerM3: number;
    bucketsDesc: string;
  }
> = {
  '1:2:3': {
    label: '1:2:3 Estructural (~H21)',
    cementKgPerM3: 340,
    sandM3PerM3: 0.5,
    stoneM3PerM3: 0.75,
    bucketsDesc: '1 balde cemento + 2 arena + 3 piedra partida',
  },
  '1:3:3': {
    label: '1:3:3 Estándar',
    cementKgPerM3: 300,
    sandM3PerM3: 0.58,
    stoneM3PerM3: 0.78,
    bucketsDesc: '1 balde cemento + 3 arena + 3 piedra partida',
  },
};

export const REBAR_DIAMETERS: RebarDiameter[] = [6, 8, 10, 12, 16, 20];

// Pesos teóricos por metro lineal (kg/m) IRAM-IAS U500-528
export const REBAR_KG_PER_METER: Record<RebarDiameter, number> = {
  6: 0.222,
  8: 0.395,
  10: 0.617,
  12: 0.888,
  16: 1.578,
  20: 2.466,
};

// Consumos de mortero de pegado por m³ de mezcla (1/4 : 1 : 3)
export const MORTAR_PER_M3 = {
  cementKg: 123,
  hydraulicLimeKg: 211,
  coarseSandM3: 1.06,
};

// Consumos de revoque por m² (sin desperdicio; el desperdicio se aplica al total)
export const PLASTER_PER_M2 = {
  interiorGrueso: {
    cementKg: 3.0,
    hydraulicLimeKg: 4.7,
    coarseSandM3: 0.023,
  },
  interiorFino: {
    cementKg: 0.5,
    aerialLimeKg: 1.7,
    fineSandM3: 0.006,
  },
  exteriorCapaAisladora: {
    cementKg: 4.5,
    coarseSandM3: 0.007,
    waterprooferLiters: 0.3,
  },
  exteriorGrueso: {
    cementKg: 3.0,
    hydraulicLimeKg: 3.6,
    coarseSandM3: 0.023,
  },
  exteriorFino: {
    cementKg: 1.0,
    aerialLimeKg: 1.2,
    fineSandM3: 0.0065,
  },
};
