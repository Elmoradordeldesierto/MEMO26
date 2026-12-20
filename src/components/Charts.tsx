import { useMemo, useState } from 'react';
import type { ActivityRow } from '../types';
import { formatNum, formatPct, sortMonths } from '../utils/spreadsheet';

export type MetricKey = 'atenciones' | 'expedientes' | 'resueltosFavorables';

const METRIC_LABELS: Record<MetricKey, string> = {
  atenciones: 'Atenciones',
  expedientes: 'Expedientes',
  resueltosFavorables: 'Resueltos favorables',
};

interface MonthlyTrendChartProps {
  rows: ActivityRow[];
  metric: MetricKey;
}

export function MonthlyTrendChart({ rows, metric }: MonthlyTrendChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  const series = useMemo(() => {
    const map = new Map<
      string,
      { mes: string; presencial: number; telematico: number; telefonico: number; total: number }
    >();
    rows.forEach((r) => {
      const curr = map.get(r.mes) || {
        mes: r.mes,
        presencial: 0,
        telematico: 0,
        telefonico: 0,
        total: 0,
      };
      const val = r[metric];
      if (r.canal === 'Telemático') curr.telematico += val;
      else if (r.canal === 'Telefónico') curr.telefonico += val;
      else curr.presencial += val;
      curr.total += val;
      map.set(r.mes, curr);
    });
    const orderedMonths = sortMonths(Array.from(map.keys()));
    return orderedMonths.map((m) => map.get(m)!);
  }, [rows, metric]);

  if (series.length === 0) {
    return (
      <div className="border border-[var(--rule)] bg-[var(--paper-raised)] p-8 text-sm text-[var(--ink-3)]">
        No hay datos suficientes para trazar la evolución mensual.
      </div>
    );
  }

  const width = 680;
  const height = 290;
  const pad = { top: 20, right: 20, bottom: 38, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    10,
    ...series.map((d) => Math.max(d.presencial, d.telematico, d.telefonico))
  );
  const niceMax = Math.ceil(maxVal / 50) * 50 || maxVal;

  const xPos = (i: number) =>
    series.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (series.length - 1)) * plotW;
  const yPos = (v: number) => pad.top + plotH - (v / niceMax) * plotH;

  const buildPath = (key: 'presencial' | 'telematico' | 'telefonico') =>
    series.map((d, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(d[key]).toFixed(1)}`).join(' ');

  const areaPath = (key: 'presencial' | 'telematico') => {
    const line = buildPath(key);
    const lastX = xPos(series.length - 1).toFixed(1);
    const firstX = xPos(0).toFixed(1);
    const baseY = (pad.top + plotH).toFixed(1);
    return `${line} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  };

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(niceMax * t));
  const activeDatum = series.find((s) => s.mes === hoveredMonth) || series[series.length - 1];

  return (
    <div className="flex flex-col">
      {/* Interactive Legend & Active Readout */}
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--rule)] pb-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-[var(--ink-2)]">
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-2 w-4 bg-[var(--violet)]" aria-hidden="true" />
            Presencial (AMIC)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-2 w-4 bg-[var(--vermilion)]" aria-hidden="true" />
            Telemático (regularitzat.com)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[var(--magenta)]" aria-hidden="true" />
            Telefónico
          </span>
        </div>
        {activeDatum && (
          <div className="font-data text-[11px] text-[var(--ink)]">
            {activeDatum.mes} · Total {formatNum(activeDatum.total)} ({METRIC_LABELS[metric].toLowerCase()})
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto w-full min-w-[440px]"
          role="img"
          aria-label={`Evolución mensual de ${METRIC_LABELS[metric]} por canal`}
          onMouseLeave={() => setHoveredMonth(null)}
        >
          {/* Horizontal gridlines */}
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={yPos(t)}
                y2={yPos(t)}
                stroke="var(--rule)"
                strokeWidth={t === 0 ? 1.2 : 0.7}
                strokeDasharray={t === 0 ? undefined : '2 3'}
              />
              <text
                x={pad.left - 8}
                y={yPos(t) + 4}
                textAnchor="end"
                fill="var(--ink-3)"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {formatNum(t)}
              </text>
            </g>
          ))}

          {/* Subtle area fills */}
          {series.length > 1 && (
            <>
              <path d={areaPath('presencial')} fill="var(--violet)" fillOpacity="0.08" />
              <path d={areaPath('telematico')} fill="var(--vermilion)" fillOpacity="0.06" />
            </>
          )}

          {/* Lines */}
          <path
            d={buildPath('presencial')}
            fill="none"
            stroke="var(--violet)"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d={buildPath('telematico')}
            fill="none"
            stroke="var(--vermilion)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d={buildPath('telefonico')}
            fill="none"
            stroke="var(--magenta)"
            strokeWidth="1.6"
            strokeDasharray="4 4"
            strokeLinejoin="round"
          />

          {/* Interactive hit bands & dots */}
          {series.map((d, i) => {
            const x = xPos(i);
            const isHovered = hoveredMonth === d.mes;
            const bandW = series.length > 1 ? plotW / (series.length - 1) : plotW;
            return (
              <g
                key={d.mes}
                onMouseEnter={() => setHoveredMonth(d.mes)}
                onFocus={() => setHoveredMonth(d.mes)}
                tabIndex={0}
                className="cursor-pointer outline-none"
                aria-label={`${d.mes}: Presencial ${d.presencial}, Telemático ${d.telematico}, Telefónico ${d.telefonico}`}
              >
                {isHovered && (
                  <line
                    x1={x}
                    x2={x}
                    y1={pad.top}
                    y2={pad.top + plotH}
                    stroke="var(--ink)"
                    strokeWidth="1"
                    strokeOpacity="0.35"
                  />
                )}
                <circle
                  cx={x}
                  cy={yPos(d.presencial)}
                  r={isHovered ? 4.8 : 3}
                  fill="var(--paper)"
                  stroke="var(--violet)"
                  strokeWidth="2"
                />
                <circle
                  cx={x}
                  cy={yPos(d.telematico)}
                  r={isHovered ? 4.5 : 2.8}
                  fill="var(--paper)"
                  stroke="var(--vermilion)"
                  strokeWidth="2"
                />
                <text
                  x={x}
                  y={height - 14}
                  textAnchor="middle"
                  fill={isHovered ? 'var(--ink)' : 'var(--ink-3)'}
                  fontWeight={isHovered ? 600 : 400}
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {d.mes.slice(0, 3)}
                </text>
                <rect
                  x={x - bandW / 2}
                  y={pad.top}
                  width={bandW}
                  height={plotH + 24}
                  fill="transparent"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Caption & Accessible Data Table Toggle */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-3">
        <span className="text-xs text-[var(--ink-3)]">
          Hover sobre cada mes para inspeccionar el desglose exacto por canal.
        </span>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          className="no-print h-8 cursor-pointer border border-[var(--ink)] bg-transparent px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--paper-raised)] whitespace-nowrap"
        >
          {showTable ? 'Ocultar tabla' : 'Ver tabla de datos'}
        </button>
      </div>

      {showTable && (
        <div className="mt-4 overflow-x-auto border border-[var(--rule)] bg-[var(--paper-raised)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ink)] text-[11px] text-[var(--ink-2)]">
                <th className="px-3 py-2 font-medium">Mes</th>
                <th className="px-3 py-2 text-right font-medium">Presencial</th>
                <th className="px-3 py-2 text-right font-medium">Telemático</th>
                <th className="px-3 py-2 text-right font-medium">Telefónico</th>
                <th className="px-3 py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="font-data divide-y divide-[var(--rule)]">
              {series.map((s) => (
                <tr key={s.mes}>
                  <td className="px-3 py-1.5 font-sans text-[var(--ink)]">{s.mes}</td>
                  <td className="px-3 py-1.5 text-right">{formatNum(s.presencial)}</td>
                  <td className="px-3 py-1.5 text-right">{formatNum(s.telematico)}</td>
                  <td className="px-3 py-1.5 text-right">{formatNum(s.telefonico)}</td>
                  <td className="px-3 py-1.5 text-right font-medium text-[var(--ink)]">
                    {formatNum(s.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface RotatedBarsProps {
  items: { label: string; value: number; share: number; sub?: string }[];
  unitLabel: string;
  onSelectItem?: (label: string) => void;
  activeLabel?: string;
}

export function RotatedNumeralBars({
  items,
  unitLabel,
  onSelectItem,
  activeLabel,
}: RotatedBarsProps) {
  const top3 = items.slice(0, 3);
  const maxVal = Math.max(1, ...top3.map((i) => i.value));
  const fills = ['var(--violet)', 'var(--vermilion)', 'var(--magenta)'];
  const textOnFill = ['var(--on-violet)', 'var(--on-vermilion)', 'var(--on-magenta)'];

  if (top3.length === 0) {
    return (
      <div className="border border-[var(--rule)] p-6 text-sm text-[var(--ink-3)]">
        Sin registros para mostrar en las barras proporcionales.
      </div>
    );
  }

  return (
    <div className="w-full">
      <div
        className="grid items-end border-b-[1.5px] border-[var(--ink)]"
        style={{
          gridTemplateColumns: `repeat(${top3.length}, minmax(0, 1fr))`,
          height: 'clamp(280px, 44svh, 400px)',
        }}
      >
        {top3.map((item, idx) => {
          const ratio = Math.max(0.18, item.value / maxVal);
          const pctLabel = `${Math.round(item.share)}%`;
          const isSelected = activeLabel === item.label;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectItem?.(item.label)}
              className={`group relative block h-full cursor-pointer border-0 bg-transparent p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet-ink)] ${
                idx < top3.length - 1 ? 'border-r border-[var(--rule)]' : ''
              }`}
              title={`${item.label}: ${formatNum(item.value)} ${unitLabel} (${formatPct(item.share)})`}
            >
              {/* Colored fill proportional to value */}
              <div
                className="absolute inset-x-0 bottom-0 transition-transform duration-500 ease-out group-hover:brightness-95"
                style={{
                  height: `${Math.round(ratio * 100)}%`,
                  backgroundColor: fills[idx % fills.length],
                  opacity: activeLabel && !isSelected ? 0.52 : 1,
                }}
              />
              {/* Rotated dark numeral layer (visible on paper above bar) */}
              <div className="pointer-events-none absolute bottom-2 left-2 z-10 h-0 w-0 overflow-visible">
                <span className="rot-num-text text-[var(--ink)]">{pctLabel}</span>
              </div>
              {/* Rotated contrasting numeral layer clipped inside bar */}
              <div
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  clipPath: `inset(${Math.round((1 - ratio) * 100)}% 0 0 0)`,
                }}
              >
                <div className="absolute bottom-2 left-2 h-0 w-0 overflow-visible">
                  <span
                    className="rot-num-text"
                    style={{ color: textOnFill[idx % textOnFill.length] }}
                  >
                    {pctLabel}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Labels beneath columns */}
      <div
        className="grid pt-3"
        style={{
          gridTemplateColumns: `repeat(${top3.length}, minmax(0, 1fr))`,
        }}
      >
        {top3.map((item) => (
          <div key={item.label} className="pr-3">
            <div className="text-sm font-semibold leading-snug text-[var(--ink)]">{item.label}</div>
            <div className="font-data mt-0.5 text-xs text-[var(--ink-2)]">
              {formatNum(item.value)} {unitLabel}
            </div>
            {item.sub && <div className="mt-0.5 text-[11px] text-[var(--ink-3)]">{item.sub}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

interface ActivityHeatmapProps {
  rows: ActivityRow[];
  mode: 'territorio' | 'servicio';
  metric: MetricKey;
}

export function ActivityHeatmap({ rows, mode, metric }: ActivityHeatmapProps) {
  const [hovered, setHovered] = useState<{ row: string; mes: string; val: number; pct: number } | null>(null);

  const { rowLabels, months, matrix, maxCell, totalAll } = useMemo(() => {
    const rSet = new Set<string>();
    const mSet = new Set<string>();
    const cellMap = new Map<string, number>();
    let total = 0;

    rows.forEach((r) => {
      const rKey = mode === 'territorio' ? r.territorio : r.servicio;
      rSet.add(rKey);
      mSet.add(r.mes);
      const val = r[metric];
      const key = `${rKey}||${r.mes}`;
      cellMap.set(key, (cellMap.get(key) || 0) + val);
      total += val;
    });

    const rowTotals = Array.from(rSet).map((label) => {
      let sum = 0;
      mSet.forEach((m) => {
        sum += cellMap.get(`${label}||${m}`) || 0;
      });
      return { label, sum };
    });
    rowTotals.sort((a, b) => b.sum - a.sum);

    const orderedMonths = sortMonths(Array.from(mSet));
    let maxVal = 0;
    const mat = rowTotals.map(({ label, sum }) => {
      const vals = orderedMonths.map((m) => {
        const v = cellMap.get(`${label}||${m}`) || 0;
        if (v > maxVal) maxVal = v;
        return v;
      });
      return { label, sum, vals };
    });

    return {
      rowLabels: rowTotals.map((r) => r.label),
      months: orderedMonths,
      matrix: mat,
      maxCell: Math.max(1, maxVal),
      totalAll: Math.max(1, total),
    };
  }, [rows, mode, metric]);

  const cellStyle = (val: number) => {
    const ratio = val / maxCell;
    if (val === 0) return { bg: 'var(--paper-raised)', color: 'var(--ink-3)' };
    if (ratio < 0.2) return { bg: 'var(--violet-100)', color: 'var(--ink)' };
    if (ratio < 0.4) return { bg: 'var(--violet-200)', color: 'var(--ink)' };
    if (ratio < 0.6) return { bg: 'var(--violet-300)', color: 'var(--ink)' };
    if (ratio < 0.8) return { bg: 'var(--violet-500)', color: 'var(--white)' };
    return { bg: 'var(--violet-600)', color: 'var(--white)' };
  };

  if (rowLabels.length === 0 || months.length === 0) return null;

  return (
    <div className="flex flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="font-data text-[11px] text-[var(--ink-2)]">
          {hovered
            ? `${hovered.row} · ${hovered.mes}: ${formatNum(hovered.val)} (${formatPct(hovered.pct)} del total)`
            : 'Pasa el cursor por cualquier celda para consultar su peso sobre el ejercicio.'}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-3)]">
          <span>Menor</span>
          {['--violet-100', '--violet-200', '--violet-300', '--violet-500', '--violet-600'].map(
            (token) => (
              <span
                key={token}
                className="inline-block h-3 w-4 border border-[var(--rule)]"
                style={{ backgroundColor: `var(${token})` }}
                aria-hidden="true"
              />
            )
          )}
          <span>Mayor</span>
        </div>
      </div>

      <div className="overflow-x-auto border-t border-b border-[var(--ink)]">
        <table className="w-full min-w-[680px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--rule)] bg-[var(--paper-raised)] text-[11px] text-[var(--ink-2)]">
              <th className="w-52 px-3 py-2.5 text-left font-medium">
                {mode === 'territorio' ? 'Territorio / canal' : 'Ámbito de servicio'}
              </th>
              {months.map((m) => (
                <th key={m} className="px-1.5 py-2.5 text-center font-data font-normal">
                  {m.slice(0, 3)}
                </th>
              ))}
              <th className="px-3 py-2.5 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            {matrix.map((row) => (
              <tr key={row.label}>
                <td className="px-3 py-2.5 font-medium text-[var(--ink)]">{row.label}</td>
                {row.vals.map((val, mIdx) => {
                  const st = cellStyle(val);
                  const mes = months[mIdx];
                  const isHov = hovered?.row === row.label && hovered?.mes === mes;
                  return (
                    <td key={mes} className="p-0.5">
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHovered({
                            row: row.label,
                            mes,
                            val,
                            pct: (val / totalAll) * 100,
                          })
                        }
                        onFocus={() =>
                          setHovered({
                            row: row.label,
                            mes,
                            val,
                            pct: (val / totalAll) * 100,
                          })
                        }
                        onMouseLeave={() => setHovered(null)}
                        className={`font-data flex h-10 w-full cursor-pointer items-center justify-center text-[11px] transition-transform duration-150 ${
                          isHov ? 'ring-2 ring-[var(--ink)]' : ''
                        }`}
                        style={{ backgroundColor: st.bg, color: st.color }}
                        aria-label={`${row.label} en ${mes}: ${formatNum(val)}`}
                      >
                        {val > 0 ? formatNum(val) : '—'}
                      </button>
                    </td>
                  );
                })}
                <td className="font-data px-3 py-2.5 text-right font-medium text-[var(--ink)]">
                  {formatNum(row.sum)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface HorizontalComparisonProps {
  items: { label: string; primary: number; secondary: number; tertiary?: number; meta?: string }[];
  primaryLabel: string;
  secondaryLabel: string;
  tertiaryLabel?: string;
}

export function StackedHorizontalChart({
  items,
  primaryLabel,
  secondaryLabel,
  tertiaryLabel,
}: HorizontalComparisonProps) {
  const maxTotal = Math.max(
    1,
    ...items.map((i) => i.primary + i.secondary + (i.tertiary || 0))
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4 border-b border-[var(--rule)] pb-2.5 text-xs text-[var(--ink-2)]">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 bg-[var(--violet)]" aria-hidden="true" />
          {primaryLabel}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 bg-[var(--vermilion)]" aria-hidden="true" />
          {secondaryLabel}
        </span>
        {tertiaryLabel && (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 bg-[var(--magenta)]" aria-hidden="true" />
            {tertiaryLabel}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3.5">
        {items.map((item) => {
          const total = item.primary + item.secondary + (item.tertiary || 0);
          const pW = (item.primary / maxTotal) * 100;
          const sW = (item.secondary / maxTotal) * 100;
          const tW = ((item.tertiary || 0) / maxTotal) * 100;
          return (
            <div key={item.label} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-4 text-xs">
                <span className="font-medium text-[var(--ink)]">{item.label}</span>
                <span className="font-data text-[var(--ink-2)]">
                  {formatNum(total)} {item.meta ? `· ${item.meta}` : ''}
                </span>
              </div>
              <div className="flex h-5 w-full overflow-hidden bg-[var(--neutral-data)]/50">
                {pW > 0 && (
                  <div
                    className="h-full bg-[var(--violet)] transition-all duration-300"
                    style={{ width: `${pW}%` }}
                    title={`${primaryLabel}: ${formatNum(item.primary)}`}
                  />
                )}
                {sW > 0 && (
                  <div
                    className="h-full bg-[var(--vermilion)] transition-all duration-300"
                    style={{ width: `${sW}%` }}
                    title={`${secondaryLabel}: ${formatNum(item.secondary)}`}
                  />
                )}
                {tW > 0 && (
                  <div
                    className="h-full bg-[var(--magenta)] transition-all duration-300"
                    style={{ width: `${tW}%` }}
                    title={`${tertiaryLabel}: ${formatNum(item.tertiary || 0)}`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
