import { Calendar, Check, CheckCircle2, Moon, Smartphone } from 'lucide-react';
import { Link } from 'react-router';
import { ThemeToggle } from '../components/ThemeToggle';
import { Button, Logo } from '../components/ui';

const FEATURES = [
  {
    icon: Smartphone,
    title: 'Synced everywhere',
    description:
      'Your lists live securely on the server, so what you check off on your phone is already updated on your laptop.',
  },
  {
    icon: Calendar,
    title: 'Due dates that stand out',
    description:
      'Add calendar dates to any task. Overdue items highlight clearly so nothing important slips past you.',
  },
  {
    icon: Moon,
    title: 'Built for calm focus',
    description:
      'Switch between warm light and deep charcoal dark mode, filter by status, or collapse the sidebar anytime.',
  },
];

export function LandingPage() {
  return (
    <div className="flex min-h-full flex-col bg-bg text-fg">
      <title>Maventa · Calm, focused task lists</title>

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link
          to="/"
          className="rounded-lg transition-opacity hover:opacity-80"
          aria-label="Maventa home"
        >
          <Logo />
        </Link>
        <nav
          aria-label="Primary"
          className="flex items-center gap-2 sm:gap-3"
        >
          <ThemeToggle />
          <Link
            to="/login"
            className="inline-flex min-h-10 items-center rounded-xl px-3.5 text-[15px] font-semibold text-fg transition-colors hover:bg-surface-2"
          >
            Log in
          </Link>
          <Link to="/signup">
            <Button className="min-h-10 px-4 text-[15px]">Get started</Button>
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pt-8 pb-16 sm:px-8 sm:pt-12">
        <section className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold tracking-wide text-accent uppercase">
              Simple multi-device lists
            </p>
            <h1 className="mt-4 text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl">
              Organize your day without the clutter.
            </h1>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted">
              Maventa keeps your personal lists, deadlines, and progress in one
              calm workspace—private to your account and ready on any browser.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/signup">
                <Button className="px-6">Create free account</Button>
              </Link>
              <Link
                to="/login"
                className="inline-flex min-h-11 items-center rounded-xl px-5 text-[15px] font-semibold text-fg ring-1 ring-border transition-colors hover:bg-surface-2"
              >
                I have an account
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div
              aria-hidden
              className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-border sm:p-7"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Weekend</h2>
                  <p className="mt-0.5 text-sm text-muted">2 open · 1 done</p>
                </div>
                <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted">
                  33% done
                </span>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                <div className="h-full w-1/3 rounded-full bg-success" />
              </div>

              <ul className="mt-5 divide-y divide-border">
                <li className="flex items-center gap-3 py-3">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-muted/60" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">Review project notes</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-accent">
                      <Calendar className="size-3" />
                      Today
                    </p>
                  </div>
                </li>
                <li className="flex items-center gap-3 py-3">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-muted/60" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">Pick up groceries</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-danger">
                      <Calendar className="size-3" />
                      Overdue · Dec 18
                    </p>
                  </div>
                </li>
                <li className="flex items-center gap-3 py-3">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-accent bg-accent text-accent-fg">
                    <Check className="size-3" strokeWidth={3.5} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-muted line-through">
                      Call grandma
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-success">
                      <CheckCircle2 className="size-3" />
                      Completed
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section
          aria-label="Features"
          className="mt-16 grid gap-6 border-t border-border pt-12 sm:grid-cols-3"
        >
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="space-y-2">
              <span className="grid size-9 place-items-center rounded-xl bg-accent-soft text-accent">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="text-base font-semibold">{title}</h3>
              <p className="text-[15px] leading-relaxed text-muted">
                {description}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-border py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 text-sm text-muted sm:px-8">
          <span>Maventa · Built by ML Mavericks</span>
          <Link
            to="/privacy"
            className="font-medium transition-colors hover:text-fg hover:underline"
          >
            Privacy & Cookies
          </Link>
        </div>
      </footer>
    </div>
  );
}