import { CONTENT_PLATFORMS, type ContentItem } from '../types/content';
import { addDays, formatIndonesianDate, getTodayISO, toISODate } from './date';

export const PLATFORM_OPTIMAL_TIMES: Record<string, string[]> = {
  Instagram: ['09:00', '12:30', '19:00'],
  TikTok: ['12:00', '18:30', '20:00'],
  LinkedIn: ['08:30', '10:00', '17:00'],
  YouTube: ['16:00', '19:00'],
  'X / Twitter': ['08:00', '12:30', '18:00'],
  Blog: ['09:30', '13:00'],
  Facebook: ['11:00', '19:00'],
  Newsletter: ['07:30', '09:00'],
};

export interface SmartBrief {
  topic: string;
  audience: string;
  platform: string;
  platforms: string[];
  goal: string;
  goals: string[];
}

export interface ScheduleSuggestion {
  item: ContentItem;
  recommendedDate: string;
  recommendedTime: string;
  reason: string;
}

export interface EditorialRecommendation {
  id: string;
  kind: 'schedule_idea' | 'follow_up_draft' | 'platform_gap' | 'publish_ready';
  title: string;
  description: string;
  actionLabel: string;
  item?: ContentItem;
  recommendedDate?: string;
  recommendedTime?: string;
  suggestedTopic?: string;
  suggestedPlatform?: string;
  suggestedGoal?: string;
}

export function findNextOpenSlot(
  items: ContentItem[],
  platform: string,
  offsetStart = 1
): { date: string; time: string; reason: string } {
  const countsByDate = new Map<string, number>();
  const usedDateTimes = new Set<string>();

  for (const item of items) {
    if (item.publicationDate) {
      countsByDate.set(
        item.publicationDate,
        (countsByDate.get(item.publicationDate) ?? 0) + 1
      );
      if (item.publicationTime) {
        usedDateTimes.add(`${item.publicationDate}|${item.publicationTime}`);
      }
    }
  }

  const optimalTimes = PLATFORM_OPTIMAL_TIMES[platform] ?? ['09:00', '12:30', '18:30'];
  const today = new Date();

  // First pass: prefer completely empty day starting from tomorrow
  for (let offset = offsetStart; offset <= 30; offset++) {
    const candidate = toISODate(addDays(today, offset));
    if ((countsByDate.get(candidate) ?? 0) === 0) {
      return {
        date: candidate,
        time: optimalTimes[0],
        reason: `Slot kosong berikutnya · jam optimal ${platform}`,
      };
    }
  }

  // Second pass: pick least crowded day with unused optimal time
  for (let offset = offsetStart; offset <= 30; offset++) {
    const candidate = toISODate(addDays(today, offset));
    for (const time of optimalTimes) {
      if (!usedDateTimes.has(`${candidate}|${time}`)) {
        return {
          date: candidate,
          time,
          reason: `Jam tayang belum terisi di ${formatIndonesianDate(candidate)}`,
        };
      }
    }
  }

  const fallbackDate = toISODate(addDays(today, offsetStart));
  return {
    date: fallbackDate,
    time: optimalTimes[0],
    reason: `Penjadwalan default untuk ${platform}`,
  };
}

export function buildAutoScheduleForUnscheduled(items: ContentItem[]): ScheduleSuggestion[] {
  const unscheduled = items.filter((item) => !item.publicationDate);
  const simulated = [...items];
  const suggestions: ScheduleSuggestion[] = [];

  for (const item of unscheduled) {
    const slot = findNextOpenSlot(simulated, item.platform, 1);
    suggestions.push({
      item,
      recommendedDate: slot.date,
      recommendedTime: slot.time,
      reason: slot.reason,
    });
    simulated.push({
      ...item,
      publicationDate: slot.date,
      publicationTime: slot.time,
    });
  }

  return suggestions;
}

