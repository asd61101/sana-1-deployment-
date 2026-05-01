import { Chrome } from 'lucide-react';

export default function GoogleButton() {
  return (
    <button
      type="button"
      aria-label="Continue with Google"
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
    >
      <Chrome className="h-4 w-4" aria-hidden="true" />
      Continue with Google
    </button>
  );
}
