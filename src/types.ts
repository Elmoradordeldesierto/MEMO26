export type ThemeId =
  | 'archivo-lapis'
  | 'newsprint'
  | 'lavender-press'
  | 'night-edition'
  | 'gazette-mono'
  | 'swiss-poster'
  | 'forest-ochre'
  | 'riso-pastel';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  subtitle: string;
  bandHex: string;
  paperHex: string;
  accentHex: string;
}

export type ChannelType = 'Presencial' | 'Telemático' | 'Telefónico';

export interface ActivityRow {
  id: string;
  territorio: string;
  oficina: string;
  mes: string; // e.g. '2026-01' or 'Enero'
  servicio: string;
  canal: ChannelType;
  atenciones: number;
  expedientes: number;
  resueltosFavorables: number;
  mujeres: number;
  hombres: number;
  otros: number;
  origenPrincipal: string;
  nota?: string;
}

export type ImageSlot =
  | 'hero'
  | 'legal'
  | 'digital'
  | 'territory_east'
  | 'territory_west'
  | 'workshop'
  | 'gallery';

export interface ReportImage {
  id: string;
  src: string;
  title: string;
  caption: string;
  credit: string;
  territorio: string; // 'Todos' or specific territory
  slot: ImageSlot;
  aspect: '16:9' | '4:3';
  isCustom?: boolean;
}

export interface OfficeInfo {
  id: string;
  territorio: string;
  nombre: string;
  direccion: string;
  telefono: string;
  horario: string;
  tipo: 'Sede central' | 'Delegación territorial' | 'Punto comarcal' | 'Canal digital';
}

export interface MilestoneItem {
  id: string;
  fecha: string;
  territorio: string;
  titulo: string;
  descripcion: string;
  impacto: string;
}

export interface ReportNarrative {
  titulo: string;
  subtitulo: string;
  ejercicio: string;
  entidad: string;
  coordinacion: string;
  resumenEjecutivo: string;
  citaDestacada: string;
  citaAutor: string;
  textoCanalDigital: string;
  notasTerritorio: Record<string, string>;
  mostrarAvisoEjemplo: boolean;
}

export interface ColumnMapping {
  territorio: string;
  oficina: string;
  mes: string;
  servicio: string;
  canal: string;
  atenciones: string;
  expedientes: string;
  resueltosFavorables: string;
  mujeres: string;
  hombres: string;
  otros: string;
  origenPrincipal: string;
  nota: string;
}

export interface ReportBackup {
  version: number;
  exportedAt: string;
  theme: ThemeId;
  rows: ActivityRow[];
  images: ReportImage[];
  narrative: ReportNarrative;
  milestones: MilestoneItem[];
}
