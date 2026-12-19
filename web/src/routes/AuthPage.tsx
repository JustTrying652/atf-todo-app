import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Smartphone,
} from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { ThemeToggle } from '../components/ThemeToggle';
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

const HIGHLIGHTS = [
  {
    icon: Smartphone,
    text: 'Synced across every phone, tablet, and desktop browser.',
  },
  {
    icon: Calendar,
    text: 'Track due dates with clear overdue and Today highlights.',
  },
  {
    icon: Lock,
    text: 'Your lists stay completely private to your account.',
  },
];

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
    <div className="flex min-h-full flex-col bg-bg text-fg">
      <title>{isSignup ? 'Sign up · Maventa' : 'Log in · Maventa'}</title>

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link
          to="/"
          className="rounded-lg transition-opacity hover:opacity-80"
          aria-label="Maventa home"
        >
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 pt-4 pb-12 sm:px-8">
        <div className="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left editorial brand panel (desktop) */}
          <aside className="hidden lg:col-span-6 lg:block">
            <div className="rounded-3xl bg-surface-2/70 p-10 ring-1 ring-border">
              <p className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold tracking-wide text-accent uppercase">
                {isSignup ? 'Start fresh' : 'Welcome back'}
              </p>
              <h2 className="mt-4 text-3xl leading-tight font-bold tracking-tight">
                {isSignup
                  ? 'A calmer home for everything on your plate.'
                  : 'Pick up right where you left off.'}
              </h2>
              <p className="mt-3 max-w-md text-[16px] leading-relaxed text-muted">
                Maventa keeps your personal lists, deadlines, and progress
                organized without distracting clutter.
              </p>

              <ul className="mt-8 space-y-4">
                {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-surface text-accent ring-1 ring-border">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="text-[15px] leading-relaxed text-fg">
                      {text}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex items-center gap-2 border-t border-border pt-6 text-sm text-muted">
                <CheckCircle2 className="size-4 text-success" aria-hidden />
                <span>Built by ML Mavericks · ATF AI Challenge Kenya</span>
              </div>
            </div>
          </aside>

          {/* Right form card */}
          <div className="mx-auto w-full max-w-md lg:col-span-6 lg:max-w-sm">
            <div className="rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-border sm:p-8">
              <h1 className="text-2xl font-bold tracking-tight">
                {isSignup ? 'Create your account' : 'Log in to Maventa'}
              </h1>
              <p className="mt-1 text-[15px] text-muted">
                {isSignup
                  ? 'Your lists, synced on every device.'
                  : 'Enter your email and password to see your lists.'}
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
                  <label
                    htmlFor={ids.email}
                    className="text-[15px] font-medium"
                  >
                    Email
                  </label>
                  <Input
                    id={ids.email}
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    autoCapitalize="none"
                    placeholder="you@example.com"
                    autoFocus
                    aria-invalid={!!errors.email}
                    aria-describedby={
                      errors.email ? `${ids.email}-err` : undefined
                    }
                    {...register('email')}
                  />
                  {errors.email && (
                    <p id={`${ids.email}-err`} className="text-sm text-danger">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={ids.password}
                    className="text-[15px] font-medium"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Input
                      id={ids.password}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        isSignup ? 'new-password' : 'current-password'
                      }
                      placeholder={
                        isSignup ? 'At least 8 characters' : 'Your password'
                      }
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
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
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
                    <p
                      id={`${ids.password}-err`}
                      className="text-sm text-danger"
                    >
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

            <p className="mt-6 text-center text-[15px] text-muted">
              {isSignup ? 'Already have an account?' : 'New to Maventa?'}{' '}
              <Link
                to={isSignup ? '/login' : '/signup'}
                state={location.state}
                className="inline-block py-2 font-semibold text-accent hover:underline"
              >
                {isSignup ? 'Log in' : 'Create an account'}
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}