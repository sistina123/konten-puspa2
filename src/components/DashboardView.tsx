import {
  ArrowRight,
  CalendarDays,
  Clock,
  Plus,
} from 'lucide-react';
import {
  CONTENT_STATUSES,
  STATUS_STYLES,
  type ActivityEntry,
  type ContentItem,
  type ContentStatus,
  type NavPage,
} from '../types/content';
import {
  formatIndonesianDate,
  formatRelativeTime,
  getTodayISO,
} from '../utils/date';
import {
  buildDashboardRecommendations,
  type EditorialRecommendation,
} from '../utils/recommendations';

interface DashboardViewProps {
  items: ContentItem[];
  activities: ActivityEntry[];
  onNavigate: (page: NavPage) => void;
  onAddIdea: () => void;
  onInspectItem: (item: ContentItem) => void;
  onStatusChange: (id: string, nextStatus: ContentStatus) => void;
  onQuickScheduleItem: (id: string, date: string, time: string) => void;
  onAutoScheduleAll: () => void;
  onOpenAIWithPreset: (preset: {
    topic: string;
    platform: string;
    goal: string;
  }) => void;
}

export function DashboardView({
  items,
  activities,
  onNavigate,
  onAddIdea,
  onInspectItem,
  onStatusChange,
  onQuickScheduleItem,
  onAutoScheduleAll,
  onOpenAIWithPreset,
}: DashboardViewProps) {
  const totalIdeas = items.length;
  const inProcessCount = items.filter(
    (item) => item.status === 'Draft' || item.status === 'Dalam Produksi'
  ).length;
  const readyCount = items.filter((item) => item.status === 'Siap Publikasi').length;
  const publishedCount = items.filter(
    (item) => item.status === 'Sudah Dipublikasikan'
  ).length;

  const todayISO = getTodayISO();

  const upcomingItems = items
    .filter(
      (item) =>
        Boolean(item.publicationDate) &&
        item.status !== 'Sudah Dipublikasikan' &&
        item.publicationDate >= todayISO
    )
    .sort((a, b) => {
      const aKey = `${a.publicationDate}T${a.publicationTime || '23:59'}`;
      const bKey = `${b.publicationDate}T${b.publicationTime || '23:59'}`;
      return aKey.localeCompare(bKey);
    })
    .slice(0, 6);

  const unscheduledCount = items.filter((item) => !item.publicationDate).length;
  const recommendations = buildDashboardRecommendations(items);

  const handleRecommendationAction = (rec: EditorialRecommendation) => {
    if (
      rec.kind === 'schedule_idea' &&
      rec.item &&
      rec.recommendedDate &&
      rec.recommendedTime
    ) {
      onQuickScheduleItem(rec.item.id, rec.recommendedDate, rec.recommendedTime);
      return;
    }
    if (rec.kind === 'publish_ready' && rec.item) {
      onStatusChange(rec.item.id, 'Sudah Dipublikasikan');
      return;
    }
    if (rec.kind === 'follow_up_draft' && rec.item) {
      onStatusChange(rec.item.id, 'Dalam Produksi');
      return;
    }
    if (rec.kind === 'platform_gap' && rec.suggestedTopic && rec.suggestedPlatform) {
      onOpenAIWithPreset({
        topic: rec.suggestedTopic,
        platform: rec.suggestedPlatform,
        goal: rec.suggestedGoal || 'Edukasi',
      });
    }
  };

  const recKindLabel = (kind: EditorialRecommendation['kind']) => {
    switch (kind) {
      case 'schedule_idea':
        return 'Jadwal Kosong';
      case 'publish_ready':
        return 'Siap Tayang';
      case 'follow_up_draft':
        return 'Prioritas Produksi';
      default:
        return 'Peluang Kanal';
    }
  };

  const metrics: Array<{
    label: string;
    value: number;
    caption: string;
    accent: string;
    targetPage: NavPage;
  }> = [
    {
      label: 'Total Ide Konten',
      value: totalIdeas,
      caption: `${unscheduledCount} belum dijadwalkan`,
      accent: 'text-slate-900',
      targetPage: 'ideas',
    },
    {
      label: 'Dalam Proses',
      value: inProcessCount,
      caption: 'Draft & sedang diproduksi',
      accent: 'text-amber-700',
      targetPage: 'tracker',
    },
    {
      label: 'Siap Publikasi',
      value: readyCount,
      caption: 'Menunggu jadwal tayang',
      accent: 'text-blue-700',
      targetPage: 'calendar',
    },
    {
      label: 'Sudah Dipublikasikan',
      value: publishedCount,
      caption: 'Arsip konten tayang',
      accent: 'text-emerald-700',
      targetPage: 'tracker',
    },
  ];

  const activityLabel = (action: ActivityEntry['action']) => {
    switch (action) {
      case 'ai_saved':
        return 'AI Ide';
      case 'auto_plan':
        return 'Auto-Plan';
      case 'scheduled':
        return 'Jadwal';
      case 'status':
        return 'Status';
      case 'deleted':
        return 'Hapus';
      case 'updated':
        return 'Edit';
      default:
        return 'Baru';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display text-balance">
            Ringkasan Editorial
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau stok ide, progres produksi, dan jadwal tayang konten Anda dalam satu layar.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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

      {/* 4 KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((metric) => (
          <button
            key={metric.label}
            type="button"
            onClick={() => onNavigate(metric.targetPage)}
            className="group text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors"
          >
            <p className="text-xs font-medium text-slate-500">{metric.label}</p>
            <p
              className={`mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums ${metric.accent}`}
            >
              {metric.value}
            </p>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
              <span>{metric.caption}</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
            </div>
          </button>
        ))}
      </div>

      {/* Automatic Recommendations Section */}
      {recommendations.length > 0 && (
        <section className="rounded-xl border border-blue-200 bg-white overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-100 bg-blue-50/50 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 font-display">
                Rekomendasi Otomatis Hari Ini
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Disusun otomatis dari stok ide, status produksi, dan kekosongan jadwal Anda.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {unscheduledCount > 0 && (
                <button
                  type="button"
                  onClick={onAutoScheduleAll}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  Jadwalkan Semua ({unscheduledCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Rekomendasi AI
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-slate-100">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="bg-white px-5 py-4 flex flex-col justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-blue-700">
                    {recKindLabel(rec.kind)}
                  </p>
                  <button
                    type="button"
                    onClick={() => rec.item && onInspectItem(rec.item)}
                    className={`mt-1 text-left text-sm font-semibold text-slate-900 leading-snug line-clamp-1 ${
                      rec.item ? 'hover:text-blue-700 transition-colors cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    {rec.title}
                  </button>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    {rec.description}
                  </p>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => handleRecommendationAction(rec)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors whitespace-nowrap"
                  >
                    {rec.actionLabel}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Two-Column Main Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left: Upcoming Schedule */}
        <section className="xl:col-span-2 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 font-display">
                Akan Segera Dipublikasikan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daftar jadwal terdekat yang belum dipublikasikan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Lihat Kalender
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {upcomingItems.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                <CalendarDays className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-800">
                Belum ada konten terjadwal dalam waktu dekat
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                Jadwalkan ide dari Bank Ide atau buka menu Content Calendar untuk menggunakan penjadwalan otomatis.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
              >
                Buka Content Calendar
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingItems.map((item) => {
                const st = STATUS_STYLES[item.status];
                return (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectItem(item)}
                      className="text-left min-w-0 flex-1 focus:outline-none"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-medium text-blue-700">{item.platform}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.format}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.category}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900 truncate">
                        {item.title}
                      </p>
                      <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                          {formatIndonesianDate(item.publicationDate)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {item.publicationTime || '09:00'}
                        </span>
                      </div>
                    </button>

                    <div className="shrink-0">
                      <select
                        aria-label={`Ubah status untuk ${item.title}`}
                        value={item.status}
                        onChange={(e) =>
                          onStatusChange(item.id, e.target.value as ContentStatus)
                        }
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${st.bg} ${st.border} ${st.text}`}
                      >
                        {CONTENT_STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-white text-slate-800">
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Pipeline + Recent Activity */}
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 font-display">
                Distribusi Status
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('tracker')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                Kelola
              </button>
            </div>
            <div className="space-y-3">
              {CONTENT_STATUSES.map((stName) => {
                const count = items.filter((i) => i.status === stName).length;
                const pct = totalIdeas > 0 ? Math.round((count / totalIdeas) * 100) : 0;
                const style = STATUS_STYLES[stName];
                return (
                  <div key={stName} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{stName}</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900 font-display">
                Aktivitas Konten Terbaru
              </h2>
            </div>

            {activities.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-500">
                Belum ada aktivitas terbaru.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {activities.slice(0, 6).map((act) => (
                  <div key={act.id} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="font-medium text-blue-700">
                        {activityLabel(act.action)}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatRelativeTime(act.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-800 line-clamp-1">
                      {act.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{act.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
