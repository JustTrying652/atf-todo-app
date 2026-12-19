import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { ThemeToggle } from '../components/ThemeToggle';
import { Logo } from '../components/ui';

export function PrivacyPage() {
  return (
    <div className="flex min-h-full flex-col bg-bg text-fg">
      <title>Privacy & Cookies · Maventa</title>

      <header className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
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
            Back
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-4 pb-16 sm:px-8">
        <div className="rounded-2xl bg-surface p-6 shadow-sm ring-1 ring-border sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold tracking-wide text-accent uppercase">
            <ShieldCheck className="size-3.5" aria-hidden />
            Data privacy
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">
            Privacy & Cookies Notice
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            Last updated: December 2026 · Built by ML Mavericks for the ATF AI
            Challenge Kenya.
          </p>

          <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-fg">
            <section>
              <h2 className="text-lg font-semibold">1. What we collect</h2>
              <p className="mt-1.5 text-muted">
                When you create a Maventa account, we store only what is needed
                to run the app: your email address, a securely hashed password
                (we never store plain-text passwords), and the lists, tasks, and
                due dates you create.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold">
                2. How we use your data
              </h2>
              <p className="mt-1.5 text-muted">
                Your data is used solely to authenticate you, isolate your lists
                from other users, and sync your tasks across your devices. We do
                not sell, rent, or share your personal information with third
                parties for marketing or analytics.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold">3. Cookies & storage</h2>
              <p className="mt-1.5 text-muted">
                Maventa uses a single strictly necessary{' '}
                <code className="rounded bg-surface-2 px-1.5 py-0.5 text-sm text-fg">
                  httpOnly
                </code>{' '}
                session cookie to keep you signed in securely, and your
                browser&apos;s{' '}
                <code className="rounded bg-surface-2 px-1.5 py-0.5 text-sm text-fg">
                  localStorage
                </code>{' '}
                only to remember your light or dark theme preference. We do not
                use tracking, advertising, or third-party analytics cookies.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold">
                4. Your rights (Kenya Data Protection Act, 2019)
              </h2>
              <p className="mt-1.5 text-muted">
                You may edit or delete your lists and items at any time directly
                in the app. To request permanent deletion of your account and
                all associated data, contact the ML Mavericks team via the
                project repository on GitHub.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}