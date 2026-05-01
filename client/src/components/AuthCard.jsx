export default function AuthCard({ children }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-xl shadow-slate-900/5 backdrop-blur-sm transition-all duration-300 dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/25 sm:p-7">
      {children}
    </div>
  );
}
