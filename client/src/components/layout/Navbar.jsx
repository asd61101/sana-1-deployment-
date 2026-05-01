import { LogOut, Moon, Sun } from 'lucide-react';

export default function Navbar({
  isDark,
  userName = 'Youssef Aboukir',
  onToggleTheme,
  onLogout,
  platformName = 'Global Force - Ecommerce Management',
}) {
  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur ${
        isDark ? 'border-slate-800 bg-slate-950/85' : 'border-slate-200 bg-white/90'
      }`}
    >
      <div className="flex items-center gap-4 px-4 py-3 md:px-6">
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold tracking-wide md:text-base">{platformName}</h1>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-2 md:gap-3">
          <div
            className={`rounded-xl border px-3 py-2 text-xs md:text-sm ${
              isDark ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Signed in as </span>
            <span className="font-semibold">{userName}</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className={`inline-flex items-center rounded-xl border p-2.5 transition ${
              isDark
                ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
            aria-label="Toggle theme"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onLogout}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold md:text-sm ${
              isDark
                ? 'border-rose-900/60 bg-rose-950/30 text-rose-200 hover:bg-rose-900/40'
                : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
            }`}
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </div>
    </header>
  );
}
