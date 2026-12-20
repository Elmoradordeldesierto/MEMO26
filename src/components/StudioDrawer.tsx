import { useRef, useState } from 'react';
import type * as XLSX from 'xlsx';
import {
  Download,
  FileSpreadsheet,
  ImagePlus,
  Palette,
  Printer,
  RotateCcw,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import type {
  ActivityRow,
  ColumnMapping,
  ImageSlot,
  ReportImage,
  ReportNarrative,
  ThemeId,
} from '../types';
import { THEMES } from '../data/defaults';
import {
  applyColumnMapping,
  downloadExcelTemplate,
  parsePastedText,
  readSpreadsheetFile,
  switchWorkbookSheet,
  type ParsedSheetData,
} from '../utils/spreadsheet';
import { compressImageFile, exportFullBackup } from '../utils/storage';

export type StudioTab = 'datos' | 'imagenes' | 'textos' | 'tema';

interface StudioDrawerProps {
  open: boolean;
  activeTab: StudioTab;
  onTabChange: (tab: StudioTab) => void;
  onClose: () => void;
  theme: ThemeId;
  onThemeChange: (t: ThemeId) => void;
  rows: ActivityRow[];
  onImportRows: (newRows: ActivityRow[], mode: 'replace' | 'append') => void;
  onResetRows: () => void;
  images: ReportImage[];
  onUpdateImage: (id: string, patch: Partial<ReportImage>) => void;
  onAddImage: (img: ReportImage) => void;
  onDeleteImage: (id: string) => void;
  onResetImages: () => void;
  focusedImageId?: string | null;
  narrative: ReportNarrative;
  onUpdateNarrative: (patch: Partial<ReportNarrative>) => void;
  territories: string[];
  onRestoreBackup: (file: File) => Promise<void>;
  onPrint: () => void;
  onBuildBackupPayload: () => Parameters<typeof exportFullBackup>[0];
}

const MAPPING_FIELDS: { key: keyof ColumnMapping; label: string; required?: boolean }[] = [
  { key: 'territorio', label: 'Territorio / provincia', required: true },
  { key: 'oficina', label: 'Oficina / sede' },
  { key: 'mes', label: 'Mes / fecha', required: true },
  { key: 'servicio', label: 'Servicio / ámbito' },
  { key: 'canal', label: 'Canal (Presencial / Online)' },
  { key: 'atenciones', label: 'Personas atendidas', required: true },
  { key: 'expedientes', label: 'Expedientes tramitados' },
  { key: 'resueltosFavorables', label: 'Resueltos favorables' },
  { key: 'mujeres', label: 'Mujeres' },
  { key: 'hombres', label: 'Hombres' },
  { key: 'otros', label: 'Otros' },
  { key: 'origenPrincipal', label: 'Origen / nacionalidad' },
  { key: 'nota', label: 'Notas / observaciones' },
];

export function StudioDrawer({
  open,
  activeTab,
  onTabChange,
  onClose,
  theme,
  onThemeChange,
  rows,
  onImportRows,
  onResetRows,
  images,
  onUpdateImage,
  onAddImage,
  onDeleteImage,
  onResetImages,
  focusedImageId,
  narrative,
  onUpdateNarrative,
  territories,
  onRestoreBackup,
  onPrint,
  onBuildBackupPayload,
}: StudioDrawerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);

  // Spreadsheet import state
  const [workbookRef, setWorkbookRef] = useState<XLSX.WorkBook | null>(null);
  const [parsed, setParsed] = useState<ParsedSheetData | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [defaultTerr, setDefaultTerr] = useState('Barcelona');
  const [pasteText, setPasteText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // Image upload state
  const [newImgSlot, setNewImgSlot] = useState<ImageSlot>('gallery');
  const [newImgTerritory, setNewImgTerritory] = useState('Todos');
  const [newImgTitle, setNewImgTitle] = useState('');
  const [newImgCaption, setNewImgCaption] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);

  if (!open) return null;

  const handleSpreadsheetFile = async (file: File) => {
    setErrMsg(null);
    setStatusMsg(null);
    try {
      const { workbook, parsed: p } = await readSpreadsheetFile(file);
      setWorkbookRef(workbook);
      setParsed(p);
      setMapping(p.suggestedMapping);
      setStatusMsg(`Archivo leído: ${file.name} (${p.rawRows.length} filas detectadas). Revisa el mapeo y pulsa Aplicar.`);
    } catch {
      setErrMsg('No se pudo leer la hoja de cálculo. Usa un archivo .xlsx, .xls o .csv válido.');
    }
  };

  const handleSheetSwitch = (sheetName: string) => {
    if (!workbookRef) return;
    const p = switchWorkbookSheet(workbookRef, sheetName);
    setParsed(p);
    setMapping(p.suggestedMapping);
  };

  const handleParsePaste = () => {
    setErrMsg(null);
    const p = parsePastedText(pasteText);
    if (!p || p.rawRows.length === 0) {
      setErrMsg('Pega al menos una fila con encabezados desde Excel o Google Sheets.');
      return;
    }
    setWorkbookRef(null);
    setParsed(p);
    setMapping(p.suggestedMapping);
    setStatusMsg(`Tabla pegada: ${p.rawRows.length} filas detectadas.`);
  };

  const handleApplyImport = () => {
    if (!parsed || !mapping) return;
    const normalized = applyColumnMapping(parsed.rawRows, mapping, defaultTerr);
    if (normalized.length === 0) {
      setErrMsg('No se encontraron filas válidas para importar.');
      return;
    }
    onImportRows(normalized, importMode);
    setStatusMsg(
      importMode === 'replace'
        ? `Datos actualizados con ${normalized.length} registros. La memoria ya refleja tus cifras.`
        : `Se añadieron ${normalized.length} registros a la memoria actual.`
    );
    setParsed(null);
    setPasteText('');
  };

  const handleImageFiles = async (files: FileList | null, targetId?: string) => {
    if (!files || files.length === 0) return;
    setUploadingImg(true);
    setErrMsg(null);
    try {
      const file = files[0];
      const dataUrl = await compressImageFile(file);
      if (targetId) {
        onUpdateImage(targetId, { src: dataUrl, isCustom: true });
        setStatusMsg('Fotografía actualizada y guardada en esta memoria.');
      } else {
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        const nextNum = images.length + 1;
        onAddImage({
          id: `custom-${Date.now()}`,
          src: dataUrl,
          title: newImgTitle.trim() || cleanName || `Fotografía ${nextNum}`,
          caption:
            newImgCaption.trim() ||
            `Fig. ${nextNum} — ${newImgTitle.trim() || cleanName || 'Registro territorial AMIC-UGT'}.`,
          credit: 'Archivo territorial propio',
          territorio: newImgTerritory,
          slot: newImgSlot,
          aspect: newImgSlot === 'hero' || newImgSlot === 'workshop' ? '16:9' : '4:3',
          isCustom: true,
        });
        setNewImgTitle('');
        setNewImgCaption('');
        setStatusMsg('Nueva fotografía añadida a la memoria.');
      }
    } catch {
      setErrMsg('No se pudo procesar la imagen. Prueba con JPG, PNG o WebP.');
    } finally {
      setUploadingImg(false);
    }
  };

  const tabs: { id: StudioTab; label: string; icon: typeof FileSpreadsheet }[] = [
    { id: 'datos', label: 'Datos', icon: FileSpreadsheet },
    { id: 'imagenes', label: 'Imágenes', icon: ImagePlus },
    { id: 'textos', label: 'Textos', icon: Type },
    { id: 'tema', label: 'Tema y PDF', icon: Palette },
  ];

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        className="h-full flex-1 cursor-default bg-[var(--scrim)]"
        aria-label="Cerrar panel"
        onClick={onClose}
      />

      {/* Drawer */}
      <aside
        className="flex h-full w-full max-w-[500px] flex-col border-l border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Panel de personalización de la memoria"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--rule)] px-6 py-4">
          <div>
            <h2 className="font-editorial text-xl font-medium text-[var(--ink)]">
              Estudio de la memoria
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-3)]">
              Carga hojas de cálculo, fotos, textos y tema visual
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-[var(--rule)] text-[var(--ink)] hover:border-[var(--ink)]"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-4 border-b border-[var(--rule)] bg-[var(--paper-raised)]">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onTabChange(t.id);
                  setStatusMsg(null);
                  setErrMsg(null);
                }}
                className={`flex h-11 cursor-pointer items-center justify-center gap-1.5 border-b-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[var(--violet)] bg-[var(--paper)] text-[var(--ink)]'
                    : 'border-transparent text-[var(--ink-3)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Feedback */}
        {(statusMsg || errMsg) && (
          <div
            className={`border-b px-6 py-3 text-xs ${
              errMsg
                ? 'border-[var(--vermilion)] bg-[var(--vermilion-tint)]/30 text-[var(--vermilion-ink)]'
                : 'border-[var(--violet)] bg-[var(--violet-100)] text-[var(--ink)]'
            }`}
          >
            {errMsg || statusMsg}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {activeTab === 'datos' && (
            <div className="flex flex-col gap-6">
              <div className="border border-dashed border-[var(--ink)] bg-[var(--paper-raised)] p-5 text-center">
                <FileSpreadsheet className="mx-auto mb-2 h-6 w-6 text-[var(--violet-ink)]" strokeWidth={1.5} />
                <p className="text-sm font-medium text-[var(--ink)]">
                  Importar Excel (.xlsx, .xls) o CSV
                </p>
                <p className="mt-1 text-xs text-[var(--ink-3)]">
                  Puedes subir un archivo por territorio e ir combinándolos, o una sola hoja general.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".xlsx,.xls,.csv,.tsv"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleSpreadsheetFile(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-[var(--ink)] px-4 text-xs font-medium text-[var(--paper)] hover:opacity-90"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Elegir archivo
                  </button>
                  <button
                    type="button"
                    onClick={downloadExcelTemplate}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-[var(--ink)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--paper)]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Descargar plantilla
                  </button>
                </div>
              </div>

              {/* Paste from Excel / Sheets */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-[var(--ink)]">
                  O pega directamente celdas desde Excel / Google Sheets
                </label>
                <textarea
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  rows={4}
                  placeholder={'Territorio\tMes\tServicio\tAtenciones\tExpedientes\nBarcelona\tEnero\tExtranjería\t145\t98'}
                  className="font-data w-full border border-[var(--rule)] bg-[var(--paper-raised)] p-3 text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleParsePaste}
                  className="h-9 self-start cursor-pointer border border-[var(--ink)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--paper-raised)]"
                >
                  Detectar columnas pegadas
                </button>
              </div>

              {/* Column Mapper Preview */}
              {parsed && mapping && (
                <div className="flex flex-col gap-4 border border-[var(--ink)] bg-[var(--paper-raised)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-2">
                    <span className="text-xs font-semibold text-[var(--ink)]">
                      Mapeo de columnas ({parsed.rawRows.length} filas)
                    </span>
                    {parsed.sheetNames.length > 1 && (
                      <select
                        value={parsed.selectedSheet}
                        onChange={(e) => handleSheetSwitch(e.target.value)}
                        className="border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-xs"
                      >
                        {parsed.sheetNames.map((s) => (
                          <option key={s} value={s}>
                            Hoja: {s}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {MAPPING_FIELDS.map((f) => (
                      <label key={f.key} className="flex flex-col gap-1 text-[11px] text-[var(--ink-2)]">
                        <span>
                          {f.label}
                          {f.required ? ' *' : ''}
                        </span>
                        <select
                          value={mapping[f.key]}
                          onChange={(e) =>
                            setMapping((prev) =>
                              prev ? { ...prev, [f.key]: e.target.value } : prev
                            )
                          }
                          className="h-8 border border-[var(--rule)] bg-[var(--paper)] px-2 text-xs text-[var(--ink)]"
                        >
                          <option value="">— No mapear —</option>
                          {parsed.headers.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>

                  {!mapping.territorio && (
                    <label className="flex flex-col gap-1 text-[11px] text-[var(--ink-2)]">
                      <span>Territorio por defecto (tu archivo no tiene columna Territorio)</span>
                      <input
                        type="text"
                        value={defaultTerr}
                        onChange={(e) => setDefaultTerr(e.target.value)}
                        className="h-8 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs text-[var(--ink)]"
                        placeholder="Ej. Tarragona"
                      />
                    </label>
                  )}

                  <div className="flex flex-wrap items-center gap-3 border-t border-[var(--rule)] pt-3">
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs">
                      <input
                        type="radio"
                        checked={importMode === 'replace'}
                        onChange={() => setImportMode('replace')}
                      />
                      Reemplazar datos
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs">
                      <input
                        type="radio"
                        checked={importMode === 'append'}
                        onChange={() => setImportMode('append')}
                      />
                      Añadir a los actuales
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={handleApplyImport}
                    className="h-10 cursor-pointer bg-[var(--violet)] text-xs font-medium text-[var(--on-violet)] hover:opacity-95"
                  >
                    Aplicar {parsed.rawRows.length} filas a la memoria
                  </button>
                </div>
              )}

              {/* Current dataset summary */}
              <div className="flex items-center justify-between border-t border-[var(--rule)] pt-4 text-xs">
                <span className="text-[var(--ink-2)]">
                  Registros activos: <strong className="font-data text-[var(--ink)]">{rows.length}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetRows();
                    setStatusMsg('Datos de muestra restaurados.');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--ink-3)] underline underline-offset-2 hover:text-[var(--ink)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar ejemplo
                </button>
              </div>
            </div>
          )}

          {activeTab === 'imagenes' && (
            <div className="flex flex-col gap-6">
              {/* Upload new image */}
              <div className="flex flex-col gap-3 border border-dashed border-[var(--ink)] bg-[var(--paper-raised)] p-4">
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Añadir fotografía a la memoria
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newImgSlot}
                    onChange={(e) => setNewImgSlot(e.target.value as ImageSlot)}
                    className="h-8 border border-[var(--rule)] bg-[var(--paper)] px-2 text-xs"
                  >
                    <option value="gallery">Galería territorial</option>
                    <option value="hero">Portada principal</option>
                    <option value="legal">Sección evolución</option>
                    <option value="digital">Canal regularitzat.com</option>
                    <option value="workshop">Talleres y formación</option>
                  </select>
                  <select
                    value={newImgTerritory}
                    onChange={(e) => setNewImgTerritory(e.target.value)}
                    className="h-8 border border-[var(--rule)] bg-[var(--paper)] px-2 text-xs"
                  >
                    <option value="Todos">Todos los territorios</option>
                    {territories.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={newImgTitle}
                  onChange={(e) => setNewImgTitle(e.target.value)}
                  placeholder="Título breve (ej. Jornada en Lleida)"
                  className="h-8 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
                />
                <input
                  type="text"
                  value={newImgCaption}
                  onChange={(e) => setNewImgCaption(e.target.value)}
                  placeholder="Pie de foto (ej. Fig. 7 — Atención en sede comarcal...)"
                  className="h-8 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
                />
                <input
                  ref={imgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleImageFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingImg}
                  onClick={() => imgInputRef.current?.click()}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 bg-[var(--ink)] text-xs font-medium text-[var(--paper)] hover:opacity-90 disabled:opacity-50"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  {uploadingImg ? 'Procesando...' : 'Subir imagen (JPG, PNG, WebP)'}
                </button>
              </div>

              {/* Existing images list */}
              <div className="flex flex-col divide-y divide-[var(--rule)] border-t border-b border-[var(--rule)]">
                {images.map((img) => {
                  const isFocused = focusedImageId === img.id;
                  return (
                    <div
                      key={img.id}
                      className={`flex flex-col gap-3 py-4 ${isFocused ? 'bg-[var(--violet-100)]/40 -mx-2 px-2' : ''}`}
                    >
                      <div className="flex gap-3">
                        <img
                          src={img.src}
                          alt={img.title}
                          referrerPolicy="no-referrer"
                          className="h-16 w-24 shrink-0 border border-[var(--rule)] object-cover"
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <input
                            type="text"
                            value={img.title}
                            onChange={(e) => onUpdateImage(img.id, { title: e.target.value })}
                            className="h-7 border border-[var(--rule)] bg-[var(--paper-raised)] px-2 text-xs font-medium text-[var(--ink)]"
                          />
                          <div className="flex items-center gap-2 text-[11px] text-[var(--ink-3)]">
                            <select
                              value={img.territorio}
                              onChange={(e) => onUpdateImage(img.id, { territorio: e.target.value })}
                              className="h-6 border border-[var(--rule)] bg-[var(--paper)] px-1.5 text-[11px]"
                            >
                              <option value="Todos">Todos</option>
                              {territories.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                            <label className="cursor-pointer underline underline-offset-2 hover:text-[var(--ink)]">
                              Reemplazar foto
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  void handleImageFiles(e.target.files, img.id);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            {img.isCustom && (
                              <button
                                type="button"
                                onClick={() => onDeleteImage(img.id)}
                                className="ml-auto cursor-pointer text-[var(--vermilion-ink)] hover:opacity-80"
                                title="Eliminar fotografía"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={img.caption}
                        onChange={(e) => onUpdateImage(img.id, { caption: e.target.value })}
                        placeholder="Pie de figura..."
                        className="h-7 w-full border border-[var(--rule)] bg-[var(--paper-raised)] px-2 text-xs text-[var(--ink-2)]"
                      />
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  onResetImages();
                  setStatusMsg('Fotografías por defecto restauradas.');
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 self-start text-xs text-[var(--ink-3)] underline underline-offset-2 hover:text-[var(--ink)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar imágenes ilustrativas
              </button>
            </div>
          )}

          {activeTab === 'textos' && (
            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[var(--ink)]">Título de la memoria</span>
                <input
                  type="text"
                  value={narrative.titulo}
                  onChange={(e) => onUpdateNarrative({ titulo: e.target.value })}
                  className="h-9 border border-[var(--rule)] bg-[var(--paper-raised)] px-3 text-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[var(--ink)]">Ejercicio / año</span>
                  <input
                    type="text"
                    value={narrative.ejercicio}
                    onChange={(e) => onUpdateNarrative({ ejercicio: e.target.value })}
                    className="font-data h-9 border border-[var(--rule)] bg-[var(--paper-raised)] px-3 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[var(--ink)]">Entidad</span>
                  <input
                    type="text"
                    value={narrative.entidad}
                    onChange={(e) => onUpdateNarrative({ entidad: e.target.value })}
                    className="h-9 border border-[var(--rule)] bg-[var(--paper-raised)] px-3 text-sm"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[var(--ink)]">Subtítulo editorial</span>
                <textarea
                  rows={2}
                  value={narrative.subtitulo}
                  onChange={(e) => onUpdateNarrative({ subtitulo: e.target.value })}
                  className="border border-[var(--rule)] bg-[var(--paper-raised)] p-2.5 text-xs"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[var(--ink)]">Resumen ejecutivo (portada)</span>
                <textarea
                  rows={5}
                  value={narrative.resumenEjecutivo}
                  onChange={(e) => onUpdateNarrative({ resumenEjecutivo: e.target.value })}
                  className="border border-[var(--rule)] bg-[var(--paper-raised)] p-2.5 text-xs leading-relaxed"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[var(--ink)]">Cita destacada</span>
                <textarea
                  rows={2}
                  value={narrative.citaDestacada}
                  onChange={(e) => onUpdateNarrative({ citaDestacada: e.target.value })}
                  className="border border-[var(--rule)] bg-[var(--paper-raised)] p-2.5 text-xs"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[var(--ink)]">Atribución de la cita</span>
                <input
                  type="text"
                  value={narrative.citaAutor}
                  onChange={(e) => onUpdateNarrative({ citaAutor: e.target.value })}
                  className="h-9 border border-[var(--rule)] bg-[var(--paper-raised)] px-3 text-xs"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[var(--ink)]">Texto canal regularitzat.com</span>
                <textarea
                  rows={3}
                  value={narrative.textoCanalDigital}
                  onChange={(e) => onUpdateNarrative({ textoCanalDigital: e.target.value })}
                  className="border border-[var(--rule)] bg-[var(--paper-raised)] p-2.5 text-xs leading-relaxed"
                />
              </label>

              <label className="mt-2 flex cursor-pointer items-center gap-2.5 border-t border-[var(--rule)] pt-4 text-xs">
                <input
                  type="checkbox"
                  checked={narrative.mostrarAvisoEjemplo}
                  onChange={(e) =>
                    onUpdateNarrative({ mostrarAvisoEjemplo: e.target.checked })
                  }
                />
                Mostrar aviso «Datos de muestra editables» en portada
              </label>
            </div>
          )}

          {activeTab === 'tema' && (
            <div className="flex flex-col gap-6">
              <div>
                <h3 className="text-xs font-semibold text-[var(--ink)]">
                  Paleta editorial (contraste WCAG 2.2 AA)
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-2">
                  {THEMES.map((t) => {
                    const active = theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onThemeChange(t.id)}
                        className={`flex cursor-pointer items-center justify-between border px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-[var(--ink)] bg-[var(--paper-raised)]'
                            : 'border-[var(--rule)] hover:border-[var(--ink-2)]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-medium text-[var(--ink)]">{t.name}</div>
                          <div className="text-[11px] text-[var(--ink-3)]">{t.subtitle}</div>
                        </div>
                        <div className="flex items-center gap-1" aria-hidden="true">
                          <span className="h-5 w-5 border border-black/15" style={{ background: t.paperHex }} />
                          <span className="h-5 w-5 border border-black/15" style={{ background: t.bandHex }} />
                          <span className="h-5 w-5 border border-black/15" style={{ background: t.accentHex }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 border-t border-[var(--rule)] pt-5">
                <h3 className="text-xs font-semibold text-[var(--ink)]">
                  Publicación y copia de seguridad
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => onPrint(), 150);
                  }}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 bg-[var(--ink)] px-4 text-xs font-medium text-[var(--paper)] hover:opacity-90"
                >
                  <Printer className="h-4 w-4" />
                  Imprimir o guardar como PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportFullBackup(onBuildBackupPayload())}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 border border-[var(--ink)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--paper-raised)]"
                >
                  <Download className="h-4 w-4" />
                  Guardar copia completa (.json)
                </button>
                <input
                  ref={backupRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      try {
                        await onRestoreBackup(f);
                        setStatusMsg('Copia de seguridad restaurada correctamente.');
                      } catch {
                        setErrMsg('No se pudo leer el archivo .json de respaldo.');
                      }
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => backupRef.current?.click()}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 border border-[var(--rule)] px-4 text-xs text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Restaurar copia (.json)
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
