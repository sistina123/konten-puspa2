import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
} from 'lucide-react';
import {
  CONTENT_PLATFORMS,
  CONTENT_STATUSES,
  STATUS_STYLES,
  type AutoPlanItem,
  type ContentItem,
} from '../types/content';
import {
  addDays,
  formatIndonesianDate,
  formatMonthYear,
  getMonthGridDays,
  getTodayISO,
  getWeekDays,
} from '../utils/date';
import { AutoSchedulePanel } from './AutoSchedulePanel';

interface CalendarViewProps {
  items: ContentItem[];
  cachedPlan: AutoPlanItem[];
  onUpdateCachedPlan: (plan: AutoPlanItem[]) => void;
  onSaveBatchPlan: (items: ContentItem[]) => void;
  onAutoScheduleExisting: () => void;
  onAddScheduleForDate: (isoDate: string) => void;
  onInspectItem: (item: ContentItem) => void;
  onNotify: (message: string, type: 'success' | 'error' | 'info') => void;
}

const WEEKDAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function CalendarView({
  items,
  cachedPlan,
  onUpdateCachedPlan,
  onSaveBatchPlan,
  onAutoScheduleExisting,
  onAddScheduleForDate,
  onInspectItem,
  onNotify,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [platformFilter, setPlatformFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');

  const todayISO = getTodayISO();

  const scheduledItems = useMemo(() => {
    return items.filter((item) => {
      if (!item.publicationDate) return false;
      const matchPlatform =
        platformFilter === 'Semua' || item.platform === platformFilter;
      const matchStatus = statusFilter === 'Semua' || item.status === statusFilter;
      return matchPlatform && matchStatus;
    });
  }, [items, platformFilter, statusFilter]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, ContentItem[]>();
    for (const item of scheduledItems) {
      const list = map.get(item.publicationDate) ?? [];
      list.push(item);
      map.set(item.publicationDate, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.publicationTime || '09:00').localeCompare(b.publicationTime || '09:00'));
    }
    return map;
  }, [scheduledItems]);

  const monthCells = useMemo(
    () => getMonthGridDays(cursorDate.getFullYear(), cursorDate.getMonth()),
    [cursorDate]
  );

  const weekDays = useMemo(() => getWeekDays(cursorDate), [cursorDate]);

  const handlePrev = () => {
    if (viewMode === 'month') {
      setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() - 1, 1));
    } else {
      setCursorDate(addDays(cursorDate, -7));
    }
  };

  const handleNext = () => {
    if (viewMode === 'month') {
      setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() + 1, 1));
    } else {
      setCursorDate(addDays(cursorDate, 7));
    }
  };

  const handleToday = () => {
    setCursorDate(new Date());
  };

  const periodLabel =
    viewMode === 'month'
      ? formatMonthYear(cursorDate)
      : `${formatIndonesianDate(weekDays[0].iso)} – ${formatIndonesianDate(weekDays[6].iso)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display">
            Content Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Atur jadwal manual per tanggal atau gunakan penjadwalan otomatis langsung di kalender editorial ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onAddScheduleForDate(todayISO)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Tambah Jadwal
          </button>
        </div>
      </div>

      {/* Penjadwalan Otomatis Panel (exclusively in Content Calendar) */}
      <AutoSchedulePanel
        items={items}
        cachedPlan={cachedPlan}
        onUpdateCachedPlan={onUpdateCachedPlan}
        onSaveBatchPlan={onSaveBatchPlan}
        onAutoScheduleExisting={onAutoScheduleExisting}
        onNotify={onNotify}
      />

      {/* Controls Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={viewMode === 'month' ? 'Bulan sebelumnya' : 'Minggu sebelumnya'}
              className="px-2.5 py-2 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="border-x border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={viewMode === 'month' ? 'Bulan berikutnya' : 'Minggu berikutnya'}
              className="px-2.5 py-2 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h2 className="ml-1 text-base font-semibold text-slate-900 font-display capitalize">
            {periodLabel}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter platform kalender"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="Semua">Semua Platform</option>
            {CONTENT_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter status kalender"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="Semua">Semua Status</option>
            {CONTENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'month'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bulanan
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'week'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mingguan
            </button>
          </div>
        </div>
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 px-1">
        {CONTENT_STATUSES.map((stName) => {
          const style = STATUS_STYLES[stName];
          return (
            <div key={stName} className="inline-flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-sm ${style.bar}`} />
              <span>{stName}</span>
            </div>
          );
        })}
      </div>

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[780px]">
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
                {WEEKDAY_HEADERS.map((day) => (
                  <div
                    key={day}
                    className="py-2.5 px-3 text-xs font-semibold text-slate-600 border-r last:border-r-0 border-slate-200"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7">
                {monthCells.map((cell, index) => {
                  const isToday = cell.iso === todayISO;
                  const events = itemsByDate.get(cell.iso) ?? [];
                  const isLastRow = index >= 35;

                  return (
                    <div
                      key={cell.iso}
                      onClick={() => onAddScheduleForDate(cell.iso)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onAddScheduleForDate(cell.iso);
                        }
                      }}
                      aria-label={`Tambah jadwal pada ${formatIndonesianDate(cell.iso)}`}
                      className={`group min-h-[126px] p-2 border-r border-slate-100 [&:nth-child(7n)]:border-r-0 ${
                        isLastRow ? '' : 'border-b'
                      } ${
                        cell.isCurrentMonth ? 'bg-white' : 'bg-slate-50/70'
                      } hover:bg-blue-50/30 transition-colors cursor-pointer flex flex-col`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className={`inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-md px-1 font-mono text-xs tabular-nums font-medium ${
                            isToday
                              ? 'bg-blue-600 text-white'
                              : cell.isCurrentMonth
                              ? 'text-slate-700'
                              : 'text-slate-400'
                          }`}
                        >
                          {cell.date.getDate()}
                        </span>
                        <span className="opacity-0 group-hover:opacity-100 text-[11px] font-medium text-blue-600 transition-opacity">
                          + Jadwal
                        </span>
                      </div>

                      <div className="space-y-1.5 flex-1">
                        {events.slice(0, 3).map((ev) => {
                          const st = STATUS_STYLES[ev.status];
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onInspectItem(ev);
                              }}
                              className={`w-full text-left rounded-md border px-2 py-1.5 transition-colors hover:brightness-95 ${st.calendarBg} ${st.calendarBorder} ${st.calendarText}`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[10px] font-medium opacity-90">
                                <span className="truncate">{ev.platform}</span>
                                <span className="font-mono tabular-nums shrink-0">
                                  {ev.publicationTime || '09:00'}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] font-semibold leading-snug line-clamp-1">
                                {ev.title}
                              </p>
                              <p className="text-[10px] opacity-80 truncate">{ev.status}</p>
                            </button>
                          );
                        })}
                        {events.length > 3 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspectItem(events[3]);
                            }}
                            className="w-full text-left px-1.5 text-[11px] font-medium text-blue-600 hover:underline"
                          >
                            +{events.length - 3} jadwal lainnya
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Week View */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const isToday = day.iso === todayISO;
            const events = itemsByDate.get(day.iso) ?? [];

            return (
              <div
                key={day.iso}
                className={`flex flex-col rounded-xl border bg-white overflow-hidden min-h-[260px] ${
                  isToday ? 'border-blue-400' : 'border-slate-200'
                }`}
              >
                <div
                  className={`flex items-center justify-between px-3.5 py-2.5 border-b ${
                    isToday
                      ? 'bg-blue-50 border-blue-100'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div>
                    <p
                      className={`text-xs font-semibold ${
                        isToday ? 'text-blue-700' : 'text-slate-700'
                      }`}
                    >
                      {day.label}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-slate-500">
                      {day.date.getDate()}{' '}
                      {new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(
                        day.date
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddScheduleForDate(day.iso)}
                    title={`Tambah jadwal ${formatIndonesianDate(day.iso)}`}
                    aria-label={`Tambah jadwal pada ${formatIndonesianDate(day.iso)}`}
                    className="rounded-md p-1 text-slate-500 hover:bg-white hover:text-blue-600 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="p-2.5 space-y-2 flex-1">
                  {events.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => onAddScheduleForDate(day.iso)}
                      className="w-full h-full min-h-[120px] rounded-lg border border-dashed border-slate-200 text-xs text-slate-400 hover:border-blue-300 hover:text-blue-600 transition-colors flex items-center justify-center p-2"
                    >
                      + Tambah jadwal
                    </button>
                  ) : (
                    events.map((ev) => {
                      const st = STATUS_STYLES[ev.status];
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => onInspectItem(ev)}
                          className={`w-full text-left rounded-lg border p-2.5 transition-colors hover:brightness-95 ${st.calendarBg} ${st.calendarBorder} ${st.calendarText}`}
                        >
                          <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums opacity-90">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {ev.publicationTime || '09:00'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-semibold leading-snug line-clamp-2">
                            {ev.title}
                          </p>
                          <p className="mt-1.5 text-[11px] opacity-85 truncate">
                            {ev.platform} · {ev.status}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
