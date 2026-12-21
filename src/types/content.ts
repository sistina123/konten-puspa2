export type ContentStatus =
  | 'Ide'
  | 'Draft'
  | 'Dalam Produksi'
  | 'Siap Publikasi'
  | 'Sudah Dipublikasikan';

export type NavPage =
  | 'dashboard'
  | 'ideas'
  | 'ai'
  | 'calendar'
  | 'tracker';

export interface ContentItem {
  id: string;
  title: string;
  description: string;
  category: string;
  platform: string;
  format: string;
  audience: string;
  caption: string;
  notes?: string;
  hook?: string;
  concept?: string;
  publicationDate: string; // YYYY-MM-DD or ''
  publicationTime: string; // HH:mm or ''
  status: ContentStatus;
  createdAt: string; // YYYY-MM-DD
  updatedAt?: string; // ISO string
}

export interface ActivityEntry {
  id: string;
  action: 'created' | 'updated' | 'status' | 'scheduled' | 'deleted' | 'ai_saved' | 'auto_plan';
  title: string;
  detail: string;
  timestamp: string; // ISO string
}

export interface GeneratedIdea {
  title: string;
  concept: string;
  description: string;
  recommendedFormat: string;
  recommendedPlatform: string;
  hook: string;
  category: string;
  suggestedCaption: string;
}

export interface AutoPlanItem {
  tempId: string;
  title: string;
  concept: string;
  description: string;
  category: string;
  platform: string;
  format: string;
  hook: string;
  caption: string;
  publicationDate: string;
  publicationTime: string;
  status: ContentStatus;
  scheduleNote: string;
}

export const CONTENT_STATUSES: ContentStatus[] = [
  'Ide',
  'Draft',
  'Dalam Produksi',
  'Siap Publikasi',
  'Sudah Dipublikasikan',
];

export const CONTENT_CATEGORIES: string[] = [
  'Edukasi',
  'Promosi',
  'Informasi',
  'Engagement',
  'Branding',
  'Tips & Trik',
  'Studi Kasus',
  'Inspirasi',
];

export const CONTENT_PLATFORMS: string[] = [
  'Instagram',
  'TikTok',
  'LinkedIn',
  'YouTube',
  'X / Twitter',
  'Blog',
  'Facebook',
  'Newsletter',
];

export const CONTENT_FORMATS: string[] = [
  'Carousel',
  'Reels',
  'Video Pendek',
  'Video Panjang',
  'Single Post',
  'Infografis',
  'Thread',
  'Artikel',
  'Story',
  'Newsletter',
  'Live',
];

export const CONTENT_GOALS: string[] = [
  'Edukasi',
  'Promosi',
  'Informasi',
  'Engagement',
  'Branding',
];

export interface StatusStyle {
  text: string;
  bg: string;
  border: string;
  dot: string;
  calendarBg: string;
  calendarBorder: string;
  calendarText: string;
  bar: string;
}

export const STATUS_STYLES: Record<ContentStatus, StatusStyle> = {
  Ide: {
    text: 'text-slate-600',
    bg: 'bg-slate-100',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
    calendarBg: 'bg-slate-50',
    calendarBorder: 'border-slate-200',
    calendarText: 'text-slate-700',
    bar: 'bg-slate-400',
  },
  Draft: {
    text: 'text-blue-700',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
    calendarBg: 'bg-blue-50',
    calendarBorder: 'border-blue-200',
    calendarText: 'text-blue-800',
    bar: 'bg-blue-500',
  },
  'Dalam Produksi': {
    text: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    calendarBg: 'bg-amber-50',
    calendarBorder: 'border-amber-200',
    calendarText: 'text-amber-800',
    bar: 'bg-amber-500',
  },
  'Siap Publikasi': {
    text: 'text-indigo-700',
    bg: 'bg-indigo-50',
    border: 'border-indigo-200',
    dot: 'bg-indigo-600',
    calendarBg: 'bg-indigo-50',
    calendarBorder: 'border-indigo-200',
    calendarText: 'text-indigo-800',
    bar: 'bg-indigo-600',
  },
  'Sudah Dipublikasikan': {
    text: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    dot: 'bg-emerald-600',
    calendarBg: 'bg-emerald-50',
    calendarBorder: 'border-emerald-200',
    calendarText: 'text-emerald-800',
    bar: 'bg-emerald-600',
  },
};
