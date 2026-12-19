import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { Alert, Button, Input, Logo } from '../components/ui';
import { ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .pipe(z.email('Enter a valid email address')),
  password: z.string().min(1, 'Password is required'),
});

const signupSchema = loginSchema.extend({
  password: z
    .string()
    .min(1, 'Password is required')
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

type Values = z.infer<typeof loginSchema>;

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const isSignup = mode === 'signup';
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const ids = { email: useId(), password: useId(), hint: useId() };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(isSignup ? signupSchema : loginSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setServerError(null);
    try {
      if (isSignup) await auth.register(email, password);
      else await auth.login(email, password);
      // Back to the page they were sent away from, if any.
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? '/', { replace: true });
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err
          : new ApiError(0, ['Something went wrong. Please try again.']),
      );
    }
  });

  return (
    <main className="flex min-h-full flex-col items-center justify-center px-4 py-10">
      <title>{isSignup ? 'Sign up · To-Do' : 'Log in · To-Do'}</title>
      <Logo className="mb-8" />
      <div className="w-full max-w-sm rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-border sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight">
          {isSignup ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          {isSignup
            ? 'Your lists, on every device.'
            : 'Log in to see your lists.'}
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          {serverError && (
            <Alert>
              {serverError.messages.join('. ')}
              {serverError.status === 409 && (
                <>
                  {' '}
                  <Link to="/login" className="font-semibold underline">
                    Log in instead
                  </Link>
                </>
              )}
            </Alert>
          )}

          <div className="space-y-1.5">
            <label htmlFor={ids.email} className="text-[15px] font-medium">
              Email
            </label>
            <Input
              id={ids.email}
              type="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              autoFocus
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? `${ids.email}-err` : undefined}
              {...register('email')}
            />
            {errors.email && (
              <p id={`${ids.email}-err`} className="text-sm text-danger">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor={ids.password} className="text-[15px] font-medium">
              Password
            </label>
            <div className="relative">
              <Input
                id={ids.password}
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                className="pr-12"
                aria-invalid={!!errors.password}
                aria-describedby={
                  errors.password
                    ? `${ids.password}-err`
                    : isSignup
                      ? ids.hint
                      : undefined
                }
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-muted hover:text-fg"
              >
                {showPassword ? (
                  <EyeOff className="size-5" aria-hidden />
                ) : (
                  <Eye className="size-5" aria-hidden />
                )}
              </button>
            </div>
            {errors.password ? (
              <p id={`${ids.password}-err`} className="text-sm text-danger">
                {errors.password.message}
              </p>
            ) : (
              isSignup && (
                <p id={ids.hint} className="text-sm text-muted">
                  At least 8 characters.
                </p>
              )
            )}
          </div>

          <Button type="submit" loading={isSubmitting} className="w-full">
            {isSignup ? 'Create account' : 'Log in'}
          </Button>
        </form>
      </div>

      <p className="mt-6 text-[15px] text-muted">
        {isSignup ? 'Already have an account?' : 'New here?'}{' '}
        <Link
          to={isSignup ? '/login' : '/signup'}
          state={location.state}
          className="inline-block py-2 font-semibold text-accent hover:underline"
        >
          {isSignup ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </main>
  );
}