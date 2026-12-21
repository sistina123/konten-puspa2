import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';

        const iconColor = isSuccess
          ? 'text-emerald-600'
          : isError
          ? 'text-rose-600'
          : 'text-blue-600';

        const borderColor = isSuccess
          ? 'border-emerald-200'
          : isError
          ? 'border-rose-200'
          : 'border-blue-200';

        return (
          <div
            key={toast.id}
            role="status"
            className={`animate-fade-in-up flex items-start gap-3 rounded-xl border ${borderColor} bg-white px-4 py-3 shadow-lg shadow-slate-900/5`}
          >
            <span className={`mt-0.5 shrink-0 ${iconColor}`}>
              {isSuccess ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : isError ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <Info className="h-4 w-4" />
              )}
            </span>
            <p className="text-sm font-medium text-slate-800 leading-snug flex-1">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="shrink-0 rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
