import heroBarcaImg from '../assets/images/hero_barcelona_raval_1797789246784.jpg';
import legalCounselImg from '../assets/images/service_legal_counsel_1797789249134.jpg';
import digitalRegularitzatImg from '../assets/images/service_digital_regularitzat_1797789248833.jpg';
import tarragonaGironaImg from '../assets/images/territory_tarragona_girona_1797789249397.jpg';
import lleidaRuralImg from '../assets/images/territory_lleida_rural_1797789247306.jpg';
import workshopImg from '../assets/images/workshop_community_training_1797789250535.jpg';

import type {
  ActivityRow,
  MilestoneItem,
  OfficeInfo,
  ReportImage,
  ReportNarrative,
  ThemeDefinition,
} from '../types';

export const THEMES: ThemeDefinition[] = [
  {
    id: 'archivo-lapis',
    name: 'Archivo Lapis',
    subtitle: 'Alabastro cálido y azul institucional',
    bandHex: '#1E3A8A',
    paperHex: '#F7F4EE',
    accentHex: '#B23A1E',
  },
  {
    id: 'newsprint',
    name: 'Papel Prensa',
    subtitle: 'Tinta negra sobre papel ahuesado',
    bandHex: '#1A1714',
    paperHex: '#F0EADB',
    accentHex: '#2C4F8C',
  },
  {
    id: 'lavender-press',
    name: 'Prensa Lavanda',
    subtitle: 'Edición contemporánea violeta',
    bandHex: '#6C50F6',
    paperHex: '#E8E6EF',
    accentHex: '#E2492C',
  },
  {
    id: 'forest-ochre',
    name: 'Bosque y Ocre',
    subtitle: 'Verde editorial y ocre de archivo',
    bandHex: '#24432E',
    paperHex: '#EAE6D6',
    accentHex: '#8F5B06',
  },
  {
    id: 'swiss-poster',
    name: 'Cartel Suizo',
    subtitle: 'Rojo helvético y negro de contraste',
    bandHex: '#D7141A',
    paperHex: '#F3F1EC',
    accentHex: '#1E4FD6',
  },
  {
    id: 'riso-pastel',
    name: 'Risografía',
    subtitle: 'Azul cobalto, magenta y verde agua',
    bandHex: '#D6246E',
    paperHex: '#F7F2E8',
    accentHex: '#0074BE',
  },
  {
    id: 'gazette-mono',
    name: 'Gaceta Mono',
    subtitle: 'Blanco y negro puro para impresión',
    bandHex: '#0A0A0A',
    paperHex: '#FFFFFF',
    accentHex: '#3F3F3F',
  },
  {
    id: 'night-edition',
    name: 'Edición Noche',
    subtitle: 'Lectura oscura con ámbar',
    bandHex: '#F2B84B',
    paperHex: '#121318',
    accentHex: '#8FA2FF',
  },
];

export const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const DEFAULT_NARRATIVE: ReportNarrative = {
  titulo: 'Memoria de Actuación Territorial',
  subtitulo:
    'Acompañamiento jurídico, social y digital a personas migrantes en Cataluña y en toda España',
  ejercicio: '2026',
  entidad: 'AMIC-UGT',
  coordinacion: 'Red Territorial · associacioamic.cat y regularitzat.com',
  resumenEjecutivo:
    'Durante el ejercicio se consolidó el modelo de atención híbrida de AMIC-UGT: proximidad presencial en las sedes comarcales de Barcelona, Tarragona, Girona y Lleida junto con tramitación jurídica 100% telemática a través de regularitzat.com. Esta plantilla permite cargar directamente las hojas de cálculo de cada territorio, incorporar fotografías documentales y exportar una edición lista para compartir o imprimir.',
  citaDestacada:
    'Cada expediente resuelto representa una historia de estabilidad laboral, arraigo y plenos derechos en nuestros barrios y pueblos.',
  citaAutor: 'Coordinación Territorial · AMIC-UGT',
  textoCanalDigital:
    'La plataforma regularitzat.com amplía la capacidad de la asociación más allá de los horarios presenciales y de las fronteras provinciales, permitiendo iniciar consultas, revisar documentación y seguir trámites en catalán y castellano desde cualquier municipio.',
  notasTerritorio: {
    Barcelona:
      'La sede central en la Rambla del Raval concentra el mayor volumen de consultas de extranjería compleja y coordinación con delegaciones del área metropolitana.',
    Tarragona:
      'La oficina de Carrer Ixart atiende tanto demanda urbana como necesidades ligadas a los sectores turístico, logístico y agroalimentario del Camp de Tarragona.',
    Girona:
      'Desde Carrer Miquel Blai se articula una red de proximidad centrada en renovaciones, arraigo sociolaboral y orientación a trabajadores de temporada.',
    Lleida:
      'El despliegue comarcal en Lleida, Les Borges Blanques, Sort y Tàrrega resulta clave para acercar el asesoramiento jurídico al entorno rural y agrícola.',
    "Regularitza't Online":
      'Canal telemático estatal impulsado por AMIC-UGT que agiliza la revisión documental previa y reduce desplazamientos innecesarios.',
  },
  mostrarAvisoEjemplo: true,
};

