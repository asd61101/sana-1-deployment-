import { Eye, EyeOff } from 'lucide-react';
import { forwardRef } from 'react';
import { useState } from 'react';
import TextInput from './TextInput';

const PasswordInput = forwardRef(function PasswordInput({ label, id, error, ...props }, ref) {
  // Toggles masked/unmasked password text.
  const [showPassword, setShowPassword] = useState(false);

  return (
    <TextInput
      id={id}
      ref={ref}
      label={label}
      type={showPassword ? 'text' : 'password'}
      error={error}
      rightSlot={
        <button
          type="button"
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          onClick={() => setShowPassword((prev) => !prev)}
          className="rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
      {...props}
    />
  );
});

export default PasswordInput;
