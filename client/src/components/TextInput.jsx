import { forwardRef } from 'react';

const TextInput = forwardRef(function TextInput(
  { label, id, type = 'text', error, rightSlot, ...props },
  ref,
) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          ref={ref}
          type={type}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-all duration-200 placeholder:text-slate-400 focus:ring-2 dark:bg-slate-950 ${
            error
              ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-300 dark:border-rose-700 dark:focus:ring-rose-800'
              : 'border-slate-300 focus:border-violet-400 focus:ring-violet-300 dark:border-slate-700 dark:focus:ring-violet-900'
          } ${rightSlot ? 'pr-11' : ''}`}
          {...props}
        />
        {rightSlot ? <div className="absolute inset-y-0 right-0 flex items-center pr-3">{rightSlot}</div> : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}
    </div>
  );
});

export default TextInput;
