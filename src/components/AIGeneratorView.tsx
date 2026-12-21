import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Wand2,
  BookmarkPlus,
  Check,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  CONTENT_GOALS,
  CONTENT_PLATFORMS,
  type ContentItem,
  type GeneratedIdea,
} from '../types/content';
import { generateId, getTodayISO } from '../utils/date';
import {
  deriveSmartBrief,
  deriveTopicSuggestions,
} from '../utils/recommendations';

export interface AIPreset {
  topic: string;
  platform: string;
  goal: string;
  key: number;
}

interface AIGeneratorViewProps {
  items: ContentItem[];
  cachedIdeas: GeneratedIdea[];
  preset?: AIPreset | null;
  onUpdateCachedIdeas: (ideas: GeneratedIdea[]) => void;
  onSaveSingleIdea: (item: ContentItem) => void;
  onNotify: (message: string, type: 'success' | 'error' | 'info') => void;
}

const IDEAS_PER_BATCH = 3;

export function AIGeneratorView({
  items,
  cachedIdeas,
  preset,
  onUpdateCachedIdeas,
  onSaveSingleIdea,
  onNotify,
}: AIGeneratorViewProps) {
  const smartBrief = useMemo(() => deriveSmartBrief(items), [items]);
  const topicSuggestions = useMemo(() => deriveTopicSuggestions(items), [items]);

  const [topic, setTopic] = useState(preset?.topic || smartBrief.topic);
  const [audience, setAudience] = useState(smartBrief.audience);
  const [platform, setPlatform] = useState(preset?.platform || smartBrief.platform);
  const [goal, setGoal] = useState(preset?.goal || smartBrief.goal);
  const [loadingIdeas, setLoadingIdeas] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);
  const [savedIdeaTitles, setSavedIdeaTitles] = useState<Set<string>>(new Set());

  const hasAutoFetchedRef = useRef(false);
  const lastPresetKeyRef = useRef<number | null>(null);

  const fetchIdeas = useCallback(
    async (
      params: {
        topic: string;
        audience: string;
        platform: string;
        goal: string;
      },
      silent = false
    ) => {
      if (!params.topic.trim() || !params.audience.trim()) {
        setIdeasError(
          'Topik utama dan target audiens wajib diisi sebelum memperbarui ide.'
        );
        return;
      }

      setLoadingIdeas(true);
      setIdeasError(null);
      setSavedIdeaTitles(new Set());

      try {
        const response = await fetch('/api/gemini/generate-ideas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: params.topic.trim(),
            audience: params.audience.trim(),
            platform: params.platform,
            goal: params.goal,
            count: IDEAS_PER_BATCH,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          setIdeasError(
            data?.error || 'Terjadi kesalahan saat menghasilkan ide dengan Gemini AI.'
          );
          onUpdateCachedIdeas([]);
          return;
        }

        if (!Array.isArray(data.ideas) || data.ideas.length === 0) {
          setIdeasError(
            'Gemini AI tidak mengembalikan ide konten. Coba perjelas topik utama Anda.'
          );
          onUpdateCachedIdeas([]);
          return;
        }

        const topThree = data.ideas.slice(0, IDEAS_PER_BATCH);
        onUpdateCachedIdeas(topThree);
        if (!silent) {
          onNotify(`${topThree.length} ide konten baru berhasil dimuat.`, 'success');
        }
      } catch {
        setIdeasError(
          'Tidak dapat terhubung ke server AI. Pastikan server berjalan dan koneksi stabil.'
        );
        onUpdateCachedIdeas([]);
      } finally {
        setLoadingIdeas(false);
      }
    },
    [onNotify, onUpdateCachedIdeas]
  );

  // Immediately load 3 content ideas automatically on opening AI Idea Generator
  useEffect(() => {
    if (preset && preset.key !== lastPresetKeyRef.current) {
      lastPresetKeyRef.current = preset.key;
      hasAutoFetchedRef.current = true;
      setTopic(preset.topic);
      setPlatform(preset.platform);
      setGoal(preset.goal);
      void fetchIdeas(
        {
          topic: preset.topic,
          audience: smartBrief.audience,
          platform: preset.platform,
          goal: preset.goal,
        },
        true
      );
      return;
    }

    if (!hasAutoFetchedRef.current && cachedIdeas.length === 0) {
      hasAutoFetchedRef.current = true;
      void fetchIdeas(
        {
          topic: smartBrief.topic,
          audience: smartBrief.audience,
          platform: smartBrief.platform,
          goal: smartBrief.goal,
        },
        true
      );
    }
  }, [preset, cachedIdeas.length, fetchIdeas, smartBrief]);

  const handleRefreshIdeas = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    void fetchIdeas({ topic, audience, platform, goal });
  };

  const handleQuickSuggestionClick = (sug: {
    topic: string;
    platform: string;
    goal: string;
  }) => {
    setTopic(sug.topic);
    setPlatform(sug.platform);
    setGoal(sug.goal);
    void fetchIdeas({
      topic: sug.topic,
      audience,
      platform: sug.platform,
      goal: sug.goal,
    });
  };

  const handleSaveGenerated = (idea: GeneratedIdea) => {
    if (savedIdeaTitles.has(idea.title)) return;

    const item: ContentItem = {
      id: generateId('cnt'),
      title: idea.title,
      description: idea.description,
      concept: idea.concept,
      category: idea.category || goal,
      platform: idea.recommendedPlatform || platform,
      format: idea.recommendedFormat || 'Carousel',
      audience: audience.trim(),
      hook: idea.hook,
      caption: idea.suggestedCaption || '',
      notes: `Dibuat dengan AI Idea Generator · Topik: ${topic.trim()}`,
      publicationDate: '',
      publicationTime: '',
      status: 'Ide',
      createdAt: getTodayISO(),
      updatedAt: new Date().toISOString(),
    };

    onSaveSingleIdea(item);
    setSavedIdeaTitles((prev) => new Set(prev).add(idea.title));
  };

  const handleSaveAllGenerated = () => {
    let added = 0;
    const nextSaved = new Set(savedIdeaTitles);
    cachedIdeas.forEach((idea) => {
      if (!nextSaved.has(idea.title)) {
        const item: ContentItem = {
          id: generateId('cnt'),
          title: idea.title,
          description: idea.description,
          concept: idea.concept,
          category: idea.category || goal,
          platform: idea.recommendedPlatform || platform,
          format: idea.recommendedFormat || 'Carousel',
          audience: audience.trim(),
          hook: idea.hook,
          caption: idea.suggestedCaption || '',
          notes: `Dibuat dengan AI Idea Generator · Topik: ${topic.trim()}`,
          publicationDate: '',
          publicationTime: '',
          status: 'Ide',
          createdAt: getTodayISO(),
          updatedAt: new Date().toISOString(),
        };
        onSaveSingleIdea(item);
        nextSaved.add(idea.title);
        added++;
      }
    });
    setSavedIdeaTitles(nextSaved);
    if (added > 0) {
      onNotify(`${added} ide konten AI disimpan ke Bank Ide.`, 'success');
    }
  };

  const displayedIdeas = cachedIdeas.slice(0, IDEAS_PER_BATCH);
  const allIdeasSaved =
    displayedIdeas.length > 0 &&
    displayedIdeas.every((idea) => savedIdeaTitles.has(idea.title));

  return (
    <div className="space-y-6">
      {/* Header with primary "Perbarui Ide" button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display">
            AI Idea Generator
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Menampilkan 3 ide konten secara otomatis sesuai profil Bank Ide Anda. Simpan yang cocok atau perbarui kapan saja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {displayedIdeas.length > 0 && !loadingIdeas && (
            <button
              type="button"
              onClick={handleSaveAllGenerated}
              disabled={allIdeasSaved}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <BookmarkPlus className="h-4 w-4" />
              {allIdeasSaved ? 'Semua Tersimpan' : 'Simpan Semua'}
            </button>
          )}
          <button
            type="button"
            onClick={() => handleRefreshIdeas()}
            disabled={loadingIdeas}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            {loadingIdeas ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Perbarui Ide
          </button>
        </div>
      </div>

      {/* Automatic 3 Idea Cards */}
      {ideasError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
            <div>
              <p className="font-semibold">Ide AI Belum Dapat Dimuat</p>
              <p className="mt-0.5 text-rose-700 leading-relaxed">{ideasError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleRefreshIdeas()}
            className="shrink-0 self-start rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {loadingIdeas && (
        <div className="space-y-3">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
            Menyiapkan 3 ide konten baru untuk {platform}...
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: IDEAS_PER_BATCH }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-white p-5 animate-pulse space-y-3 min-h-[260px]"
              >
                <div className="h-3 w-1/2 rounded bg-slate-200" />
                <div className="h-5 w-5/6 rounded bg-slate-200" />
                <div className="h-3 w-full rounded bg-slate-100" />
                <div className="h-3 w-4/5 rounded bg-slate-100" />
                <div className="h-3 w-2/3 rounded bg-slate-100" />
                <div className="h-9 w-full rounded bg-slate-100 mt-8" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!loadingIdeas && displayedIdeas.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {displayedIdeas.map((idea, idx) => {
            const saved = savedIdeaTitles.has(idea.title);
            return (
              <article
                key={`${idea.title}-${idx}`}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors"
              >
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-700">
                    0{idx + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-blue-700">
                    {idea.recommendedPlatform}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{idea.recommendedFormat}</span>
                  <span aria-hidden="true">·</span>
                  <span>{idea.category}</span>
                </div>

                <h2 className="mt-2.5 text-base font-semibold text-slate-900 font-display leading-snug">
                  {idea.title}
                </h2>

                <p className="mt-2 text-xs text-slate-500">
                  Konsep:{' '}
                  <span className="text-slate-700 font-normal">{idea.concept}</span>
                </p>

                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  {idea.description}
                </p>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-xs font-medium text-slate-500">Contoh Hook</p>
                  <p className="mt-1 text-sm text-slate-800 italic leading-snug">
                    &ldquo;{idea.hook}&rdquo;
                  </p>
                </div>

                <div className="mt-auto pt-4">
                  <button
                    type="button"
                    onClick={() => handleSaveGenerated(idea)}
                    disabled={saved}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
                      saved
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {saved ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Tersimpan di Bank Ide
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        Simpan ke Bank Ide
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loadingIdeas && displayedIdeas.length === 0 && !ideasError && (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Wand2 className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-900">
            Belum ada ide ditampilkan
          </p>
          <button
            type="button"
            onClick={() => handleRefreshIdeas()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Perbarui Ide
          </button>
        </div>
      )}

      {/* Compact Brief Customizer Below Results */}
      <form
        onSubmit={handleRefreshIdeas}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 font-display">
              Sesuaikan Arah Ide Konten
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ubah topik, audiens, platform, atau tujuan lalu tekan Perbarui Ide.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {topicSuggestions.map((sug) => (
              <button
                key={sug.label}
                type="button"
                disabled={loadingIdeas}
                onClick={() => handleQuickSuggestionClick(sug)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {sug.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          <div className="md:col-span-4">
            <label
              htmlFor="ai-topic"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Topik utama
            </label>
            <input
              id="ai-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Misal: Produktivitas kerja hybrid"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="ai-audience"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Target audiens
            </label>
            <input
              id="ai-audience"
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="Misal: UMKM & kreator konten"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="ai-platform"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Platform
            </label>
            <select
              id="ai-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {CONTENT_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="ai-goal"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Tujuan
            </label>
            <select
              id="ai-goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {CONTENT_GOALS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loadingIdeas}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            {loadingIdeas ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Perbarui Ide
          </button>
        </div>
      </form>
    </div>
  );
}
