import * as XLSX from 'xlsx';
import type { ActivityRow, ChannelType, ColumnMapping } from '../types';
import { MONTHS_ES } from '../data/defaults';

const HEADER_SYNONYMS: Record<keyof ColumnMapping, string[]> = {
  territorio: ['territorio', 'territori', 'provincia', 'zona', 'delegacion', 'delegación', 'region', 'región', 'demarcacion', 'demarcación'],
  oficina: ['oficina', 'sede', 'seu', 'centro', 'punto', 'localidad', 'municipio'],
  mes: ['mes', 'fecha', 'periodo', 'período', 'trimestre', 'month', 'date'],
  servicio: ['servicio', 'servei', 'ambito', 'ámbito', 'tramite', 'trámite', 'area', 'área', 'categoria', 'categoría', 'tipo'],
  canal: ['canal', 'modalidad', 'via', 'vía', 'formato', 'medio'],
  atenciones: ['atenciones', 'atencions', 'personas', 'persones', 'consultas', 'consultes', 'casos', 'usuarios', 'visitas', 'total'],
  expedientes: ['expedientes', 'expedients', 'tramites', 'trámites', 'solicitudes', 'sol·licituds', 'gestiones'],
  resueltosFavorables: ['resueltos', 'favorables', 'resueltosfavorables', 'aprobados', 'resoluciones', 'resolt', 'cerrados', 'finalizados'],
  mujeres: ['mujeres', 'dones', 'femenino', 'mujer', 'women'],
  hombres: ['hombres', 'homes', 'masculino', 'hombre', 'men'],
  otros: ['otros', 'altres', 'nobinario', 'sin_especificar', 'other'],
  origenPrincipal: ['origen', 'origenprincipal', 'nacionalidad', 'procedencia', 'pais', 'país', 'region_origen'],
  nota: ['nota', 'notas', 'observaciones', 'observacions', 'comentarios', 'detalle'],
};

function normalizeHeader(value: string): string {
  return value
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export interface ParsedSheetData {
  sheetNames: string[];
  selectedSheet: string;
  headers: string[];
  rawRows: Record<string, unknown>[];
  suggestedMapping: ColumnMapping;
}

export function detectColumnMapping(headers: string[]): ColumnMapping {
  const normHeaders = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));
  const result = {} as ColumnMapping;

  (Object.keys(HEADER_SYNONYMS) as (keyof ColumnMapping)[]).forEach((field) => {
    const synonyms = HEADER_SYNONYMS[field].map(normalizeHeader);
    let match = normHeaders.find((h) => synonyms.includes(h.norm));
    if (!match) {
      match = normHeaders.find((h) => synonyms.some((syn) => syn.length >= 4 && h.norm.includes(syn)));
    }
    result[field] = match ? match.raw : '';
  });

  return result;
}

function sheetToParsed(workbook: XLSX.WorkBook, sheetName: string): ParsedSheetData {
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });
  const headersSet = new Set<string>();
  for (const row of rawRows) {
    Object.keys(row).forEach((k) => {
      if (k && !k.startsWith('__EMPTY')) headersSet.add(k);
    });
  }
  const headers = Array.from(headersSet);
  return {
    sheetNames: workbook.SheetNames,
    selectedSheet: sheetName,
    headers,
    rawRows,
    suggestedMapping: detectColumnMapping(headers),
  };
}

export async function readSpreadsheetFile(
  file: File,
  preferredSheet?: string
): Promise<{ workbook: XLSX.WorkBook; parsed: ParsedSheetData }> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName =
    preferredSheet && workbook.SheetNames.includes(preferredSheet)
      ? preferredSheet
      : workbook.SheetNames[0];
  return { workbook, parsed: sheetToParsed(workbook, sheetName) };
}

export function switchWorkbookSheet(
  workbook: XLSX.WorkBook,
  sheetName: string
): ParsedSheetData {
  return sheetToParsed(workbook, sheetName);
}

export function parsePastedText(text: string): ParsedSheetData | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const workbook = XLSX.read(trimmed, { type: 'string' });
  if (!workbook.SheetNames.length) return null;
  return sheetToParsed(workbook, workbook.SheetNames[0]);
}

