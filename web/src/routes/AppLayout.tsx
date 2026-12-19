import {
  ChevronRight,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useMatch } from 'react-router';
import { ThemeToggle } from '../components/ThemeToggle';
import { Alert, Button, IconButton, Logo, Spinner } from '../components/ui';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { useLists } from '../lib/queries';

/**
 * - Desktop: lists in a collapsible sidebar, main workspace on the right.
 * - Phone: one screen at a time, either all lists or one list.
 */
export function AppLayout({ children }: { children?: ReactNode }) {
  const onListPage = !!useMatch('/lists/:id');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="mx-auto flex min-h-full max-w-6xl md:h-full md:gap-6 md:p-6">
      {sidebarOpen && (
        <aside
          className={cn(
            'w-full flex-col gap-4 px-4 pt-4 pb-6 min-h-full md:min-h-0 md:flex md:w-80 md:shrink-0 md:overflow-y-auto md:p-0',
            onListPage ? 'hidden' : 'flex',
          )}
        >
          <Sidebar onCollapse={() => setSidebarOpen(false)} />
        </aside>
      )}
      <main
        className={cn(
          'min-w-0 flex-1 flex-col md:overflow-y-auto',
          onListPage ? 'flex' : 'hidden md:flex',
        )}
      >
        <div className="mb-3 hidden items-center justify-between gap-2 md:flex">
          <div>
            {!sidebarOpen && (
              <Button
                variant="secondary"
                onClick={() => setSidebarOpen(true)}
                className="min-h-9 px-3 text-sm"
              >
                <PanelLeftOpen className="size-4" aria-hidden />
                Show lists
              </Button>
            )}
          </div>
          <ThemeToggle />
        </div>
        {children ?? <Outlet />}
      </main>
    </div>
  );
}

function Sidebar({ onCollapse }: { onCollapse: () => void }) {
  const { user, logout } = useAuth();
  const lists = useLists();
  const isEmpty = lists.data?.length === 0;
  const totalOpen =
    lists.data?.reduce((sum, list) => sum + list.openCount, 0) ?? 0;

  return (
    <>
      <header className="flex items-center justify-between gap-2">
        <Link
          to="/"
          className="rounded-lg transition-opacity hover:opacity-80"
          aria-label="Maventa home"
        >
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <div className="md:hidden">
            <ThemeToggle />
          </div>
          <IconButton
            label="Hide sidebar"
            onClick={onCollapse}
            className="hidden md:grid"
          >
            <PanelLeftClose className="size-[18px]" aria-hidden />
          </IconButton>
        </div>
      </header>

      <div className="flex items-baseline justify-between gap-2 pt-2">
        <Link
          to="/"
          className="text-[28px] leading-tight font-bold tracking-tight transition-colors hover:text-accent"
        >
          My lists
        </Link>
        {!isEmpty && lists.data && (
          <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-semibold text-muted tabular-nums">
            {totalOpen} open
          </span>
        )}
      </div>

      {lists.isPending ? (
        <Spinner label="Loading lists" />
      ) : lists.isError ? (
        <Alert>
          Couldn't load your lists.{' '}
          <button
            className="font-semibold underline"
            onClick={() => void lists.refetch()}
          >
            Try again
          </button>
        </Alert>
      ) : isEmpty ? (
        <p className="text-[15px] text-muted">
          You don't have any lists yet. Create one in the main panel to get
          started.
        </p>
      ) : (
        <nav aria-label="Lists">
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
            {lists.data.map((list) => (
              <li key={list.id}>
                <NavLink
                  to={`/lists/${list.id}`}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-13 items-center gap-3 px-4 transition-colors hover:bg-surface-2',
                      isActive && 'bg-accent-soft hover:bg-accent-soft',
                    )
                  }
                >
                  <span className="min-w-0 flex-1 truncate text-[17px] font-medium">
                    {list.name}
                  </span>
                  <span className="shrink-0 text-[15px] text-muted tabular-nums">
                    {list.openCount} open
                  </span>
                  <ChevronRight
                    className="size-4 shrink-0 text-muted md:hidden"
                    aria-hidden
                  />
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {user && (
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-4">
          <p className="min-w-0 flex-1 truncate text-sm text-muted">
            Signed in as {user.email}
          </p>
          <Button
            variant="ghost"
            onClick={() => void logout()}
            className="min-h-9 shrink-0 px-2.5 text-sm"
          >
            <LogOut className="size-4" aria-hidden />
            Log out
          </Button>
        </div>
      )}
    </>
  );
}