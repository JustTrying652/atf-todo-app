import { ChevronRight, LogOut, Plus } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useMatch, useNavigate } from 'react-router';
import { Alert, Button, Input, Logo, Spinner } from '../components/ui';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { useCreateList, useLists } from '../lib/queries';
import { ThemeToggle } from '../components/ThemeToggle';

/**
 * Desktop: lists in a sidebar, the open list on the right.
 * Phone: one screen at a time, either all lists or one list.
 */
export function AppLayout() {
  const onListPage = !!useMatch('/lists/:id');

  return (
    <div className="mx-auto flex max-w-6xl md:h-full md:gap-6 md:p-6">
      <aside
        className={cn(
          'w-full flex-col gap-4 px-4 pt-4 pb-10 md:flex md:w-80 md:shrink-0 md:overflow-y-auto md:p-0',
          onListPage ? 'hidden' : 'flex',
        )}
      >
        <Sidebar />
      </aside>
      <main
        className={cn(
          'min-w-0 flex-1 md:overflow-y-auto',
          onListPage ? 'flex' : 'hidden md:flex',
        )}
      >
        <Outlet />
      </main>
    </div>
  );
}

function Sidebar() {
  const { user, logout } = useAuth();
  const lists = useLists();
  const isEmpty = lists.data?.length === 0;

  return (
    <>
      <header className="flex items-center justify-between gap-2">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button variant="ghost" onClick={() => void logout()} className="px-3">
            <LogOut className="size-4" aria-hidden />
            Log out
          </Button>
        </div>
      </header>

      <div className="flex items-baseline justify-between pt-2">
        <h1 className="text-[28px] leading-tight font-bold tracking-tight">
          My lists
        </h1>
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
      ) : (
        <>
          {isEmpty && (
            <p className="text-[15px] text-muted">
              You don't have any lists yet. Name your first one to get started.
            </p>
          )}
          <NewListForm alwaysOpen={isEmpty} />
          {!isEmpty && (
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
        </>
      )}

      {user && (
        <p className="mt-auto truncate pt-4 text-center text-sm text-muted">
          Signed in as {user.email}
        </p>
      )}
    </>
  );
}

function NewListForm({ alwaysOpen }: { alwaysOpen: boolean }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const create = useCreateList();
  const navigate = useNavigate();

  if (!open && !alwaysOpen) {
    return (
      <Button
        variant="secondary"
        onClick={() => setOpen(true)}
        className="justify-start text-accent"
      >
        <Plus className="size-5" aria-hidden />
        New list
      </Button>
    );
  }

  const close = () => {
    setOpen(false);
    setName('');
    setError('');
  };

  return (
    <form
      className="space-y-2"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) {
          setError('Give your list a name');
          return;
        }
        create.mutate(trimmed, {
          onSuccess: (list) => {
            close();
            navigate(`/lists/${list.id}`);
          },
        });
      }}
    >
      <label htmlFor="new-list-name" className="sr-only">
        List name
      </label>
      <div className="flex gap-2">
        <Input
          id="new-list-name"
          value={name}
          maxLength={100}
          autoFocus={!alwaysOpen}
          placeholder="List name, e.g. Groceries"
          aria-invalid={!!error}
          aria-describedby={error ? 'new-list-error' : undefined}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => e.key === 'Escape' && !alwaysOpen && close()}
        />
        <Button type="submit" loading={create.isPending}>
          Create
        </Button>
      </div>
      {error && (
        <p id="new-list-error" className="text-sm text-danger">
          {error}
        </p>
      )}
      {!alwaysOpen && (
        <button
          type="button"
          onClick={close}
          className="min-h-11 px-1 text-[15px] text-muted hover:text-fg"
        >
          Cancel
        </button>
      )}
    </form>
  );
}