function parseNumber(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? Math.max(0, Math.round(val)) : 0;
  const str = String(val ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/\.(?=\d{3}(?:\D|$))/g, '')
    .replace(',', '.');
  const num = Number.parseFloat(str);
  return Number.isFinite(num) ? Math.max(0, Math.round(num)) : 0;
}

function normalizeMonth(raw: string): string {
  const clean = raw.trim();
  if (!clean) return 'Sin mes';
  const low = clean
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const catalanMap: Record<string, string> = {
    gener: 'Enero',
    febrer: 'Febrero',
    marc: 'Marzo',
    abril: 'Abril',
    maig: 'Mayo',
    juny: 'Junio',
    juliol: 'Julio',
    agost: 'Agosto',
    setembre: 'Septiembre',
    octubre: 'Octubre',
    novembre: 'Noviembre',
    desembre: 'Diciembre',
  };
  for (const [key, val] of Object.entries(catalanMap)) {
    if (low.startsWith(key.slice(0, 3))) return val;
  }
  const isoMatch = clean.match(/(?:20\d{2})[-/](0?[1-9]|1[0-2])/);
  if (isoMatch) {
    return MONTHS_ES[Number(isoMatch[1]) - 1];
  }
  const slashMatch = clean.match(/^\d{1,2}[/-](0?[1-9]|1[0-2])[/-]\d{2,4}$/);
  if (slashMatch) {
    return MONTHS_ES[Number(slashMatch[1]) - 1];
  }
  const esMatch = MONTHS_ES.find((m) =>
    low.startsWith(
      m
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .slice(0, 3)
    )
  );
  return esMatch || clean;
}

function normalizeChannel(raw: string, territory: string): ChannelType {
  const low = raw.toLowerCase();
  if (low.includes('telem') || low.includes('online') || low.includes('web') || low.includes('digital')) {
    return 'Telemático';
  }
  if (low.includes('tel') || low.includes('whats')) {
    return 'Telefónico';
  }
  if (territory.toLowerCase().includes('regularitzat') || territory.toLowerCase().includes('online')) {
    return 'Telemático';
  }
  return 'Presencial';
}

export function applyColumnMapping(
  rawRows: Record<string, unknown>[],
  mapping: ColumnMapping,
  defaultTerritory = 'Barcelona'
): ActivityRow[] {
  const now = Date.now();
  const out: ActivityRow[] = [];

  rawRows.forEach((row, idx) => {
    const get = (key: string) => (key ? String(row[key] ?? '').trim() : '');
    const territorio = get(mapping.territorio) || defaultTerritory;
    const oficina = get(mapping.oficina) || territorio;
    const mes = normalizeMonth(get(mapping.mes) || 'Enero');
    const servicio = get(mapping.servicio) || 'Extranjería y Regularización';
    const canal = normalizeChannel(get(mapping.canal), territorio);
    const atencionesRaw = mapping.atenciones ? parseNumber(row[mapping.atenciones]) : 0;
    const expedientesRaw = mapping.expedientes ? parseNumber(row[mapping.expedientes]) : 0;
    const atenciones = atencionesRaw || expedientesRaw || 1;
    const expedientes = mapping.expedientes ? expedientesRaw : Math.round(atenciones * 0.6);
    const resueltosFavorables = mapping.resueltosFavorables
      ? Math.min(expedientes || atenciones, parseNumber(row[mapping.resueltosFavorables]))
      : Math.round(expedientes * 0.85);
    const mujeres = mapping.mujeres ? parseNumber(row[mapping.mujeres]) : Math.round(atenciones * 0.5);
    const hombres = mapping.hombres
      ? parseNumber(row[mapping.hombres])
      : Math.max(0, atenciones - mujeres);
    const otros = mapping.otros ? parseNumber(row[mapping.otros]) : 0;
    const origenPrincipal = get(mapping.origenPrincipal) || 'No especificado';
    const nota = get(mapping.nota) || undefined;

    // Skip entirely empty rows
    const hasAnyValue = Object.values(row).some((v) => String(v ?? '').trim() !== '');
    if (!hasAnyValue) return;

    out.push({
      id: `imp-${now}-${idx}`,
      territorio,
      oficina,
      mes,
      servicio,
      canal,
      atenciones,
      expedientes,
      resueltosFavorables,
      mujeres,
      hombres,
      otros,
      origenPrincipal,
      nota,
    });
  });

  return out;
}

