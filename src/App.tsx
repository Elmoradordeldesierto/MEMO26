import { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  FileSpreadsheet,
  ImagePlus,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_IMAGES,
  DEFAULT_OFFICES,
  DEFAULT_ROWS,
} from './data/defaults';
import type {
  ActivityRow,
  MilestoneItem,
  ReportBackup,
  ReportImage,
  ReportNarrative,
  ThemeId,
} from './types';
import {
  loadImages,
  loadMilestones,
  loadNarrative,
  loadRows,
  loadTheme,
  saveImages,
  saveMilestones,
  saveNarrative,
  saveRows,
  saveTheme,
} from './utils/storage';
import { formatNum, formatPct, sortMonths } from './utils/spreadsheet';
import {
  ActivityHeatmap,
  MonthlyTrendChart,
  RotatedNumeralBars,
  StackedHorizontalChart,
  type MetricKey,
} from './components/Charts';
import { EditorialFigure } from './components/EditorialFigure';
import { StudioDrawer, type StudioTab } from './components/StudioDrawer';
import { DataTableSection } from './components/DataTableSection';

export function App() {
  const [theme, setTheme] = useState<ThemeId>(() => loadTheme());
  const [rows, setRows] = useState<ActivityRow[]>(() => loadRows());
  const [images, setImages] = useState<ReportImage[]>(() => loadImages());
  const [narrative, setNarrative] = useState<ReportNarrative>(() => loadNarrative());
  const [milestones, setMilestones] = useState<MilestoneItem[]>(() => loadMilestones());

  const [activeTerritory, setActiveTerritory] = useState<string>('Todos');
  const [trendMetric, setTrendMetric] = useState<MetricKey>('atenciones');
  const [rotMode, setRotMode] = useState<'territorio' | 'servicio'>('territorio');
  const [heatMode, setHeatMode] = useState<'territorio' | 'servicio'>('territorio');
  const [scrollProgress, setScrollProgress] = useState(0);

  // Drawer & Lightbox state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<StudioTab>('datos');
  const [focusedImageId, setFocusedImageId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<ReportImage | null>(null);

  // Quick add milestone state
  const [addingMilestone, setAddingMilestone] = useState(false);
  const [newMilestone, setNewMilestone] = useState({
    fecha: 'Diciembre',
    titulo: '',
    descripcion: '',
    impacto: '',
  });

  // Sync theme to documentElement
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Persist changes
  useEffect(() => {
    saveRows(rows);
  }, [rows]);
  useEffect(() => {
    saveImages(images);
  }, [images]);
  useEffect(() => {
    saveNarrative(narrative);
  }, [narrative]);
  useEffect(() => {
    saveMilestones(milestones);
  }, [milestones]);

  // Reading scroll progress
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setScrollProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Lock body scroll when drawer/lightbox open
  useEffect(() => {
    document.body.style.overflow = drawerOpen || lightboxImage ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen, lightboxImage]);

  const openStudio = (tab: StudioTab, imgId?: string) => {
    setDrawerTab(tab);
    setFocusedImageId(imgId || null);
    setDrawerOpen(true);
  };

  // All unique territories ordered nicely
  const territories = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => set.add(r.territorio));
    const priority = ['Barcelona', 'Tarragona', 'Girona', 'Lleida', "Regularitza't Online"];
    const list = Array.from(set);
    return list.sort((a, b) => {
      const ia = priority.indexOf(a);
      const ib = priority.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b, 'es');
    });
  }, [rows]);

  // Filtered rows by selected territory
  const filteredRows = useMemo(() => {
    if (activeTerritory === 'Todos') return rows;
    return rows.filter((r) => r.territorio === activeTerritory);
  }, [rows, activeTerritory]);

  // Aggregated KPIs
  const kpis = useMemo(() => {
    let atenciones = 0;
    let expedientes = 0;
    let resueltos = 0;
    let mujeres = 0;
    let hombres = 0;
    let otros = 0;
    let presencial = 0;
    let telematico = 0;
    let telefonico = 0;
    const oficinas = new Set<string>();
    const meses = new Set<string>();

    filteredRows.forEach((r) => {
      atenciones += r.atenciones;
      expedientes += r.expedientes;
      resueltos += r.resueltosFavorables;
      mujeres += r.mujeres;
      hombres += r.hombres;
      otros += r.otros;
      oficinas.add(r.oficina);
      meses.add(r.mes);
      if (r.canal === 'Telemático') telematico += r.atenciones;
      else if (r.canal === 'Telefónico') telefonico += r.atenciones;
      else presencial += r.atenciones;
    });

    const tasaResolucion = expedientes > 0 ? (resueltos / expedientes) * 100 : 0;
    const pctDigital = atenciones > 0 ? (telematico / atenciones) * 100 : 0;

    return {
      atenciones,
      expedientes,
      resueltos,
      mujeres,
      hombres,
      otros,
      presencial,
      telematico,
      telefonico,
      tasaResolucion,
      pctDigital,
      numOficinas: oficinas.size,
      numMeses: meses.size,
    };
  }, [filteredRows]);

  // Peak month insight
  const peakMonth = useMemo(() => {
    const map = new Map<string, number>();
    filteredRows.forEach((r) => map.set(r.mes, (map.get(r.mes) || 0) + r[trendMetric]));
    let best = { mes: '—', val: 0 };
    map.forEach((val, mes) => {
      if (val > best.val) best = { mes, val };
    });
    return best;
  }, [filteredRows, trendMetric]);

  // Rotated bars breakdown
  const rotatedItems = useMemo(() => {
    const sourceRows = rotMode === 'territorio' ? rows : filteredRows;
    const map = new Map<string, { val: number; exp: number }>();
    let total = 0;
    sourceRows.forEach((r) => {
      const k = rotMode === 'territorio' ? r.territorio : r.servicio;
      const curr = map.get(k) || { val: 0, exp: 0 };
      curr.val += r.atenciones;
      curr.exp += r.expedientes;
      map.set(k, curr);
      total += r.atenciones;
    });
    return Array.from(map.entries())
      .map(([label, { val, exp }]) => ({
        label,
        value: val,
        share: total > 0 ? (val / total) * 100 : 0,
        sub: `${formatNum(exp)} expedientes`,
      }))
      .sort((a, b) => b.value - a.value);
  }, [rows, filteredRows, rotMode]);

  // Channel split comparison rows
  const channelSplitItems = useMemo(() => {
    const groupBy = activeTerritory === 'Todos' ? 'territorio' : 'servicio';
    const source = activeTerritory === 'Todos' ? rows : filteredRows;
    const map = new Map<string, { pres: number; tele: number; tel: number }>();
    source.forEach((r) => {
      const k = r[groupBy];
      const curr = map.get(k) || { pres: 0, tele: 0, tel: 0 };
      if (r.canal === 'Telemático') curr.tele += r.atenciones;
      else if (r.canal === 'Telefónico') curr.tel += r.atenciones;
      else curr.pres += r.atenciones;
      map.set(k, curr);
    });
    return Array.from(map.entries())
      .map(([label, v]) => {
        const tot = v.pres + v.tele + v.tel;
        const pctOnline = tot > 0 ? Math.round((v.tele / tot) * 100) : 0;
        return {
          label,
          primary: v.pres,
          secondary: v.tele,
          tertiary: v.tel,
          meta: pctOnline > 0 ? `${pctOnline}% online` : 'Presencial',
        };
      })
      .sort((a, b) => b.primary + b.secondary + b.tertiary - (a.primary + a.secondary + a.tertiary))
      .slice(0, 6);
  }, [rows, filteredRows, activeTerritory]);

  // Origin breakdown
  const originItems = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    filteredRows.forEach((r) => {
      const key = r.origenPrincipal || 'No especificado';
      map.set(key, (map.get(key) || 0) + r.atenciones);
      total += r.atenciones;
    });
    return Array.from(map.entries())
      .map(([label, value]) => ({
        label,
        value,
        pct: total > 0 ? (value / total) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [filteredRows]);

  // Images by slot + territory preference
  const heroImage = useMemo(() => {
    if (activeTerritory !== 'Todos') {
      const terrHero = images.find(
        (i) => i.territorio === activeTerritory && (i.slot === 'hero' || i.aspect === '16:9')
      );
      if (terrHero) return terrHero;
      const anyTerr = images.find((i) => i.territorio === activeTerritory);
      if (anyTerr) return anyTerr;
    }
    return images.find((i) => i.slot === 'hero') || images[0] || DEFAULT_IMAGES[0];
  }, [images, activeTerritory]);

  const legalImage = images.find((i) => i.slot === 'legal') || DEFAULT_IMAGES[1];
  const digitalImage = images.find((i) => i.slot === 'digital') || DEFAULT_IMAGES[2];

  const galleryImages = useMemo(() => {
    const base = images.filter(
      (i) => i.id !== heroImage.id && i.id !== legalImage.id && i.id !== digitalImage.id
    );
    if (activeTerritory === 'Todos') return base;
    return [
      ...base.filter((i) => i.territorio === activeTerritory),
      ...base.filter((i) => i.territorio !== activeTerritory),
    ];
  }, [images, heroImage.id, legalImage.id, digitalImage.id, activeTerritory]);

  // Offices filtered by territory
  const visibleOffices = useMemo(() => {
    if (activeTerritory === 'Todos') return DEFAULT_OFFICES;
    const match = DEFAULT_OFFICES.filter(
      (o) => o.territorio === activeTerritory || o.tipo === 'Canal digital'
    );
    return match.length > 0 ? match : DEFAULT_OFFICES;
  }, [activeTerritory]);

  // Milestones filtered by territory
  const visibleMilestones = useMemo(() => {
    if (activeTerritory === 'Todos') return milestones;
    return milestones.filter((m) => m.territorio === 'Todos' || m.territorio === activeTerritory);
  }, [milestones, activeTerritory]);

  const handleThemeChange = (t: ThemeId) => {
    setTheme(t);
    saveTheme(t);
  };

  const handleImportRows = (newRows: ActivityRow[], mode: 'replace' | 'append') => {
    setRows((prev) => (mode === 'replace' ? newRows : [...prev, ...newRows]));
    if (mode === 'replace') {
      setActiveTerritory('Todos');
      setNarrative((prev) => ({ ...prev, mostrarAvisoEjemplo: false }));
    }
  };

  const handleAddMilestone = () => {
    if (!newMilestone.titulo.trim()) return;
    setMilestones((prev) => [
      ...prev,
      {
        id: `ms-${Date.now()}`,
        fecha: newMilestone.fecha.trim() || 'Mes',
        territorio: activeTerritory,
        titulo: newMilestone.titulo.trim(),
        descripcion: newMilestone.descripcion.trim(),
        impacto: newMilestone.impacto.trim(),
      },
    ]);
    setNewMilestone({ fecha: 'Diciembre', titulo: '', descripcion: '', impacto: '' });
    setAddingMilestone(false);
  };

  const handleRestoreBackup = async (file: File) => {
    const text = await file.text();
    const parsed = JSON.parse(text) as ReportBackup;
    if (Array.isArray(parsed.rows) && parsed.rows.length > 0) setRows(parsed.rows);
    if (Array.isArray(parsed.images) && parsed.images.length > 0) setImages(parsed.images);
    if (parsed.narrative) setNarrative(parsed.narrative);
    if (Array.isArray(parsed.milestones)) setMilestones(parsed.milestones);
    if (parsed.theme) handleThemeChange(parsed.theme);
  };

  const activeTerritoryNote =
    activeTerritory === 'Todos'
      ? narrative.resumenEjecutivo
      : narrative.notasTerritorio[activeTerritory] || narrative.resumenEjecutivo;

  const monthsSpanLabel = useMemo(() => {
    const ms = sortMonths(Array.from(new Set(filteredRows.map((r) => r.mes))));
    if (ms.length === 0) return narrative.ejercicio;
    if (ms.length === 1) return `${ms[0]} ${narrative.ejercicio}`;
    return `${ms[0]}–${ms[ms.length - 1]} ${narrative.ejercicio}`;
  }, [filteredRows, narrative.ejercicio]);

  const totalGender = Math.max(1, kpis.mujeres + kpis.hombres + kpis.otros);

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      {/* TOP BAR CONTRACT: 1-row, 3-zone header (Brand · 5 concise nav links · 1 primary CTA) */}
      <header className="no-print fixed inset-x-0 top-0 z-40 h-12 bg-[var(--band)] text-[var(--white)]">
        <div className="spread-container flex h-full items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <a
            href="#resumen"
            className="font-editorial text-lg font-medium tracking-tight text-[var(--white)] whitespace-nowrap shrink-0"
          >
            Memoria AMIC
          </a>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium">
            {[
              { href: '#resumen', label: 'Resumen' },
              { href: '#evolucion', label: 'Evolución' },
              { href: '#territorios', label: 'Territorios' },
              { href: '#galeria', label: 'Galería' },
              { href: '#datos', label: 'Datos' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-[var(--white)]/90 underline-offset-4 transition-opacity hover:text-[var(--white)] hover:underline whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            type="button"
            onClick={() => openStudio('datos')}
            className="h-8 cursor-pointer border border-[var(--band-hairline)] bg-transparent px-3.5 text-xs font-medium text-[var(--white)] transition-colors hover:bg-[var(--white)] hover:text-[var(--band)] whitespace-nowrap shrink-0"
          >
            Personalizar
          </button>
        </div>

        {/* Hairline scroll reading progress */}
        <div
          className="h-[2px] w-full origin-left bg-[var(--band-progress)] transition-transform duration-100"
          style={{ transform: `scaleX(${scrollProgress})` }}
          aria-hidden="true"
        />
      </header>

      <main className="pt-12">
        {/* ================================================================
            01 · PORTADA Y RESUMEN EJECUTIVO
        ================================================================ */}
        <section id="resumen" className="spread-section">
          <div className="spread-container">
            {/* Editorial Masthead */}
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--rule)] pb-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-3)]">
                <span className="font-medium text-[var(--ink)]">{narrative.entidad}</span>
                <span aria-hidden="true">·</span>
                <span>{narrative.coordinacion}</span>
                <span aria-hidden="true">·</span>
                <span className="font-data">{monthsSpanLabel}</span>
              </div>
              <div className="flex items-center gap-4 text-xs text-[var(--ink-2)]">
                <a
                  href="https://www.associacioamic.cat"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline whitespace-nowrap"
                >
                  associacioamic.cat
                </a>
                <span aria-hidden="true" className="text-[var(--rule)]">/</span>
                <a
                  href="https://www.regularitzat.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline whitespace-nowrap"
                >
                  regularitzat.com
                </a>
              </div>
            </div>

            {/* Quiet Territory Switcher & Quick Workflow Controls */}
            <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-4">
              <div
                className="flex flex-wrap items-center border border-[var(--ink)] bg-[var(--paper-raised)]"
                role="tablist"
                aria-label="Filtrar memoria por territorio"
              >
                {['Todos', ...territories].map((terr) => {
                  const active = activeTerritory === terr;
                  return (
                    <button
                      key={terr}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTerritory(terr)}
                      className={`h-9 cursor-pointer border-r border-[var(--rule)] px-3.5 text-xs font-medium transition-colors last:border-r-0 whitespace-nowrap ${
                        active
                          ? 'bg-[var(--ink)] text-[var(--paper)]'
                          : 'text-[var(--ink-2)] hover:bg-[var(--paper)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {terr === 'Todos' ? 'Todos los territorios' : terr}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openStudio('datos')}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-[var(--ink)] bg-[var(--paper-raised)] px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--paper)] whitespace-nowrap"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Cargar hoja de cálculo
                </button>
                <button
                  type="button"
                  onClick={() => openStudio('imagenes')}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-[var(--rule)] bg-transparent px-3 text-xs font-medium text-[var(--ink-2)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)] whitespace-nowrap"
                >
                  <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Imágenes
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-[var(--rule)] bg-transparent px-3 text-xs font-medium text-[var(--ink-2)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)] whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Imprimir PDF
                </button>
              </div>
            </div>

            {/* Sample Data Quiet Notice (editable / hideable in Studio) */}
            {narrative.mostrarAvisoEjemplo && (
              <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3 text-xs text-[var(--ink-3)]">
                <span>
                  Plantilla editorial cargada con datos ilustrativos de muestra. Importa tu archivo Excel o CSV en «Cargar hoja de cálculo» para actualizar cifras y gráficos al instante.
                </span>
                <button
                  type="button"
                  onClick={() => setNarrative((p) => ({ ...p, mostrarAvisoEjemplo: false }))}
                  className="cursor-pointer underline underline-offset-2 hover:text-[var(--ink)]"
                >
                  Ocultar aviso
                </button>
              </div>
            )}

            {/* Hero 2-Column Split: Title + Narrative / Featured Documentary Photograph */}
            <div className="mt-8 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
              <div className="flex flex-col justify-between gap-6 lg:col-span-5">
                <div>
                  <p className="font-data text-[11px] text-[var(--ink-3)]">
                    01 / {activeTerritory === 'Todos' ? 'Informe global' : `Edición ${activeTerritory}`} · Ejercicio {narrative.ejercicio}
                  </p>
                  <h1
                    className="font-editorial mt-3 font-normal leading-[1.03] tracking-[-0.028em] text-[var(--ink)]"
                    style={{ fontSize: 'var(--t-display)' }}
                  >
                    {activeTerritory === 'Todos'
                      ? narrative.titulo
                      : `Memoria ${activeTerritory}`}
                  </h1>
                  <p
                    className="mt-4 max-w-[44ch] leading-snug text-[var(--ink-2)]"
                    style={{ fontSize: 'var(--t-lede)' }}
                  >
                    {narrative.subtitulo}
                  </p>
                </div>

                <div className="border-t border-[var(--rule)] pt-5">
                  <p className="editorial-dropcap max-w-[54ch] text-[15px] leading-[1.68] text-[var(--ink-2)]">
                    {activeTerritoryNote}
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-end lg:col-span-7">
                <EditorialFigure
                  image={heroImage}
                  aspectClass="aspect-[16/9] lg:aspect-[16/10]"
                  onInspect={(img) => setLightboxImage(img)}
                  onReplace={(img) => openStudio('imagenes', img.id)}
                />
              </div>
            </div>

            {/* Full-Width 4-Column KPI Strip */}
            <div className="mt-10 grid grid-cols-2 border-t border-b border-[var(--ink)] lg:grid-cols-4">
              <div className="border-r border-b border-[var(--rule)] py-6 pr-5 lg:border-b-0">
                <div
                  className="font-editorial tabular-nums leading-none tracking-[-0.03em] text-[var(--ink)]"
                  style={{ fontSize: 'var(--t-kpi)' }}
                >
                  {formatNum(kpis.atenciones)}
                </div>
                <div className="mt-2.5 text-xs font-medium text-[var(--ink-2)]">
                  Personas atendidas
                </div>
                <div className="mt-1 font-data text-[11px] text-[var(--violet-ink)]">
                  {formatPct(kpis.pctDigital, 0)} por vía telemática
                </div>
              </div>

              <div className="border-b border-[var(--rule)] py-6 pl-5 lg:border-r lg:border-b-0 lg:pr-5">
                <div
                  className="font-editorial tabular-nums leading-none tracking-[-0.03em] text-[var(--ink)]"
                  style={{ fontSize: 'var(--t-kpi)' }}
                >
                  {formatNum(kpis.expedientes)}
                </div>
                <div className="mt-2.5 text-xs font-medium text-[var(--ink-2)]">
                  Expedientes tramitados
                </div>
                <div className="mt-1 font-data text-[11px] text-[var(--ink-3)]">
                  {formatNum(kpis.resueltos)} resueltos favorables
                </div>
              </div>

              <div className="border-r border-[var(--rule)] py-6 pr-5 lg:pl-5">
                <div
                  className="font-editorial tabular-nums leading-none tracking-[-0.03em] text-[var(--ink)]"
                  style={{ fontSize: 'var(--t-kpi)' }}
                >
                  {formatPct(kpis.tasaResolucion, 1)}
                </div>
                <div className="mt-2.5 text-xs font-medium text-[var(--ink-2)]">
                  Tasa de resolución favorable
                </div>
                <div className="mt-1 font-data text-[11px] text-[var(--vermilion-ink)]">
                  Sobre expedientes registrados
                </div>
              </div>

              <div className="py-6 pl-5">
                <div
                  className="font-editorial tabular-nums leading-none tracking-[-0.03em] text-[var(--ink)]"
                  style={{ fontSize: 'var(--t-kpi)' }}
                >
                  {kpis.numOficinas}
                </div>
                <div className="mt-2.5 text-xs font-medium text-[var(--ink-2)]">
                  Sedes y canales activos
                </div>
                <div className="mt-1 font-data text-[11px] text-[var(--ink-3)]">
                  {kpis.numMeses} meses registrados
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            02 · EVOLUCIÓN MENSUAL Y ESTACIONALIDAD
        ================================================================ */}
        <section id="evolucion" className="spread-section">
          <div className="spread-container">
            <div className="spread-spined grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Column: Narrative & Photo */}
              <div className="flex flex-col justify-between gap-8 lg:col-span-5 lg:pr-4">
                <div>
                  <p className="font-data text-[11px] text-[var(--ink-3)]">
                    02 / Evolución del ejercicio
                  </p>
                  <h2
                    className="font-editorial mt-2 font-normal leading-[1.08] tracking-[-0.024em]"
                    style={{ fontSize: 'var(--t-h2)' }}
                  >
                    Ritmo mensual y demanda por canal
                  </h2>
                  <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-[var(--ink-2)]">
                    Comparativa a lo largo del año entre la atención presencial en oficinas AMIC-UGT, la gestión digital a través de regularitzat.com y el seguimiento telefónico. El pico de mayor actividad se registró en{' '}
                    <strong className="font-semibold text-[var(--ink)]">{peakMonth.mes}</strong> con{' '}
                    <span className="font-data text-[var(--ink)]">{formatNum(peakMonth.val)}</span>{' '}
                    {trendMetric === 'resueltosFavorables' ? 'resoluciones favorables' : trendMetric}.
                  </p>
                </div>

                <EditorialFigure
                  image={legalImage}
                  compact
                  onInspect={(img) => setLightboxImage(img)}
                  onReplace={(img) => openStudio('imagenes', img.id)}
                />
              </div>

              {/* Right Column: Interactive SVG Line Chart */}
              <div className="flex flex-col justify-center lg:col-span-7 lg:pl-6">
                <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[var(--ink-2)]">Indicador mostrado</span>
                  <div className="flex border border-[var(--ink)]">
                    {(
                      [
                        { id: 'atenciones', label: 'Atenciones' },
                        { id: 'expedientes', label: 'Expedientes' },
                        { id: 'resueltosFavorables', label: 'Resueltos' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setTrendMetric(m.id)}
                        className={`h-8 cursor-pointer border-r border-[var(--rule)] px-3 text-xs font-medium last:border-r-0 whitespace-nowrap ${
                          trendMetric === m.id
                            ? 'bg-[var(--ink)] text-[var(--paper)]'
                            : 'text-[var(--ink)] hover:bg-[var(--paper-raised)]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <MonthlyTrendChart rows={filteredRows} metric={trendMetric} />
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            03 · DISTRIBUCIÓN TERRITORIAL Y ÁMBITOS (FOLIO ROTATED BARS)
        ================================================================ */}
        <section id="territorios" className="spread-section print-break-before">
          <div className="spread-container">
            <div className="spread-spined grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="flex flex-col justify-between gap-6 lg:col-span-5 lg:pr-4">
                <div>
                  <p className="font-data text-[11px] text-[var(--ink-3)]">
                    03 / Peso proporcional
                  </p>
                  <h2
                    className="font-editorial mt-2 font-normal leading-[1.08] tracking-[-0.024em]"
                    style={{ fontSize: 'var(--t-h2)' }}
                  >
                    {rotMode === 'territorio'
                      ? 'Los tres grandes polos de atención'
                      : 'Principales ámbitos de actuación'}
                  </h2>
                  <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-[var(--ink-2)]">
                    {rotMode === 'territorio'
                      ? 'Haz clic sobre cualquiera de las tres columnas para filtrar la memoria completa hacia ese territorio o canal.'
                      : 'Desglose de la demanda por tipo de trámite jurídico, laboral o social dentro de la selección activa.'}
                  </p>

                  {rotatedItems[0] && (
                    <div className="mt-6 border-t border-[var(--rule)] pt-5">
                      <span className="font-data text-[11px] text-[var(--ink-3)]">
                        Mayor concentración
                      </span>
                      <div className="font-editorial mt-1 text-4xl tabular-nums tracking-tight text-[var(--ink)]">
                        {formatPct(rotatedItems[0].share, 1)}
                      </div>
                      <p className="mt-1 text-sm text-[var(--ink-2)]">
                        {rotatedItems[0].label} — {formatNum(rotatedItems[0].value)} atenciones
                      </p>
                    </div>
                  )}
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-xs text-[var(--ink-3)]">Ver por:</span>
                  <div className="flex border border-[var(--ink)]">
                    <button
                      type="button"
                      onClick={() => setRotMode('territorio')}
                      className={`h-8 cursor-pointer border-r border-[var(--rule)] px-3 text-xs font-medium ${
                        rotMode === 'territorio'
                          ? 'bg-[var(--ink)] text-[var(--paper)]'
                          : 'text-[var(--ink)] hover:bg-[var(--paper-raised)]'
                      }`}
                    >
                      Territorios
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotMode('servicio')}
                      className={`h-8 cursor-pointer px-3 text-xs font-medium ${
                        rotMode === 'servicio'
                          ? 'bg-[var(--ink)] text-[var(--paper)]'
                          : 'text-[var(--ink)] hover:bg-[var(--paper-raised)]'
                      }`}
                    >
                      Servicios
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 lg:pl-6">
                <RotatedNumeralBars
                  items={rotatedItems}
                  unitLabel="atenciones"
                  activeLabel={rotMode === 'territorio' && activeTerritory !== 'Todos' ? activeTerritory : undefined}
                  onSelectItem={(label) => {
                    if (rotMode === 'territorio') {
                      setActiveTerritory((prev) => (prev === label ? 'Todos' : label));
                    }
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            04 · MATRIZ DE ACTIVIDAD (MAPA DE CALOR)
        ================================================================ */}
        <section className="spread-section">
          <div className="spread-container">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-data text-[11px] text-[var(--ink-3)]">
                  04 / Intensidad mensual
                </p>
                <h2
                  className="font-editorial mt-2 font-normal leading-[1.08] tracking-[-0.024em]"
                  style={{ fontSize: 'var(--t-h2)' }}
                >
                  Mapa de actividad del ejercicio
                </h2>
              </div>

              <div className="no-print flex border border-[var(--ink)]">
                <button
                  type="button"
                  onClick={() => setHeatMode('territorio')}
                  className={`h-8 cursor-pointer border-r border-[var(--rule)] px-3 text-xs font-medium ${
                    heatMode === 'territorio'
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--ink)] hover:bg-[var(--paper-raised)]'
                  }`}
                >
                  Territorio × Mes
                </button>
                <button
                  type="button"
                  onClick={() => setHeatMode('servicio')}
                  className={`h-8 cursor-pointer px-3 text-xs font-medium ${
                    heatMode === 'servicio'
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--ink)] hover:bg-[var(--paper-raised)]'
                  }`}
                >
                  Servicio × Mes
                </button>
              </div>
            </div>

            <ActivityHeatmap
              rows={heatMode === 'territorio' ? rows : filteredRows}
              mode={heatMode}
              metric="atenciones"
            />
          </div>
        </section>

        {/* ================================================================
            05 · PRESENCIAL VS. REGULARITZA'T ONLINE
        ================================================================ */}
        <section className="spread-section">
          <div className="spread-container">
            <div className="spread-spined grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="flex flex-col justify-between gap-8 lg:col-span-6 lg:pr-4">
                <div>
                  <p className="font-data text-[11px] text-[var(--ink-3)]">
                    05 / Modelo híbrido AMIC + regularitzat.com
                  </p>
                  <h2
                    className="font-editorial mt-2 font-normal leading-[1.08] tracking-[-0.024em]"
                    style={{ fontSize: 'var(--t-h2)' }}
                  >
                    Proximidad territorial y tramitación digital
                  </h2>
                  <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-[var(--ink-2)]">
                    {narrative.textoCanalDigital}
                  </p>
                </div>

                {/* Editorial Pull Quote (whitespace + hairline top/bottom, no thick left bar) */}
                <blockquote className="border-t border-b border-[var(--rule)] py-6">
                  <p className="font-editorial text-xl italic leading-snug text-[var(--ink)] lg:text-2xl">
                    «{narrative.citaDestacada}»
                  </p>
                  <footer className="mt-3 font-data text-[11px] text-[var(--ink-3)]">
                    {narrative.citaAutor}
                  </footer>
                </blockquote>

                <StackedHorizontalChart
                  items={channelSplitItems}
                  primaryLabel="Presencial"
                  secondaryLabel="Telemático (regularitzat.com)"
                  tertiaryLabel="Telefónico"
                />
              </div>

              <div className="flex flex-col justify-center lg:col-span-6 lg:pl-6">
                <EditorialFigure
                  image={digitalImage}
                  aspectClass="aspect-[4/3]"
                  onInspect={(img) => setLightboxImage(img)}
                  onReplace={(img) => openStudio('imagenes', img.id)}
                />
                <div className="mt-6 grid grid-cols-2 gap-6 border-t border-[var(--rule)] pt-5">
                  <div>
                    <div className="font-data text-[11px] text-[var(--ink-3)]">Portal principal</div>
                    <a
                      href="https://www.associacioamic.cat"
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink)] hover:underline"
                    >
                      associacioamic.cat
                      <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                    </a>
                    <p className="mt-1 text-xs text-[var(--ink-2)]">
                      Red de sedes en Cataluña, acogida y asesoría integral.
                    </p>
                  </div>
                  <div>
                    <div className="font-data text-[11px] text-[var(--ink-3)]">Canal online</div>
                    <a
                      href="https://www.regularitzat.com"
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink)] hover:underline"
                    >
                      regularitzat.com
                      <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                    </a>
                    <p className="mt-1 text-xs text-[var(--ink-2)]">
                      Tramitación 100% online en toda España (catalán y castellano).
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            06 · PERFIL DE PERSONAS Y GALERÍA FOTOGRÁFICA TERRITORIAL
        ================================================================ */}
        <section id="galeria" className="spread-section print-break-before">
          <div className="spread-container">
            {/* Demographics top strip */}
            <div className="grid grid-cols-1 gap-8 border-b border-[var(--rule)] pb-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="font-data text-[11px] text-[var(--ink-3)]">
                  06 / Perfil y memoria visual
                </p>
                <h2
                  className="font-editorial mt-2 font-normal leading-[1.08] tracking-[-0.024em]"
                  style={{ fontSize: 'var(--t-h2)' }}
                >
                  Personas atendidas y archivo documental
                </h2>
                <p className="mt-3 max-w-[44ch] text-sm leading-relaxed text-[var(--ink-2)]">
                  Principales procedencias registradas en {activeTerritory === 'Todos' ? 'el conjunto de territorios' : activeTerritory} y distribución de género sobre un total de{' '}
                  <span className="font-data text-[var(--ink)]">{formatNum(kpis.atenciones)}</span> atenciones.
                </p>

                {/* Gender proportion bar */}
                <div className="mt-6">
                  <div className="mb-2 flex justify-between text-xs text-[var(--ink-2)]">
                    <span>Mujeres {formatPct((kpis.mujeres / totalGender) * 100, 1)}</span>
                    <span>Hombres {formatPct((kpis.hombres / totalGender) * 100, 1)}</span>
                    {kpis.otros > 0 && (
                      <span>Otros {formatPct((kpis.otros / totalGender) * 100, 1)}</span>
                    )}
                  </div>
                  <div className="flex h-3 w-full overflow-hidden bg-[var(--neutral-data)]">
                    <div
                      className="h-full bg-[var(--violet)]"
                      style={{ width: `${(kpis.mujeres / totalGender) * 100}%` }}
                    />
                    <div
                      className="h-full bg-[var(--vermilion)]"
                      style={{ width: `${(kpis.hombres / totalGender) * 100}%` }}
                    />
                    {kpis.otros > 0 && (
                      <div
                        className="h-full bg-[var(--magenta)]"
                        style={{ width: `${(kpis.otros / totalGender) * 100}%` }}
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-3 lg:col-span-7 lg:pl-8">
                <div className="font-data mb-1 text-[11px] text-[var(--ink-3)]">
                  Principales regiones de origen
                </div>
                {originItems.map((orig) => (
                  <div key={orig.label} className="grid grid-cols-[150px_1fr_92px] items-center gap-4 text-xs">
                    <span className="truncate font-medium text-[var(--ink)]">{orig.label}</span>
                    <div className="h-2.5 w-full bg-[var(--neutral-data)]/60">
                      <div
                        className="h-full bg-[var(--violet)] transition-all duration-300"
                        style={{ width: `${orig.pct}%` }}
                      />
                    </div>
                    <span className="font-data text-right text-[var(--ink-2)]">
                      {formatPct(orig.pct, 1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Editorial Photo Gallery */}
            <div className="mt-10">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-editorial text-2xl font-normal text-[var(--ink)]">
                    Galería territorial
                  </h3>
                  <p className="mt-1 text-xs text-[var(--ink-3)]">
                    Sustituye las imágenes ilustrativas o sube fotografías reales de actividades, talleres y sedes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openStudio('imagenes')}
                  className="no-print inline-flex h-9 cursor-pointer items-center gap-1.5 border border-[var(--ink)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--paper-raised)] whitespace-nowrap"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Añadir o editar fotos
                </button>
              </div>

              <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                {galleryImages.map((img) => (
                  <EditorialFigure
                    key={img.id}
                    image={img}
                    aspectClass="aspect-[4/3]"
                    compact
                    onInspect={(i) => setLightboxImage(i)}
                    onReplace={(i) => openStudio('imagenes', i.id)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            07 · RED DE SEDES Y CRONOLOGÍA DEL EJERCICIO
        ================================================================ */}
        <section className="spread-section">
          <div className="spread-container">
            <div className="spread-spined grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Offices Directory */}
              <div className="lg:col-span-6 lg:pr-4">
                <p className="font-data text-[11px] text-[var(--ink-3)]">
                  07 / Presencia y contacto
                </p>
                <h2
                  className="font-editorial mt-2 font-normal leading-[1.08] tracking-[-0.024em]"
                  style={{ fontSize: 'var(--t-h2)' }}
                >
                  Sedes y puntos de atención
                </h2>

                <dl className="mt-6 divide-y divide-[var(--rule)] border-t border-b border-[var(--rule)]">
                  {visibleOffices.map((off) => (
                    <div key={off.id} className="py-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <dt className="text-sm font-semibold text-[var(--ink)]">{off.nombre}</dt>
                        <span className="font-data text-[11px] text-[var(--ink-3)]">
                          {off.tipo}
                        </span>
                      </div>
                      <dd className="mt-1.5 flex flex-col gap-1 text-xs text-[var(--ink-2)]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          {off.direccion}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-data">
                          <Phone className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          {off.telefono} · {off.horario}
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Milestones Timeline */}
              <div className="lg:col-span-6 lg:pl-6">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="font-data text-[11px] text-[var(--ink-3)]">
                      Cronología editorial
                    </p>
                    <h3 className="font-editorial mt-2 text-3xl font-normal text-[var(--ink)]">
                      Hitos del año {narrative.ejercicio}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddingMilestone((v) => !v)}
                    className="no-print inline-flex h-8 cursor-pointer items-center gap-1 border border-[var(--ink)] px-2.5 text-xs font-medium hover:bg-[var(--paper-raised)] whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Añadir hito
                  </button>
                </div>

                {addingMilestone && (
                  <div className="no-print mt-4 flex flex-col gap-2 border border-[var(--ink)] bg-[var(--paper-raised)] p-4">
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={newMilestone.fecha}
                        onChange={(e) => setNewMilestone((p) => ({ ...p, fecha: e.target.value }))}
                        placeholder="Mes"
                        className="h-8 border border-[var(--rule)] bg-[var(--paper)] px-2 text-xs"
                      />
                      <input
                        type="text"
                        value={newMilestone.titulo}
                        onChange={(e) => setNewMilestone((p) => ({ ...p, titulo: e.target.value }))}
                        placeholder="Título del hito"
                        className="col-span-2 h-8 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={newMilestone.descripcion}
                      onChange={(e) => setNewMilestone((p) => ({ ...p, descripcion: e.target.value }))}
                      placeholder="Descripción breve..."
                      className="border border-[var(--rule)] bg-[var(--paper)] p-2 text-xs"
                    />
                    <input
                      type="text"
                      value={newMilestone.impacto}
                      onChange={(e) => setNewMilestone((p) => ({ ...p, impacto: e.target.value }))}
                      placeholder="Resultado o impacto observado..."
                      className="h-8 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddMilestone}
                      className="h-8 self-start cursor-pointer bg-[var(--ink)] px-4 text-xs font-medium text-[var(--paper)]"
                    >
                      Guardar hito
                    </button>
                  </div>
                )}

                <ol className="mt-6 divide-y divide-[var(--rule)] border-t border-b border-[var(--rule)]">
                  {visibleMilestones.map((ms) => (
                    <li key={ms.id} className="group py-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-data text-[11px] text-[var(--violet-ink)]">
                          {ms.fecha} · {ms.territorio === 'Todos' ? 'Red global' : ms.territorio}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setMilestones((prev) => prev.filter((item) => item.id !== ms.id))
                          }
                          className="no-print cursor-pointer text-[var(--ink-3)] opacity-0 transition-opacity group-hover:opacity-100 hover:text-[var(--vermilion-ink)]"
                          aria-label={`Eliminar hito ${ms.titulo}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <h4 className="font-editorial mt-1 text-lg font-medium text-[var(--ink)]">
                        {ms.titulo}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--ink-2)]">
                        {ms.descripcion}
                      </p>
                      {ms.impacto && (
                        <p className="mt-1.5 text-xs font-medium text-[var(--ink)]">{ms.impacto}</p>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            08 · ANEXO DE DATOS Y EXPORTACIÓN
        ================================================================ */}
        <section id="datos" className="spread-section print-break-before border-b-0">
          <div className="spread-container">
            <div className="mb-6">
              <p className="font-data text-[11px] text-[var(--ink-3)]">
                08 / Anexo estadístico
              </p>
              <h2
                className="font-editorial mt-2 font-normal leading-[1.08] tracking-[-0.024em]"
                style={{ fontSize: 'var(--t-h2)' }}
              >
                Registro de actuaciones
              </h2>
              <p className="mt-2 max-w-[60ch] text-sm text-[var(--ink-2)]">
                Todas las tablas y gráficos de esta memoria se generan en tiempo real a partir de estas filas. Puedes importar archivos Excel/CSV desde cada territorio o exportar el anexo filtrado.
              </p>
            </div>

            <DataTableSection
              rows={filteredRows}
              activeTerritory={activeTerritory}
              onAddRow={(r) => setRows((prev) => [r, ...prev])}
              onDeleteRow={(id) => setRows((prev) => prev.filter((r) => r.id !== id))}
              onOpenImport={() => openStudio('datos')}
              onPrint={() => window.print()}
            />
          </div>
        </section>
      </main>

      {/* QUIET INSTITUTIONAL COLOPHON / FOOTER */}
      <footer className="border-t border-[var(--ink)] bg-[var(--paper-raised)] py-12">
        <div className="spread-container grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <div className="font-editorial text-xl font-medium text-[var(--ink)]">
              {narrative.entidad}
            </div>
            <p className="mt-2 max-w-[34ch] text-xs leading-relaxed text-[var(--ink-2)]">
              Associació d'Ajuda Mútua d'Immigrants a Catalunya. Edición editorial de memorias de actuación territorial.
            </p>
          </div>

          <div className="flex flex-col gap-1.5 text-xs text-[var(--ink-2)]">
            <div className="font-data mb-1 text-[11px] text-[var(--ink-3)]">Contacto</div>
            <a href="mailto:amic@associacioamic.cat" className="inline-flex items-center gap-1.5 hover:underline">
              <Mail className="h-3.5 w-3.5 opacity-60" />
              amic@associacioamic.cat
            </a>
            <span className="font-data">Tel. 93 304 68 41 · WhatsApp 680 80 87 56</span>
            <span>Rambla del Raval, 29-35 · 08001 Barcelona</span>
          </div>

          <div className="flex flex-col gap-1.5 text-xs text-[var(--ink-2)]">
            <div className="font-data mb-1 text-[11px] text-[var(--ink-3)]">Portales oficiales</div>
            <a href="https://www.associacioamic.cat" target="_blank" rel="noreferrer" className="hover:underline">
              www.associacioamic.cat
            </a>
            <a href="https://www.regularitzat.com" target="_blank" rel="noreferrer" className="hover:underline">
              www.regularitzat.com
            </a>
            <div className="no-print mt-2">
              <button
                type="button"
                onClick={() => openStudio('tema')}
                className="cursor-pointer underline underline-offset-2 hover:text-[var(--ink)]"
              >
                Cambiar paleta editorial o guardar respaldo
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* STUDIO DRAWER */}
      <StudioDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => {
          setDrawerOpen(false);
          setFocusedImageId(null);
        }}
        theme={theme}
        onThemeChange={handleThemeChange}
        rows={rows}
        onImportRows={handleImportRows}
        onResetRows={() => {
          setRows(DEFAULT_ROWS);
          setActiveTerritory('Todos');
          setNarrative((prev) => ({ ...prev, mostrarAvisoEjemplo: true }));
        }}
        images={images}
        onUpdateImage={(id, patch) =>
          setImages((prev) => prev.map((img) => (img.id === id ? { ...img, ...patch } : img)))
        }
        onAddImage={(img) => setImages((prev) => [...prev, img])}
        onDeleteImage={(id) => setImages((prev) => prev.filter((i) => i.id !== id))}
        onResetImages={() => setImages(DEFAULT_IMAGES)}
        focusedImageId={focusedImageId}
        narrative={narrative}
        onUpdateNarrative={(patch) => setNarrative((prev) => ({ ...prev, ...patch }))}
        territories={territories}
        onRestoreBackup={handleRestoreBackup}
        onPrint={() => window.print()}
        onBuildBackupPayload={() => ({
          version: 1,
          exportedAt: new Date().toISOString(),
          theme,
          rows,
          images,
          narrative,
          milestones,
        })}
      />

      {/* LIGHTBOX */}
      {lightboxImage && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6"
          onClick={() => setLightboxImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-5 right-5 inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-white/40 text-white hover:bg-white hover:text-black"
            aria-label="Cerrar vista ampliada"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="flex max-h-[90vh] max-w-5xl flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxImage.src}
              alt={lightboxImage.title}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] w-auto object-contain"
            />
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-4 text-white/90">
              <p className="font-editorial italic text-sm">{lightboxImage.caption}</p>
              <span className="font-data text-xs text-white/65">{lightboxImage.credit}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
