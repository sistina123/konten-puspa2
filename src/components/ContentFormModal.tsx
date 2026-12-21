import { useEffect, useState } from 'react';
import { X, Calendar, Clock } from 'lucide-react';
import {
  CONTENT_CATEGORIES,
  CONTENT_FORMATS,
  CONTENT_PLATFORMS,
  CONTENT_STATUSES,
  type ContentItem,
  type ContentStatus,
} from '../types/content';
import { generateId, getTodayISO } from '../utils/date';

interface ContentFormModalProps {
  open: boolean;
  mode: 'create' | 'edit' | 'schedule';
  initialItem?: ContentItem | null;
  defaultDate?: string;
  unscheduledIdeas?: ContentItem[];
  onClose: () => void;
  onSubmit: (item: ContentItem, existingIdToUpdate?: string) => void;
}

export function ContentFormModal({
  open,
  mode,
  initialItem,
  defaultDate = '',
  unscheduledIdeas = [],
  onClose,
  onSubmit,
}: ContentFormModalProps) {
  const [selectedExistingId, setSelectedExistingId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CONTENT_CATEGORIES[0]);
  const [platform, setPlatform] = useState(CONTENT_PLATFORMS[0]);
  const [format, setFormat] = useState(CONTENT_FORMATS[0]);
  const [audience, setAudience] = useState('');
  const [hook, setHook] = useState('');
  const [caption, setCaption] = useState('');
  const [notes, setNotes] = useState('');
  const [publicationDate, setPublicationDate] = useState('');
  const [publicationTime, setPublicationTime] = useState('09:00');
  const [status, setStatus] = useState<ContentStatus>('Ide');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSelectedExistingId('');

    if (initialItem) {
      setTitle(initialItem.title);
      setDescription(initialItem.description);
      setCategory(initialItem.category || CONTENT_CATEGORIES[0]);
      setPlatform(initialItem.platform || CONTENT_PLATFORMS[0]);
      setFormat(initialItem.format || CONTENT_FORMATS[0]);
      setAudience(initialItem.audience || '');
      setHook(initialItem.hook || '');
      setCaption(initialItem.caption || '');
      setNotes(initialItem.notes || '');
      setPublicationDate(initialItem.publicationDate || defaultDate || '');
      setPublicationTime(initialItem.publicationTime || '09:00');
      setStatus(initialItem.status);
    } else {
      setTitle('');
      setDescription('');
      setCategory(CONTENT_CATEGORIES[0]);
      setPlatform(CONTENT_PLATFORMS[0]);
      setFormat(CONTENT_FORMATS[0]);
      setAudience('');
      setHook('');
      setCaption('');
      setNotes('');
      setPublicationDate(defaultDate || (mode === 'schedule' ? getTodayISO() : ''));
      setPublicationTime('09:00');
      setStatus(mode === 'schedule' ? 'Draft' : 'Ide');
    }
  }, [open, initialItem, defaultDate, mode]);

  const handleSelectExisting = (id: string) => {
    setSelectedExistingId(id);
    if (!id) {
      setTitle('');
      setDescription('');
      setCategory(CONTENT_CATEGORIES[0]);
      setPlatform(CONTENT_PLATFORMS[0]);
      setFormat(CONTENT_FORMATS[0]);
      setAudience('');
      setHook('');
      setCaption('');
      setNotes('');
      setStatus('Draft');
      return;
    }
    const found = unscheduledIdeas.find((i) => i.id === id);
    if (found) {
      setTitle(found.title);
      setDescription(found.description);
      setCategory(found.category);
      setPlatform(found.platform);
      setFormat(found.format);
      setAudience(found.audience);
      setHook(found.hook || '');
      setCaption(found.caption || '');
      setNotes(found.notes || '');
      setStatus(found.status === 'Ide' ? 'Draft' : found.status);
      setErrors({});
    }
  };

  if (!open) return null;

  const validate = () => {
    const next: Record<string, string> = {};
    if (!title.trim()) {
      next.title = 'Judul konten wajib diisi.';
    }
    if (!description.trim()) {
      next.description = 'Deskripsi singkat ide wajib diisi.';
    }
    if (mode === 'schedule' && !publicationDate) {
      next.publicationDate = 'Tanggal publikasi wajib dipilih.';
    }
    if (publicationDate && !publicationTime) {
      next.publicationTime = 'Jam publikasi wajib ditentukan.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const existing = selectedExistingId
      ? unscheduledIdeas.find((i) => i.id === selectedExistingId)
      : undefined;

    const baseItem = initialItem || existing;

    const payload: ContentItem = {
      id: baseItem ? baseItem.id : generateId('cnt'),
      title: title.trim(),
      description: description.trim(),
      category,
      platform,
      format,
      audience: audience.trim(),
      hook: hook.trim(),
      caption: caption.trim(),
      notes: notes.trim(),
      concept: baseItem?.concept || '',
      publicationDate: publicationDate.trim(),
      publicationTime: publicationDate.trim() ? publicationTime.trim() || '09:00' : '',
      status,
      createdAt: baseItem?.createdAt || getTodayISO(),
      updatedAt: new Date().toISOString(),
    };

    onSubmit(payload, selectedExistingId || (initialItem ? initialItem.id : undefined));
    onClose();
  };

  const modalTitle =
    mode === 'edit'
      ? 'Edit Rencana Konten'
      : mode === 'schedule'
      ? 'Tambah Jadwal Publikasi'
      : 'Tambah Ide Konten Baru';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="content-form-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2
              id="content-form-title"
              className="text-lg font-semibold text-slate-900 font-display"
            >
              {modalTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'schedule'
                ? 'Buat jadwal baru atau pilih ide yang sudah tersimpan di Bank Ide.'
                : 'Semua perubahan otomatis tersinkron ke Dashboard, Kalender, dan Tracker.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {mode === 'schedule' && unscheduledIdeas.length > 0 && (
            <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-4">
              <label
                htmlFor="existing-idea-select"
                className="block text-xs font-medium text-blue-900 mb-1.5"
              >
                Gunakan ide dari Bank Ide (opsional)
              </label>
              <select
                id="existing-idea-select"
                value={selectedExistingId}
                onChange={(e) => handleSelectExisting(e.target.value)}
                className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">+ Buat konten baru langsung</option>
                {unscheduledIdeas.map((idea) => (
                  <option key={idea.id} value={idea.id}>
                    {idea.title} ({idea.platform} · {idea.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="cf-title" className="block text-sm font-medium text-slate-700 mb-1">
              Judul ide / konten <span className="text-rose-500">*</span>
            </label>
            <input
              id="cf-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: 5 Kesalahan Umum Saat Menyusun Kalender Konten"
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                errors.title ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
              }`}
            />
            {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="cf-desc" className="block text-sm font-medium text-slate-700 mb-1">
              Deskripsi ide <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="cf-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan pesan utama atau alur singkat konten ini..."
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none ${
                errors.description ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-blue-500'
              }`}
            />
            {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="cf-category" className="block text-xs font-medium text-slate-600 mb-1">
                Kategori
              </label>
              <select
                id="cf-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {CONTENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cf-platform" className="block text-xs font-medium text-slate-600 mb-1">
                Platform
              </label>
              <select
                id="cf-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {CONTENT_PLATFORMS.map((plat) => (
                  <option key={plat} value={plat}>
                    {plat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cf-format" className="block text-xs font-medium text-slate-600 mb-1">
                Format konten
              </label>
              <select
                id="cf-format"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {CONTENT_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="cf-audience" className="block text-xs font-medium text-slate-600 mb-1">
                Target audiens
              </label>
              <input
                id="cf-audience"
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="Misal: UMKM, fresh graduate, tim marketing"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label htmlFor="cf-status" className="block text-xs font-medium text-slate-600 mb-1">
                Status pengerjaan
              </label>
              <select
                id="cf-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {CONTENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div>
              <label htmlFor="cf-date" className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Tanggal publikasi {mode === 'schedule' && <span className="text-rose-500">*</span>}
              </label>
              <input
                id="cf-date"
                type="date"
                value={publicationDate}
                onChange={(e) => setPublicationDate(e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono tabular-nums text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                  errors.publicationDate ? 'border-rose-400' : 'border-slate-200 focus:border-blue-500'
                }`}
              />
              {errors.publicationDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.publicationDate}</p>
              )}
            </div>
            <div>
              <label htmlFor="cf-time" className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Jam publikasi
              </label>
              <input
                id="cf-time"
                type="time"
                value={publicationTime}
                onChange={(e) => setPublicationTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cf-hook" className="block text-xs font-medium text-slate-600 mb-1">
              Hook / pembuka (opsional)
            </label>
            <input
              id="cf-hook"
              type="text"
              value={hook}
              onChange={(e) => setHook(e.target.value)}
              placeholder="Kalimat pembuka yang menarik perhatian audiens..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label htmlFor="cf-caption" className="block text-xs font-medium text-slate-600 mb-1">
              Draf caption (opsional)
            </label>
            <textarea
              id="cf-caption"
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Tuliskan caption atau ajakan bertindak (CTA)..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
            />
          </div>

          <div>
            <label htmlFor="cf-notes" className="block text-xs font-medium text-slate-600 mb-1">
              Catatan tambahan (opsional)
            </label>
            <input
              id="cf-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Referensi visual, aset, tautan dokumen, atau arahan tim..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              {mode === 'edit' ? 'Simpan Perubahan' : mode === 'schedule' ? 'Simpan Jadwal' : 'Simpan Ide'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
