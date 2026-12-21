import { useMemo, useState } from 'react';
import {
  Search,
  LayoutGrid,
  Table2,
  Pencil,
  Trash2,
  Plus,
} from 'lucide-react';
import {
  CONTENT_PLATFORMS,
  CONTENT_STATUSES,
  STATUS_STYLES,
  type ContentItem,
  type ContentStatus,
} from '../types/content';
import { formatIndonesianDate } from '../utils/date';

interface StatusTrackerViewProps {
  items: ContentItem[];
  onStatusChange: (id: string, nextStatus: ContentStatus) => void;
  onInspectItem: (item: ContentItem) => void;
  onEditItem: (item: ContentItem) => void;
  onDeleteItem: (item: ContentItem) => void;
  onAddIdea: () => void;
}

export function StatusTrackerView({
  items,
  onStatusChange,
  onInspectItem,
  onEditItem,
  onDeleteItem,
  onAddIdea,
}: StatusTrackerViewProps) {
  const [layoutMode, setLayoutMode] = useState<'kanban' | 'table'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState('Semua');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ContentStatus | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchPlatform =
        platformFilter === 'Semua' || item.platform === platformFilter;
      return matchQuery && matchPlatform;
    });
  }, [items, searchQuery, platformFilter]);

  const handleDropOnColumn = (status: ContentStatus) => {
    setDragOverColumn(null);
    if (!draggedId) return;
    const found = items.find((i) => i.id === draggedId);
    if (found && found.status !== status) {
      onStatusChange(draggedId, status);
    }
    setDraggedId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display">
            Content Status Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau dan perbarui progres pengerjaan konten dari Ide hingga Sudah Dipublikasikan.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddIdea}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Tambah Konten
        </button>
      </div>

      {/* Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul konten..."
              aria-label="Cari konten di tracker"
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <select
            aria-label="Filter platform tracker"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="Semua">Semua Platform</option>
            {CONTENT_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex items-center rounded-lg bg-slate-100 p-1 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setLayoutMode('kanban')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              layoutMode === 'kanban'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Kanban Board
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              layoutMode === 'table'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Tabel
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      {layoutMode === 'kanban' && (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-5 gap-4 min-w-[1120px]">
            {CONTENT_STATUSES.map((statusName) => {
              const colItems = filteredItems.filter((i) => i.status === statusName);
              const style = STATUS_STYLES[statusName];
              const isOver = dragOverColumn === statusName;

              return (
                <section
                  key={statusName}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverColumn(statusName);
                  }}
                  onDragLeave={() => setDragOverColumn(null)}
                  onDrop={() => handleDropOnColumn(statusName)}
                  className={`flex flex-col rounded-xl border p-3 min-h-[460px] transition-colors ${
                    isOver
                      ? 'border-blue-400 bg-blue-50/50'
                      : 'border-slate-200 bg-slate-50/80'
                  }`}
                >
                  <div className="flex items-center justify-between px-1 pb-3 mb-2 border-b border-slate-200/70">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`h-2 w-2 rounded-full shrink-0 ${style.bar}`} />
                      <h2 className="text-xs font-semibold text-slate-800 truncate">
                        {statusName}
                      </h2>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-500">
                      {colItems.length}
                    </span>
                  </div>

                  <div className="space-y-2.5 flex-1">
                    {colItems.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-200 py-8 px-3 text-center text-xs text-slate-400">
                        Tarik konten ke sini
                      </div>
                    ) : (
                      colItems.map((item) => (
                        <article
                          key={item.id}
                          draggable
                          onDragStart={() => setDraggedId(item.id)}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverColumn(null);
                          }}
                          className={`rounded-lg border border-slate-200 bg-white p-3.5 cursor-grab active:cursor-grabbing hover:border-blue-300 transition-colors ${
                            draggedId === item.id ? 'opacity-50' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                            <span className="font-medium text-blue-700 truncate">
                              {item.platform}
                            </span>
                            <span className="truncate">{item.format}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onInspectItem(item)}
                            className="mt-1.5 text-left w-full focus:outline-none group"
                          >
                            <h3 className="text-xs font-semibold text-slate-900 leading-snug group-hover:text-blue-700 transition-colors line-clamp-2">
                              {item.title}
                            </h3>
                          </button>

                          <p className="mt-2 font-mono text-[11px] tabular-nums text-slate-500">
                            {item.publicationDate
                              ? `${formatIndonesianDate(item.publicationDate)} · ${
                                  item.publicationTime || '09:00'
                                }`
                              : 'Belum dijadwalkan'}
                          </p>

                          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
                            <select
                              aria-label={`Ubah status ${item.title}`}
                              value={item.status}
                              onChange={(e) =>
                                onStatusChange(item.id, e.target.value as ContentStatus)
                              }
                              className="flex-1 min-w-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                            >
                              {CONTENT_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => onEditItem(item)}
                              aria-label={`Edit ${item.title}`}
                              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* Table View */}
      {layoutMode === 'table' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Judul Konten</th>
                  <th className="py-3 px-4">Platform & Format</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Jadwal Tayang</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-sm text-slate-500">
                      Tidak ada data konten yang cocok dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const st = STATUS_STYLES[item.status];
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3 px-4 max-w-xs">
                          <button
                            type="button"
                            onClick={() => onInspectItem(item)}
                            className="text-left font-medium text-slate-900 hover:text-blue-700 transition-colors line-clamp-1"
                          >
                            {item.title}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          <span className="font-medium text-slate-800">
                            {item.platform}
                          </span>{' '}
                          · {item.format}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                          {item.publicationDate
                            ? `${formatIndonesianDate(item.publicationDate)} · ${
                                item.publicationTime || '09:00'
                              }`
                            : 'Belum dijadwalkan'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <select
                            aria-label={`Ubah status ${item.title}`}
                            value={item.status}
                            onChange={(e) =>
                              onStatusChange(item.id, e.target.value as ContentStatus)
                            }
                            className={`rounded-lg border px-2.5 py-1 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${st.bg} ${st.border} ${st.text}`}
                          >
                            {CONTENT_STATUSES.map((s) => (
                              <option key={s} value={s} className="bg-white text-slate-800">
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditItem(item)}
                              aria-label={`Edit ${item.title}`}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item)}
                              aria-label={`Hapus ${item.title}`}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
