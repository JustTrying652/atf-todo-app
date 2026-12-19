import { ListChecks, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button, Input } from '../components/ui';
import { useCreateList } from '../lib/queries';

export function ListsIndex() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const create = useCreateList();
  const navigate = useNavigate();

  const close = () => {
    setOpen(false);
    setName('');
    setError('');
  };

  return (
    <section className="flex flex-1 flex-col items-center justify-center rounded-2xl bg-surface p-8 text-center ring-1 ring-border">
      <title>My lists · Maventa</title>
      <span className="grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
        <ListChecks className="size-7" aria-hidden />
      </span>
      <h1 className="mt-4 text-xl font-bold tracking-tight">Pick a list</h1>
      <p className="mt-1 max-w-xs text-[15px] text-muted">
        Choose a list on the left to see its items, or create a new one right
        here.
      </p>

      {!open ? (
        <Button onClick={() => setOpen(true)} className="mt-6 px-5">
          <Plus className="size-4" aria-hidden />
          Create a new list
        </Button>
      ) : (
        <form
          noValidate
          className="mt-6 w-full max-w-sm space-y-2 text-left"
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
              autoFocus
              placeholder="List name, e.g. Groceries"
              aria-invalid={!!error}
              aria-describedby={error ? 'new-list-error' : undefined}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              onKeyDown={(e) => e.key === 'Escape' && close()}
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
          <button
            type="button"
            onClick={close}
            className="min-h-9 px-1 text-sm text-muted hover:text-fg"
          >
            Cancel
          </button>
        </form>
      )}
    </section>
  );
}