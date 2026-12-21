import { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  AlertCircle,
  Loader2,
  Trash2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from 'lucide-react';
import {
  CONTENT_GOALS,
  CONTENT_PLATFORMS,
  type AutoPlanItem,
  type ContentItem,
  type ContentStatus,
} from '../types/content';
import {
  addDays,
  formatIndonesianDate,
  generateId,
  getTodayISO,
  toISODate,
} from '../utils/date';
import {
  buildAutoScheduleForUnscheduled,
  deriveSmartBrief,
} from '../utils/recommendations';

interface AutoSchedulePanelProps {
  items: ContentItem[];
  cachedPlan: AutoPlanItem[];
  onUpdateCachedPlan: (plan: AutoPlanItem[]) => void;
  onSaveBatchPlan: (items: ContentItem[]) => void;
  onAutoScheduleExisting: () => void;
  onNotify: (message: string, type: 'success' | 'error' | 'info') => void;
}

const FREQUENCY_OPTIONS = [
  { value: 'Harian', label: 'Setiap Hari' },
  { value: 'Hari Kerja', label: 'Hari Kerja (Sen–Jum)' },
  { value: '3x Seminggu', label: '3x Seminggu (Sen, Rab, Jum)' },
  { value: 'Selang Sehari', label: 'Selang Sehari' },
  { value: 'Mingguan', label: 'Mingguan (1x / pekan)' },
];

const TIME_PRESETS = ['08:30', '10:00', '12:30', '16:00', '18:30', '19:30'];

export function AutoSchedulePanel({
  items,
  cachedPlan,
  onUpdateCachedPlan,
  onSaveBatchPlan,
  onAutoScheduleExisting,
  onNotify,
}: AutoSchedulePanelProps) {
  const smartBrief = useMemo(() => deriveSmartBrief(items), [items]);
  const unscheduledSuggestions = useMemo(
    () => buildAutoScheduleForUnscheduled(items),
    [items]
  );

  const [expanded, setExpanded] = useState(cachedPlan.length > 0);
  const [planTopic, setPlanTopic] = useState(smartBrief.topic);
  const [planAudience, setPlanAudience] = useState(smartBrief.audience);
  const [planPlatforms, setPlanPlatforms] = useState<string[]>(smartBrief.platforms);
  const [planGoals, setPlanGoals] = useState<string[]>(smartBrief.goals);
  const [planCount, setPlanCount] = useState(5);
  const [planStartDate, setPlanStartDate] = useState(() =>
    toISODate(addDays(new Date(), 1))
  );
  const [planFrequency, setPlanFrequency] = useState('3x Seminggu');
  const [planTimes, setPlanTimes] = useState<string[]>(['09:00', '12:30', '18:30']);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const toggleMulti = (
    list: string[],
    value: string,
    setter: (next: string[]) => void
  ) => {
    if (list.includes(value)) {
      if (list.length === 1) return;
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTopic.trim() || !planAudience.trim()) {
      setPlanError('Topik kampanye dan target audiens wajib diisi.');
      return;
    }

    setExpanded(true);
    setLoadingPlan(true);
    setPlanError(null);

    try {
      const response = await fetch('/api/gemini/auto-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: planTopic.trim(),
          audience: planAudience.trim(),
          platforms: planPlatforms,
          goals: planGoals,
          count: planCount,
          startDate: planStartDate,
          frequency: planFrequency,
          timeSlots: planTimes,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setPlanError(
          data?.error || 'Terjadi kesalahan saat menyusun penjadwalan otomatis.'
        );
        onUpdateCachedPlan([]);
        return;
      }

      if (!Array.isArray(data.plan) || data.plan.length === 0) {
        setPlanError('AI tidak mengembalikan rencana jadwal. Silakan coba lagi.');
        onUpdateCachedPlan([]);
        return;
      }

      const draftItems: AutoPlanItem[] = data.plan.map(
        (item: Omit<AutoPlanItem, 'tempId'>) => ({
          ...item,
          tempId: generateId('plan'),
        })
      );

      onUpdateCachedPlan(draftItems);
      onNotify(
        `${draftItems.length} rekomendasi jadwal otomatis siap ditinjau.`,
        'success'
      );
    } catch {
      setPlanError(
        'Tidak dapat terhubung ke server AI. Pastikan server aktif lalu coba kembali.'
      );
      onUpdateCachedPlan([]);
    } finally {
      setLoadingPlan(false);
    }
  };

  const updatePlanItemField = (
    tempId: string,
    field: keyof AutoPlanItem,
    value: string
  ) => {
    onUpdateCachedPlan(
      cachedPlan.map((item) =>
        item.tempId === tempId ? { ...item, [field]: value } : item
      )
    );
  };

  const removePlanItem = (tempId: string) => {
    onUpdateCachedPlan(cachedPlan.filter((item) => item.tempId !== tempId));
  };

  const handleApplyPlan = () => {
    if (cachedPlan.length === 0) return;

    const toSave: ContentItem[] = cachedPlan.map((item) => ({
      id: generateId('cnt'),
      title: item.title.trim() || 'Konten Terjadwal',
      description: item.description.trim(),
      concept: item.concept,
      category: item.category,
      platform: item.platform,
      format: item.format,
      audience: planAudience.trim(),
      hook: item.hook,
      caption: item.caption,
      notes: item.scheduleNote
        ? `Penjadwalan Otomatis AI: ${item.scheduleNote}`
        : `Penjadwalan Otomatis AI · Topik: ${planTopic.trim()}`,
      publicationDate: item.publicationDate,
      publicationTime: item.publicationTime || '09:00',
      status: item.status as ContentStatus,
      createdAt: getTodayISO(),
      updatedAt: new Date().toISOString(),
    }));

    onSaveBatchPlan(toSave);
    onUpdateCachedPlan([]);
    setExpanded(false);
  };

  return (
    <section className="rounded-xl border border-blue-200 bg-white overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-blue-50/60 px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <CalendarClock className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 font-display">
              Penjadwalan Otomatis
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {unscheduledSuggestions.length > 0
                ? `${unscheduledSuggestions.length} ide di Bank Ide belum terjadwal — siap ditempatkan ke slot kosong mulai ${formatIndonesianDate(
                    unscheduledSuggestions[0].recommendedDate
                  )} pukul ${unscheduledSuggestions[0].recommendedTime}.`
                : 'Susun rangkaian jadwal tayang otomatis dengan AI langsung ke kalender ini.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {unscheduledSuggestions.length > 0 && (
            <button
              type="button"
              onClick={onAutoScheduleExisting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5" />
              Jadwalkan {unscheduledSuggestions.length} Ide
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3.5 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap"
          >
            {expanded ? (
              <>
                Tutup Form
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Atur Jadwal Otomatis AI
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expandable Automatic Schedule Builder */}
      {expanded && (
        <div className="border-t border-blue-100 p-5 space-y-5">
          <form onSubmit={handleGeneratePlan} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="lg:col-span-2">
                <label
                  htmlFor="cal-ap-topic"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Topik / tema kampanye <span className="text-rose-500">*</span>
                </label>
                <input
                  id="cal-ap-topic"
                  type="text"
                  value={planTopic}
                  onChange={(e) => setPlanTopic(e.target.value)}
                  placeholder="Misal: Kampanye edukasi produk bulan ini"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div className="lg:col-span-2">
                <label
                  htmlFor="cal-ap-audience"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Target audiens <span className="text-rose-500">*</span>
                </label>
                <input
                  id="cal-ap-audience"
                  type="text"
                  value={planAudience}
                  onChange={(e) => setPlanAudience(e.target.value)}
                  placeholder="Misal: UMKM & tim pemasaran digital"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label
                  htmlFor="cal-ap-start"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Mulai tanggal
                </label>
                <input
                  id="cal-ap-start"
                  type="date"
                  value={planStartDate}
                  onChange={(e) => setPlanStartDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="cal-ap-freq"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Pola penjadwalan
                </label>
                <select
                  id="cal-ap-freq"
                  value={planFrequency}
                  onChange={(e) => setPlanFrequency(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  {FREQUENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="cal-ap-count"
                    className="text-xs font-medium text-slate-700"
                  >
                    Jumlah konten
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-blue-700">
                    {planCount}
                  </span>
                </div>
                <input
                  id="cal-ap-count"
                  type="range"
                  min={3}
                  max={10}
                  step={1}
                  value={planCount}
                  onChange={(e) => setPlanCount(Number(e.target.value))}
                  className="w-full accent-blue-600 mt-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Platform
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CONTENT_PLATFORMS.slice(0, 6).map((plat) => {
                    const active = planPlatforms.includes(plat);
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() =>
                          toggleMulti(planPlatforms, plat, setPlanPlatforms)
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {plat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tujuan konten
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CONTENT_GOALS.map((g) => {
                    const active = planGoals.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleMulti(planGoals, g, setPlanGoals)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Jam publikasi
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {TIME_PRESETS.map((t) => {
                    const active = planTimes.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleMulti(planTimes, t, setPlanTimes)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-mono tabular-nums transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-700 font-medium'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="submit"
                disabled={loadingPlan}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {loadingPlan ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Menyusun Jadwal Otomatis...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    {cachedPlan.length > 0
                      ? 'Perbarui Jadwal Otomatis'
                      : 'Susun Jadwal Otomatis'}
                  </>
                )}
              </button>
            </div>
          </form>

          {planError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <p className="font-semibold text-xs">
                  Gagal Menyusun Jadwal Otomatis
                </p>
                <p className="mt-0.5 text-xs text-rose-700 leading-relaxed">
                  {planError}
                </p>
              </div>
            </div>
          )}

          {cachedPlan.length > 0 && (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 px-4 py-3 border-b border-slate-200">
                <p className="text-xs font-semibold text-slate-800">
                  Pratinjau Jadwal Otomatis ({cachedPlan.length} Konten)
                </p>
                <button
                  type="button"
                  onClick={handleApplyPlan}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  <Check className="h-3.5 w-3.5" />
                  Terapkan ke Kalender
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {cachedPlan.map((item, idx) => (
                  <div
                    key={item.tempId}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                        <span className="font-mono font-semibold text-slate-700">
                          #{idx + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-blue-700">
                          {item.platform}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.format}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.category}</span>
                      </div>
                      <input
                        type="text"
                        aria-label={`Judul jadwal ${idx + 1}`}
                        value={item.title}
                        onChange={(e) =>
                          updatePlanItemField(item.tempId, 'title', e.target.value)
                        }
                        className="mt-1 w-full rounded border border-transparent bg-transparent py-0.5 text-sm font-semibold text-slate-900 hover:border-slate-200 focus:border-blue-500 focus:bg-white focus:px-2 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="date"
                        aria-label={`Tanggal jadwal ${idx + 1}`}
                        value={item.publicationDate}
                        onChange={(e) =>
                          updatePlanItemField(
                            item.tempId,
                            'publicationDate',
                            e.target.value
                          )
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-mono tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none"
                      />
                      <input
                        type="time"
                        aria-label={`Jam jadwal ${idx + 1}`}
                        value={item.publicationTime}
                        onChange={(e) =>
                          updatePlanItemField(
                            item.tempId,
                            'publicationTime',
                            e.target.value
                          )
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-mono tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removePlanItem(item.tempId)}
                        aria-label={`Hapus ${item.title}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
