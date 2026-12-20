import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, FileSpreadsheet, Plus, Printer, Search, Trash2, Upload } from 'lucide-react';
import type { ActivityRow, ChannelType } from '../types';
import { exportRowsToCsv, exportRowsToExcel, formatNum } from '../utils/spreadsheet';

type SortKey = 'territorio' | 'mes' | 'servicio' | 'canal' | 'atenciones' | 'expedientes' | 'resueltosFavorables';

interface DataTableSectionProps {
  rows: ActivityRow[];
  activeTerritory: string;
  onAddRow: (row: ActivityRow) => void;
  onDeleteRow: (id: string) => void;
  onOpenImport: () => void;
  onPrint: () => void;
}

export function DataTableSection({
  rows,
  activeTerritory,
  onAddRow,
  onDeleteRow,
  onOpenImport,
  onPrint,
}: DataTableSectionProps) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('atenciones');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const [adding, setAdding] = useState(false);

  // Quick manual row form
  const [newRow, setNewRow] = useState({
    territorio: activeTerritory === 'Todos' ? 'Barcelona' : activeTerritory,
    oficina: activeTerritory === 'Todos' ? 'Seu Central · El Raval' : activeTerritory,
    mes: 'Enero',
    servicio: 'Extranjería y Regularización',
    canal: 'Presencial' as ChannelType,
    atenciones: 20,
    expedientes: 12,
    resueltosFavorables: 10,
    origenPrincipal: 'América Latina',
  });

  const pageSize = 12;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? rows.filter(
          (r) =>
            r.territorio.toLowerCase().includes(q) ||
            r.oficina.toLowerCase().includes(q) ||
            r.mes.toLowerCase().includes(q) ||
            r.servicio.toLowerCase().includes(q) ||
            r.origenPrincipal.toLowerCase().includes(q) ||
            r.canal.toLowerCase().includes(q)
        )
      : rows;

    return [...base].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb), 'es')
        : String(vb).localeCompare(String(va), 'es');
    });
  }, [rows, query, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const visible = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir(key === 'territorio' || key === 'mes' || key === 'servicio' || key === 'canal' ? 'asc' : 'desc');
    }
    setPage(0);
  };

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, r) => ({
          atenciones: acc.atenciones + r.atenciones,
          expedientes: acc.expedientes + r.expedientes,
          resueltos: acc.resueltos + r.resueltosFavorables,
        }),
        { atenciones: 0, expedientes: 0, resueltos: 0 }
      ),
    [filtered]
  );

  const handleSaveManual = () => {
    const att = Math.max(1, Number(newRow.atenciones) || 1);
    const exp = Math.max(0, Number(newRow.expedientes) || 0);
    const res = Math.min(exp || att, Math.max(0, Number(newRow.resueltosFavorables) || 0));
    onAddRow({
      id: `manual-${Date.now()}`,
      territorio: newRow.territorio.trim() || 'Barcelona',
      oficina: newRow.oficina.trim() || newRow.territorio.trim() || 'Barcelona',
      mes: newRow.mes,
      servicio: newRow.servicio.trim() || 'Extranjería y Regularización',
      canal: newRow.canal,
      atenciones: att,
      expedientes: exp,
      resueltosFavorables: res,
      mujeres: Math.round(att * 0.5),
      hombres: att - Math.round(att * 0.5),
      otros: 0,
      origenPrincipal: newRow.origenPrincipal.trim() || 'No especificado',
    });
    setAdding(false);
    setPage(0);
  };

  const fileSlug =
    activeTerritory === 'Todos'
      ? 'todos-territorios'
      : activeTerritory.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-3)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Filtrar por mes, servicio, sede u origen..."
            className="h-10 w-full border border-[var(--rule)] bg-[var(--paper-raised)] pr-3 pl-9 text-xs text-[var(--ink)] placeholder:text-[var(--ink-3)] focus:border-[var(--ink)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 bg-[var(--ink)] px-3.5 text-xs font-medium text-[var(--paper)] hover:opacity-90 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            Importar Excel/CSV
          </button>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-[var(--ink)] px-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--paper-raised)] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Añadir fila
          </button>
          <button
            type="button"
            onClick={() => exportRowsToExcel(filtered, `memoria-amic-${fileSlug}.xlsx`)}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-[var(--rule)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Excel
          </button>
          <button
            type="button"
            onClick={() => exportRowsToCsv(filtered, `memoria-amic-${fileSlug}.csv`)}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-[var(--rule)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-[var(--rule)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* Inline quick add row */}
      {adding && (
        <div className="no-print grid grid-cols-2 gap-3 border border-[var(--ink)] bg-[var(--paper-raised)] p-4 sm:grid-cols-4">
          <input
            type="text"
            value={newRow.territorio}
            onChange={(e) => setNewRow((p) => ({ ...p, territorio: e.target.value }))}
            placeholder="Territorio"
            className="h-9 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
          />
          <input
            type="text"
            value={newRow.mes}
            onChange={(e) => setNewRow((p) => ({ ...p, mes: e.target.value }))}
            placeholder="Mes"
            className="h-9 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
          />
          <input
            type="text"
            value={newRow.servicio}
            onChange={(e) => setNewRow((p) => ({ ...p, servicio: e.target.value }))}
            placeholder="Servicio"
            className="h-9 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
          />
          <select
            value={newRow.canal}
            onChange={(e) => setNewRow((p) => ({ ...p, canal: e.target.value as ChannelType }))}
            className="h-9 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
          >
            <option value="Presencial">Presencial</option>
            <option value="Telemático">Telemático</option>
            <option value="Telefónico">Telefónico</option>
          </select>
          <input
            type="number"
            min={0}
            value={newRow.atenciones}
            onChange={(e) => setNewRow((p) => ({ ...p, atenciones: Number(e.target.value) }))}
            placeholder="Atenciones"
            className="font-data h-9 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
          />
          <input
            type="number"
            min={0}
            value={newRow.expedientes}
            onChange={(e) => setNewRow((p) => ({ ...p, expedientes: Number(e.target.value) }))}
            placeholder="Expedientes"
            className="font-data h-9 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
          />
          <input
            type="number"
            min={0}
            value={newRow.resueltosFavorables}
            onChange={(e) => setNewRow((p) => ({ ...p, resueltosFavorables: Number(e.target.value) }))}
            placeholder="Resueltos"
            className="font-data h-9 border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-xs"
          />
          <button
            type="button"
            onClick={handleSaveManual}
            className="h-9 cursor-pointer bg-[var(--violet)] text-xs font-medium text-[var(--on-violet)] hover:opacity-95"
          >
            Guardar registro
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto border-t border-b border-[var(--ink)]">
        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--ink)] bg-[var(--paper-raised)] text-[11px] text-[var(--ink-2)]">
              {[
                { key: 'territorio', label: 'Territorio', align: 'left' },
                { key: 'mes', label: 'Mes', align: 'left' },
                { key: 'servicio', label: 'Servicio / ámbito', align: 'left' },
                { key: 'canal', label: 'Canal', align: 'left' },
                { key: 'atenciones', label: 'Atenciones', align: 'right' },
                { key: 'expedientes', label: 'Expedientes', align: 'right' },
                { key: 'resueltosFavorables', label: 'Resueltos', align: 'right' },
              ].map((col) => (
                <th
                  key={col.key}
                  className={`px-3 py-2.5 font-medium ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key as SortKey)}
                    className={`inline-flex cursor-pointer items-center gap-1 hover:text-[var(--ink)] ${
                      col.align === 'right' ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <span>{col.label}</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </th>
              ))}
              <th className="px-3 py-2.5 font-medium">Origen</th>
              <th className="no-print w-10 px-2 py-2.5" aria-label="Acciones" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-[var(--ink-3)]">
                  No hay registros que coincidan con «{query}».
                </td>
              </tr>
            ) : (
              visible.map((r) => (
                <tr key={r.id} className="hover:bg-[var(--paper-raised)]">
                  <td className="px-3 py-2.5 font-medium text-[var(--ink)]">{r.territorio}</td>
                  <td className="px-3 py-2.5 text-[var(--ink-2)]">{r.mes}</td>
                  <td className="px-3 py-2.5 text-[var(--ink-2)]">{r.servicio}</td>
                  <td className="px-3 py-2.5 text-[var(--ink-3)]">{r.canal}</td>
                  <td className="font-data px-3 py-2.5 text-right text-[var(--ink)]">
                    {formatNum(r.atenciones)}
                  </td>
                  <td className="font-data px-3 py-2.5 text-right text-[var(--ink-2)]">
                    {formatNum(r.expedientes)}
                  </td>
                  <td className="font-data px-3 py-2.5 text-right text-[var(--ink-2)]">
                    {formatNum(r.resueltosFavorables)}
                  </td>
                  <td className="px-3 py-2.5 text-[var(--ink-3)]">{r.origenPrincipal}</td>
                  <td className="no-print px-2 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteRow(r.id)}
                      className="cursor-pointer p-1 text-[var(--ink-3)] hover:text-[var(--vermilion-ink)]"
                      aria-label={`Eliminar fila de ${r.territorio} ${r.mes}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr className="border-t border-[var(--ink)] bg-[var(--paper-raised)] font-medium text-[var(--ink)]">
              <td colSpan={4} className="px-3 py-2.5 text-xs">
                Total filtrado ({filtered.length} registros)
              </td>
              <td className="font-data px-3 py-2.5 text-right">{formatNum(totals.atenciones)}</td>
              <td className="font-data px-3 py-2.5 text-right">{formatNum(totals.expedientes)}</td>
              <td className="font-data px-3 py-2.5 text-right">{formatNum(totals.resueltos)}</td>
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="no-print flex items-center justify-between text-xs text-[var(--ink-2)]">
          <span className="font-data">
            Página {safePage + 1} de {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="h-8 cursor-pointer border border-[var(--rule)] px-3 hover:border-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="h-8 cursor-pointer border border-[var(--rule)] px-3 hover:border-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
