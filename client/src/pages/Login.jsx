import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import AuthCard from '../components/AuthCard';
import AuthShell from '../components/AuthShell';
import GoogleButton from '../components/GoogleButton';
import LoadingButton from '../components/LoadingButton';
import MessageBanner from '../components/MessageBanner';
import PasswordInput from '../components/PasswordInput';
import TextInput from '../components/TextInput';
import { loginSchema } from '../lib/validation';
import { loginRequest } from '../services/auth';

export default function Login() {
  // Local UI feedback state for success/error messages.
  const [message, setMessage] = useState({ type: '', text: '' });
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  const onSubmit = async (values) => {
    setMessage({ type: '', text: '' });

    try {
      const data = await loginRequest({
        email: values.email,
        password: values.password,
      });

      localStorage.setItem('token', data.token);
      setMessage({ type: 'success', text: data.message || 'Login successful.' });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Login failed.' });
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your account and continue your workflow.">
      <AuthCard>
        {/* Global message banner for submit feedback */}
        <MessageBanner type={message.type} message={message.text} />

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <TextInput
            id="login-email"
            label="Email"
            type="email"
            placeholder="you@company.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />

          <PasswordInput
            id="login-password"
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />

          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500 dark:border-slate-700"
                {...register('rememberMe')}
              />
              Remember me
            </label>

            <a
              href="#"
              className="text-sm font-medium text-violet-600 transition hover:text-violet-500 dark:text-violet-400 dark:hover:text-violet-300"
            >
              Forgot Password?
            </a>
          </div>

          <LoadingButton loading={isSubmitting} type="submit">
            Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LoadingButton>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span className="text-xs text-slate-500">OR</span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        <GoogleButton />

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-300">
          Don&apos;t have an account?{' '}
          <Link
            to="/signup"
            className="font-medium text-violet-600 transition hover:text-violet-500 dark:text-violet-400 dark:hover:text-violet-300"
          >
            Create one
          </Link>
        </p>
      </AuthCard>
    </AuthShell>
  );
}