export const DEFAULT_IMAGES: ReportImage[] = [
  {
    id: 'img-hero',
    src: heroBarcaImg,
    title: 'Atención comunitaria en sede central',
    caption: 'Fig. 1 — Espacio de acogida y asesoramiento compartido en la sede de referencia (Barcelona – El Raval).',
    credit: 'Archivo fotográfico AMIC-UGT (imagen ilustrativa editable)',
    territorio: 'Todos',
    slot: 'hero',
    aspect: '16:9',
  },
  {
    id: 'img-legal',
    src: legalCounselImg,
    title: 'Asesoría jurídica presencial',
    caption: 'Fig. 2 — Revisión individualizada de expedientes de extranjería y documentación administrativa.',
    credit: 'Archivo documental (imagen ilustrativa editable)',
    territorio: 'Barcelona',
    slot: 'legal',
    aspect: '4:3',
  },
  {
    id: 'img-digital',
    src: digitalRegularitzatImg,
    title: 'Tramitación telemática regularitzat.com',
    caption: 'Fig. 3 — Seguimiento online de solicitudes y envío seguro de documentos desde cualquier localidad.',
    credit: 'regularitzat.com (imagen ilustrativa editable)',
    territorio: "Regularitza't Online",
    slot: 'digital',
    aspect: '4:3',
  },
  {
    id: 'img-east',
    src: tarragonaGironaImg,
    title: 'Presencia en Tarragona y Girona',
    caption: 'Fig. 4 — Actuación territorial en entornos urbanos mediterráneos y sedes comarcales.',
    credit: 'Red territorial AMIC-UGT (imagen ilustrativa editable)',
    territorio: 'Tarragona',
    slot: 'territory_east',
    aspect: '4:3',
  },
  {
    id: 'img-west',
    src: lleidaRuralImg,
    title: 'Despliegue rural en Lleida',
    caption: 'Fig. 5 — Cobertura comarcal en Ponent y Pirineo: Lleida, Les Borges Blanques, Sort y Tàrrega.',
    credit: 'Red territorial AMIC-UGT (imagen ilustrativa editable)',
    territorio: 'Lleida',
    slot: 'territory_west',
    aspect: '4:3',
  },
  {
    id: 'img-workshop',
    src: workshopImg,
    title: 'Talleres de derechos y orientación laboral',
    caption: 'Fig. 6 — Sesiones grupales de información normativa, homologación de títulos y búsqueda de empleo.',
    credit: 'Área de formación AMIC-UGT (imagen ilustrativa editable)',
    territorio: 'Girona',
    slot: 'workshop',
    aspect: '16:9',
  },
];