export function exportRowsToCsv(rows: ActivityRow[], filename = 'memoria-amic-datos.csv'): void {
  const headers = [
    'Territorio',
    'Oficina',
    'Mes',
    'Servicio',
    'Canal',
    'Atenciones',
    'Expedientes',
    'Resueltos Favorables',
    'Mujeres',
    'Hombres',
    'Otros',
    'Origen Principal',
    'Nota',
  ];
  const csvEscape = (v: string | number | undefined) => {
    const s = String(v ?? '');
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        r.territorio,
        r.oficina,
        r.mes,
        r.servicio,
        r.canal,
        r.atenciones,
        r.expedientes,
        r.resueltosFavorables,
        r.mujeres,
        r.hombres,
        r.otros,
        r.origenPrincipal,
        r.nota ?? '',
      ]
        .map(csvEscape)
        .join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportRowsToExcel(rows: ActivityRow[], filename = 'memoria-amic-datos.xlsx'): void {
  const data = rows.map((r) => ({
    Territorio: r.territorio,
    Oficina: r.oficina,
    Mes: r.mes,
    Servicio: r.servicio,
    Canal: r.canal,
    Atenciones: r.atenciones,
    Expedientes: r.expedientes,
    'Resueltos Favorables': r.resueltosFavorables,
    Mujeres: r.mujeres,
    Hombres: r.hombres,
    Otros: r.otros,
    'Origen Principal': r.origenPrincipal,
    Nota: r.nota ?? '',
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Actuaciones AMIC');
  XLSX.writeFile(wb, filename);
}

export function downloadExcelTemplate(): void {
  const templateRows: ActivityRow[] = [
    {
      id: 'tpl-1',
      territorio: 'Barcelona',
      oficina: 'Seu Central · El Raval',
      mes: 'Enero',
      servicio: 'Extranjería y Regularización',
      canal: 'Presencial',
      atenciones: 140,
      expedientes: 96,
      resueltosFavorables: 84,
      mujeres: 72,
      hombres: 66,
      otros: 2,
      origenPrincipal: 'América Latina',
      nota: 'Ejemplo de fila — reemplaza con tus datos reales',
    },
    {
      id: 'tpl-2',
      territorio: 'Tarragona',
      oficina: 'Seu de Tarragona',
      mes: 'Enero',
      servicio: 'Orientación Laboral',
      canal: 'Presencial',
      atenciones: 48,
      expedientes: 19,
      resueltosFavorables: 16,
      mujeres: 26,
      hombres: 22,
      otros: 0,
      origenPrincipal: 'Magreb',
      nota: '',
    },
    {
      id: 'tpl-3',
      territorio: "Regularitza't Online",
      oficina: 'regularitzat.com',
      mes: 'Enero',
      servicio: 'Extranjería y Regularización',
      canal: 'Telemático',
      atenciones: 112,
      expedientes: 85,
      resueltosFavorables: 74,
      mujeres: 58,
      hombres: 52,
      otros: 2,
      origenPrincipal: 'América Latina',
      nota: '',
    },
  ];
  exportRowsToExcel(templateRows, 'plantilla-memoria-amic.xlsx');
}

export function sortMonths(months: string[]): string[] {
  return [...months].sort((a, b) => {
    const ia = MONTHS_ES.indexOf(a);
    const ib = MONTHS_ES.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, 'es');
  });
}

export function formatNum(n: number): string {
  return new Intl.NumberFormat('es-ES').format(Math.round(n));
}

export function formatPct(n: number, decimals = 1): string {
  return `${n.toFixed(decimals).replace('.', ',')}%`;
}
