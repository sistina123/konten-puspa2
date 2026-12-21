import { Calendar, Clock, Pencil, Trash2, X, Users, MessageSquare, StickyNote } from 'lucide-react';
import {
  CONTENT_STATUSES,
  STATUS_STYLES,
  type ContentItem,
  type ContentStatus,
} from '../types/content';
import { formatIndonesianDateLong } from '../utils/date';

interface ContentDetailModalProps {
  item: ContentItem | null;
  onClose: () => void;
  onEdit: (item: ContentItem) => void;
  onDelete: (item: ContentItem) => void;
  onStatusChange: (id: string, nextStatus: ContentStatus) => void;
}

export function ContentDetailModal({
  item,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}: ContentDetailModalProps) {
  if (!item) return null;

  const statusStyle = STATUS_STYLES[item.status];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-medium text-blue-700">{item.platform}</span>
              <span aria-hidden="true">·</span>
              <span>{item.format}</span>
              <span aria-hidden="true">·</span>
              <span>{item.category}</span>
            </div>
            <h2
              id="detail-modal-title"
              className="mt-1.5 text-xl font-semibold text-slate-900 font-display leading-snug"
            >
              {item.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail konten"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>{formatIndonesianDateLong(item.publicationDate)}</span>
              </div>
              {item.publicationDate && (
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-mono tabular-nums">
                    {item.publicationTime || '09:00'} WIB
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="detail-status-select" className="text-xs text-slate-500">
                Status:
              </label>
              <select
                id="detail-status-select"
                value={item.status}
                onChange={(e) => onStatusChange(item.id, e.target.value as ContentStatus)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${statusStyle.bg} ${statusStyle.border} ${statusStyle.text}`}
              >
                {CONTENT_STATUSES.map((st) => (
                  <option key={st} value={st} className="bg-white text-slate-800">
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Deskripsi Konten</h3>
            <p className="text-sm text-slate-700 leading-relaxed">{item.description}</p>
          </div>

          {item.hook && (
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Contoh Hook / Pembuka</h3>
              <p className="text-sm font-medium text-slate-900 leading-relaxed italic">
                &ldquo;{item.hook}&rdquo;
              </p>
            </div>
          )}

          {item.caption && (
            <div className="border-t border-slate-100 pt-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                Draf Caption
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {item.caption}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm">
            {item.audience && (
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  Target Audiens
                </h3>
                <p className="text-slate-700">{item.audience}</p>
              </div>
            )}
            {item.notes && (
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                  <StickyNote className="h-3.5 w-3.5 text-slate-400" />
                  Catatan Tambahan
                </h3>
                <p className="text-slate-700">{item.notes}</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete(item);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            Hapus
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(item);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              <Pencil className="h-4 w-4" />
              Edit Konten
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