export const DEFAULT_OFFICES: OfficeInfo[] = [
  {
    id: 'off-bcn',
    territorio: 'Barcelona',
    nombre: 'Seu Central · Barcelona – El Raval',
    direccion: 'Rambla del Raval, 29-35, 08001 Barcelona',
    telefono: '93 304 68 41',
    horario: 'Cita previa · Atención presencial y telefónica',
    tipo: 'Sede central',
  },
  {
    id: 'off-tgn',
    territorio: 'Tarragona',
    nombre: 'Seu de Tarragona',
    direccion: 'Carrer Ixart, 11 (Seu UGT de Tarragona)',
    telefono: '97 721 31 31',
    horario: 'Cita previa · Cobertura provincial',
    tipo: 'Delegación territorial',
  },
  {
    id: 'off-gir',
    territorio: 'Girona',
    nombre: 'Seu de Girona',
    direccion: 'Carrer Miquel Blai, 1 (Seu UGT de Girona)',
    telefono: '972 21 51 58',
    horario: 'Cita previa · Comarcas gerundenses',
    tipo: 'Delegación territorial',
  },
  {
    id: 'off-lle',
    territorio: 'Lleida',
    nombre: 'Seu de Lleida',
    direccion: 'Avinguda Tortosa, 2 (Seu UGT de Lleida)',
    telefono: '608 03 47 20',
    horario: 'Lunes a viernes · 10:00 a 14:00 h',
    tipo: 'Delegación territorial',
  },
  {
    id: 'off-bb',
    territorio: 'Lleida',
    nombre: 'Les Borges Blanques',
    direccion: 'Avinguda Francesc Macià, s/n',
    telefono: '97 314 26 58',
    horario: 'Atención con cita previa',
    tipo: 'Punto comarcal',
  },
  {
    id: 'off-sort',
    territorio: 'Lleida',
    nombre: 'Sort',
    direccion: 'Carrer del Mig, 9',
    telefono: '97 362 01 07',
    horario: 'Atención con cita previa',
    tipo: 'Punto comarcal',
  },
  {
    id: 'off-tar',
    territorio: 'Lleida',
    nombre: 'Tàrrega',
    direccion: 'Avinguda Catalunya, 81',
    telefono: '97 350 00 49',
    horario: 'Atención con cita previa',
    tipo: 'Punto comarcal',
  },
  {
    id: 'off-reg',
    territorio: "Regularitza't Online",
    nombre: "Portal digital Regularitza't",
    direccion: 'www.regularitzat.com · amic@associacioamic.cat',
    telefono: 'WhatsApp 680 80 87 56',
    horario: '100% telemático en toda España · Catalán y castellano',
    tipo: 'Canal digital',
  },
];

export const DEFAULT_MILESTONES: MilestoneItem[] = [
  {
    id: 'ms-1',
    fecha: 'Febrero',
    territorio: 'Todos',
    titulo: 'Despliegue del canal unificado con regularitzat.com',
    descripcion: 'Integración de la recepción documental telemática con los equipos jurídicos de cada territorio.',
    impacto: 'Reducción de tiempos de espera en la primera revisión de documentación.',
  },
  {
    id: 'ms-2',
    fecha: 'Abril',
    territorio: 'Barcelona',
    titulo: 'Jornadas informativas sobre reforma de extranjería',
    descripcion: 'Sesiones abiertas en la sede del Raval y en delegaciones comarcales sobre vías de arraigo y renovaciones.',
    impacto: 'Refuerzo de la atención preventiva y coordinación con agentes sociales.',
  },
  {
    id: 'ms-3',
    fecha: 'Junio',
    territorio: 'Lleida',
    titulo: 'Campaña de acompañamiento en campaña agraria',
    descripcion: 'Atención itinerante en puntos comarcales de Lleida, Les Borges Blanques, Sort y Tàrrega.',
    impacto: 'Mayor acceso al asesoramiento laboral y jurídico fuera de la capital.',
  },
  {
    id: 'ms-4',
    fecha: 'Octubre',
    territorio: 'Tarragona',
    titulo: 'Taller de homologación de títulos y orientación laboral',
    descripcion: 'Acompañamiento práctico a profesionales sanitarios, técnicos y docentes para su inserción cualificada.',
    impacto: 'Consolidación de itinerarios personalizados junto a la red de UGT.',
  },
  {
    id: 'ms-5',
    fecha: 'Noviembre',
    territorio: 'Girona',
    titulo: 'Cierre de balance anual comarcal',
    descripcion: 'Sistematización de datos territoriales en hojas de cálculo homogéneas para la memoria anual.',
    impacto: 'Trazabilidad completa de atenciones, expedientes y resoluciones.',
  },
];

