import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function MessageBanner({ message, type = 'error' }) {
  if (!message) {
    return null;
  }

  const isSuccess = type === 'success';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-4 flex items-start gap-2 rounded-xl border px-3 py-2 text-sm ${
        isSuccess
          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300'
          : 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300'
      }`}
    >
      {isSuccess ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span>{message}</span>
    </div>
  );
}
