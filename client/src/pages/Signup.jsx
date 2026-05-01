import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import AuthCard from '../components/AuthCard';
import AuthShell from '../components/AuthShell';
import GoogleButton from '../components/GoogleButton';
import LoadingButton from '../components/LoadingButton';
import MessageBanner from '../components/MessageBanner';
import PasswordInput from '../components/PasswordInput';
import TextInput from '../components/TextInput';
import { signupSchema } from '../lib/validation';
import { signupRequest } from '../services/auth';

export default function Signup() {
  // Local UI feedback state for success/error responses.
  const [message, setMessage] = useState({ type: '', text: '' });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values) => {
    setMessage({ type: '', text: '' });

    try {
      const data = await signupRequest({
        name: values.name,
        email: values.email,
        password: values.password,
      });

      localStorage.setItem('token', data.token);
      setMessage({ type: 'success', text: data.message || 'Account created successfully.' });
      reset();
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Signup failed.' });
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="A premium signup flow ready for backend integration.">
      <AuthCard>
        {/* Global message banner for submit feedback */}
        <MessageBanner type={message.type} message={message.text} />

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <TextInput
            id="signup-name"
            label="Name"
            type="text"
            placeholder="Your full name"
            autoComplete="name"
            error={errors.name?.message}
            {...register('name')}
          />

          <TextInput
            id="signup-email"
            label="Email"
            type="email"
            placeholder="you@company.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />

          <PasswordInput
            id="signup-password"
            label="Password"
            placeholder="Create a strong password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register('password')}
          />

          <PasswordInput
            id="signup-confirm-password"
            label="Confirm Password"
            placeholder="Repeat your password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <LoadingButton loading={isSubmitting} type="submit">
            Create account <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LoadingButton>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span className="text-xs text-slate-500">OR</span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        <GoogleButton />

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-300">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-violet-600 transition hover:text-violet-500 dark:text-violet-400 dark:hover:text-violet-300"
          >
            Sign in
          </Link>
        </p>
      </AuthCard>
    </AuthShell>
  );
}
