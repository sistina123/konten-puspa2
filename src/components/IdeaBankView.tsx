import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  CalendarPlus,
  RotateCcw,
  Lightbulb,
  Wand2,
} from 'lucide-react';
import {
  CONTENT_CATEGORIES,
  CONTENT_PLATFORMS,
  CONTENT_STATUSES,
  STATUS_STYLES,
  type ContentItem,
} from '../types/content';
import { formatIndonesianDate } from '../utils/date';

interface IdeaBankViewProps {
  items: ContentItem[];
  onAddIdea: () => void;
  onEditIdea: (item: ContentItem) => void;
  onDeleteIdea: (item: ContentItem) => void;
  onScheduleIdea: (item: ContentItem) => void;
  onInspectIdea: (item: ContentItem) => void;
  onGoToAI: () => void;
}

export function IdeaBankView({
  items,
  onAddIdea,
  onEditIdea,
  onDeleteIdea,
  onScheduleIdea,
  onInspectIdea,
  onGoToAI,
}: IdeaBankViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [platformFilter, setPlatformFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');

  const availableCategories = useMemo(() => {
    const set = new Set([...CONTENT_CATEGORIES, ...items.map((i) => i.category).filter(Boolean)]);
    return Array.from(set);
  }, [items]);

  const availablePlatforms = useMemo(() => {
    const set = new Set([...CONTENT_PLATFORMS, ...items.map((i) => i.platform).filter(Boolean)]);
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.audience || '').toLowerCase().includes(q) ||
        (item.hook || '').toLowerCase().includes(q) ||
        (item.caption || '').toLowerCase().includes(q);
      const matchCategory =
        categoryFilter === 'Semua' || item.category === categoryFilter;
      const matchPlatform =
        platformFilter === 'Semua' || item.platform === platformFilter;
      const matchStatus = statusFilter === 'Semua' || item.status === statusFilter;
      return matchQuery && matchCategory && matchPlatform && matchStatus;
    });
  }, [items, searchQuery, categoryFilter, platformFilter, statusFilter]);

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'Semua' ||
    platformFilter !== 'Semua' ||
    statusFilter !== 'Semua';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('Semua');
    setPlatformFilter('Semua');
    setStatusFilter('Semua');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display">
            Bank Ide Konten
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kumpulkan, kelola, cari, dan saring seluruh ide konten sebelum dijadwalkan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onGoToAI}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 transition-colors whitespace-nowrap"
          >
            <Wand2 className="h-4 w-4" />
            Generate dengan AI
          </button>
          <button
            type="button"
            onClick={onAddIdea}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Tambah Ide
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, deskripsi, audiens, atau hook..."
              aria-label="Cari ide konten"
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter kategori"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="Semua">Semua Kategori</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter platform"
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="Semua">Semua Platform</option>
              {availablePlatforms.map((plat) => (
                <option key={plat} value={plat}>
                  {plat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="Semua">Semua Status</option>
              {CONTENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filter"
                aria-label="Reset filter"
                className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>
            Menampilkan{' '}
            <span className="font-mono font-medium tabular-nums text-slate-800">
              {filteredItems.length}
            </span>{' '}
            dari{' '}
            <span className="font-mono font-medium tabular-nums text-slate-800">
              {items.length}
            </span>{' '}
            ide konten
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Hapus semua filter
            </button>
          )}
        </div>
      </div>

      {/* Idea Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
            <Lightbulb className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900 font-display">
            {items.length === 0
              ? 'Bank ide masih kosong'
              : 'Tidak ada ide yang sesuai filter'}
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
            {items.length === 0
              ? 'Mulai tambahkan ide pertama Anda secara manual atau gunakan AI Idea Generator.'
              : 'Coba ubah kata kunci pencarian atau reset filter kategori, platform, dan status.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            {items.length === 0 ? (
              <button
                type="button"
                onClick={onAddIdea}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Tambah Ide Pertama
              </button>
            ) : (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const st = STATUS_STYLES[item.status];
            return (
              <article
                key={item.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-2 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                    <span className="font-medium text-blue-700">{item.platform}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.format}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                  </div>
                  <span className={`shrink-0 font-medium ${st.text}`}>
                    {item.status}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectIdea(item)}
                  className="mt-2.5 text-left focus:outline-none group"
                >
                  <h3 className="text-base font-semibold text-slate-900 font-display leading-snug group-hover:text-blue-700 transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {item.description}
                  </p>
                </button>

                {item.audience && (
                  <p className="mt-3 text-xs text-slate-500 line-clamp-1">
                    Audiens: <span className="text-slate-700">{item.audience}</span>
                  </p>
                )}

                <div className="mt-auto pt-4">
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                    <span className="font-mono tabular-nums text-slate-500">
                      {item.publicationDate
                        ? `${formatIndonesianDate(item.publicationDate)} · ${
                            item.publicationTime || '09:00'
                          }`
                        : 'Belum dijadwalkan'}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onScheduleIdea(item)}
                        title="Atur jadwal"
                        aria-label={`Jadwalkan ${item.title}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                      >
                        <CalendarPlus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditIdea(item)}
                        title="Edit ide"
                        aria-label={`Edit ${item.title}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteIdea(item)}
                        title="Hapus ide"
                        aria-label={`Hapus ${item.title}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