export function buildDashboardRecommendations(
  items: ContentItem[]
): EditorialRecommendation[] {
  const recs: EditorialRecommendation[] = [];
  const todayISO = getTodayISO();
  const nextWeekISO = toISODate(addDays(new Date(), 7));

  // 1. Unscheduled ideas -> recommend exact next open slot
  const unscheduledSuggestions = buildAutoScheduleForUnscheduled(items).slice(0, 2);
  for (const sug of unscheduledSuggestions) {
    recs.push({
      id: `rec-sched-${sug.item.id}`,
      kind: 'schedule_idea',
      title: sug.item.title,
      description: `Belum terjadwal. Rekomendasi tayang: ${formatIndonesianDate(
        sug.recommendedDate
      )} pukul ${sug.recommendedTime} (${sug.item.platform}).`,
      actionLabel: 'Terapkan Jadwal',
      item: sug.item,
      recommendedDate: sug.recommendedDate,
      recommendedTime: sug.recommendedTime,
    });
  }

  // 2. Ready to publish items scheduled today or overdue
  const readySoon = items
    .filter(
      (i) =>
        i.status === 'Siap Publikasi' &&
        i.publicationDate &&
        i.publicationDate <= toISODate(addDays(new Date(), 1))
    )
    .sort((a, b) => a.publicationDate.localeCompare(b.publicationDate));

  if (readySoon.length > 0) {
    const top = readySoon[0];
    recs.push({
      id: `rec-ready-${top.id}`,
      kind: 'publish_ready',
      title: top.title,
      description: `Status Siap Publikasi untuk ${formatIndonesianDate(
        top.publicationDate
      )} (${top.platform}). Tandai selesai setelah tayang.`,
      actionLabel: 'Tandai Terbit',
      item: top,
    });
  }

  // 3. Draft / Ide approaching deadline within 4 days
  const urgentEndISO = toISODate(addDays(new Date(), 4));
  const approachingDraft = items.find(
    (i) =>
      (i.status === 'Ide' || i.status === 'Draft') &&
      i.publicationDate &&
      i.publicationDate >= todayISO &&
      i.publicationDate <= urgentEndISO
  );
  if (approachingDraft) {
    recs.push({
      id: `rec-draft-${approachingDraft.id}`,
      kind: 'follow_up_draft',
      title: approachingDraft.title,
      description: `Jadwal tinggal dekat (${formatIndonesianDate(
        approachingDraft.publicationDate
      )}), tetapi status masih ${approachingDraft.status}. Lanjutkan ke tahap produksi.`,
      actionLabel: 'Lanjut Produksi',
      item: approachingDraft,
    });
  }

  // 4. Platform gap in the next 7 days
  const scheduledPlatforms = new Set(
    items
      .filter(
        (i) =>
          i.publicationDate &&
          i.publicationDate >= todayISO &&
          i.publicationDate <= nextWeekISO
      )
      .map((i) => i.platform)
  );
  const corePlatforms = ['Instagram', 'TikTok', 'LinkedIn'];
  const missingPlatform = corePlatforms.find((p) => !scheduledPlatforms.has(p));
  if (missingPlatform) {
    recs.push({
      id: `rec-gap-${missingPlatform}`,
      kind: 'platform_gap',
      title: `Belum ada jadwal ${missingPlatform} pekan ini`,
      description: `Lengkapi distribusi konten lintas kanal dengan rekomendasi ide AI khusus ${missingPlatform}.`,
      actionLabel: 'Buat Ide AI',
      suggestedPlatform: missingPlatform,
      suggestedGoal: 'Edukasi',
      suggestedTopic: `Tips praktis dan wawasan utama untuk audiens ${missingPlatform}`,
    });
  }

  return recs.slice(0, 4);
}

export function deriveSmartBrief(items: ContentItem[]): SmartBrief {
  const audienceFreq = new Map<string, number>();
  const platformFreq = new Map<string, number>();
  const categoryFreq = new Map<string, number>();

  for (const item of items) {
    if (item.audience?.trim()) {
      const a = item.audience.trim();
      audienceFreq.set(a, (audienceFreq.get(a) ?? 0) + 1);
    }
    if (item.platform) {
      platformFreq.set(item.platform, (platformFreq.get(item.platform) ?? 0) + 1);
    }
    if (item.category) {
      categoryFreq.set(item.category, (categoryFreq.get(item.category) ?? 0) + 1);
    }
  }

  const topAudience =
    Array.from(audienceFreq.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ||
    'Tim pemasaran, UMKM, dan kreator konten digital';

  const rankedPlatforms = Array.from(platformFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([p]) => p);

  // Recommend filling underrepresented core platform if available
  const coreList = CONTENT_PLATFORMS.slice(0, 3);
  const primaryPlatform =
    coreList.find((p) => !rankedPlatforms.slice(0, 2).includes(p)) ||
    rankedPlatforms[0] ||
    'Instagram';

  const multiPlatforms = Array.from(
    new Set([...rankedPlatforms.slice(0, 2), ...coreList])
  ).slice(0, 3);

  const hasPromo = (categoryFreq.get('Promosi') ?? 0) > 0;
  const hasEdu = (categoryFreq.get('Edukasi') ?? 0) > 0;

  const suggestedTopic = hasEdu
    ? 'Strategi konten organik & konsistensi publikasi untuk meningkatkan kepercayaan audiens'
    : 'Panduan praktis perencanaan konten harian dan evaluasi performa media sosial';

  return {
    topic: suggestedTopic,
    audience: topAudience,
    platform: primaryPlatform,
    platforms: multiPlatforms,
    goal: hasPromo ? 'Edukasi' : 'Engagement',
    goals: ['Edukasi', 'Engagement', 'Promosi'],
  };
}

export function deriveTopicSuggestions(items: ContentItem[]): Array<{
  label: string;
  topic: string;
  platform: string;
  goal: string;
}> {
  const activePlatforms = new Set(items.map((i) => i.platform));
  const missing = ['TikTok', 'LinkedIn', 'YouTube', 'Instagram'].find(
    (p) => !activePlatforms.has(p)
  );

  return [
    {
      label: 'Konsistensi Konten',
      topic: 'Cara menjaga konsistensi jadwal posting tanpa kehabisan ide',
      platform: missing || 'Instagram',
      goal: 'Edukasi',
    },
    {
      label: 'Engagement Audiens',
      topic: 'Ide konten interaktif untuk meningkatkan komentar dan simpanan postingan',
      platform: 'TikTok',
      goal: 'Engagement',
    },
    {
      label: 'Studi Kasus & Kepercayaan',
      topic: 'Cerita di balik layar dan studi kasus nyata untuk membangun kredibilitas brand',
      platform: 'LinkedIn',
      goal: 'Branding',
    },
    {
      label: 'Konversi & Promosi Halus',
      topic: 'Edukasi masalah audiens yang mengarah ke penawaran produk secara natural',
      platform: 'Instagram',
      goal: 'Promosi',
    },
  ];
}