// Deterministic realistic sample dataset (clearly flagged as editable plantilla until real Excel is uploaded)
const TERRITORY_CONFIGS = [
  {
    territorio: 'Barcelona',
    oficina: 'Seu Central · El Raval',
    scale: 1.0,
    channelBase: 'Presencial' as const,
    origenes: ['América Latina', 'Magreb', 'Asia Meridional', 'África Subsahariana'],
  },
  {
    territorio: 'Tarragona',
    oficina: 'Seu de Tarragona',
    scale: 0.42,
    channelBase: 'Presencial' as const,
    origenes: ['Magreb', 'América Latina', 'Europa del Este', 'África Subsahariana'],
  },
  {
    territorio: 'Girona',
    oficina: 'Seu de Girona',
    scale: 0.36,
    channelBase: 'Presencial' as const,
    origenes: ['África Subsahariana', 'Magreb', 'América Latina', 'Asia Meridional'],
  },
  {
    territorio: 'Lleida',
    oficina: 'Lleida y comarcas',
    scale: 0.31,
    channelBase: 'Presencial' as const,
    origenes: ['Magreb', 'África Subsahariana', 'América Latina', 'Europa del Este'],
  },
  {
    territorio: "Regularitza't Online",
    oficina: 'regularitzat.com',
    scale: 0.68,
    channelBase: 'Telemático' as const,
    origenes: ['América Latina', 'Magreb', 'Asia Meridional', 'Europa del Este'],
  },
];

const SERVICES = [
  { name: 'Extranjería y Regularización', weight: 0.44, expRatio: 0.72, favRatio: 0.88 },
  { name: 'Orientación Laboral', weight: 0.21, expRatio: 0.38, favRatio: 0.84 },
  { name: 'Homologación de Títulos', weight: 0.13, expRatio: 0.68, favRatio: 0.79 },
  { name: 'Nacionalidad y Renovaciones', weight: 0.14, expRatio: 0.81, favRatio: 0.92 },
  { name: 'Acogida y Mediación Social', weight: 0.08, expRatio: 0.24, favRatio: 0.91 },
];

const MONTH_SEASONALITY = [0.92, 0.98, 1.12, 1.05, 1.16, 1.09, 0.86, 0.68, 1.18, 1.24, 1.15, 0.89];

export function generateSampleRows(): ActivityRow[] {
  const rows: ActivityRow[] = [];
  let counter = 1;

  for (let mIdx = 0; mIdx < MONTHS_ES.length; mIdx++) {
    const mes = MONTHS_ES[mIdx];
    const season = MONTH_SEASONALITY[mIdx];

    for (const tc of TERRITORY_CONFIGS) {
      for (let sIdx = 0; sIdx < SERVICES.length; sIdx++) {
        const srv = SERVICES[sIdx];
        // Slight deterministic wave for organic realism
        const wave = 1 + 0.08 * Math.sin(mIdx * 0.9 + sIdx * 1.4 + counter * 0.15);
        const rawAtt = 240 * tc.scale * srv.weight * season * wave;
        const atenciones = Math.max(4, Math.round(rawAtt));
        const expedientes = Math.max(1, Math.round(atenciones * srv.expRatio));
        const resueltosFavorables = Math.min(
          expedientes,
          Math.max(1, Math.round(expedientes * (srv.favRatio + 0.02 * Math.cos(mIdx + sIdx))))
        );
        const mujeres = Math.round(atenciones * (0.51 + 0.04 * Math.sin(sIdx * 1.2 + mIdx * 0.3)));
        const otros = Math.max(0, Math.round(atenciones * 0.015));
        const hombres = Math.max(0, atenciones - mujeres - otros);
        const origenPrincipal = tc.origenes[(mIdx + sIdx) % tc.origenes.length];

        rows.push({
          id: `sample-${counter}`,
          territorio: tc.territorio,
          oficina: tc.oficina,
          mes,
          servicio: srv.name,
          canal:
            tc.channelBase === 'Telemático'
              ? 'Telemático'
              : (mIdx + sIdx) % 7 === 0
              ? 'Telefónico'
              : 'Presencial',
          atenciones,
          expedientes,
          resueltosFavorables,
          mujeres,
          hombres,
          otros,
          origenPrincipal,
        });
        counter++;
      }
    }
  }

  return rows;
}

export const DEFAULT_ROWS: ActivityRow[] = generateSampleRows();
