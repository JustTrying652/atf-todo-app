import { ChevronLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ItemRow } from '../components/ItemRow';
import { Alert, Button, Input, Spinner } from '../components/ui';
import { ApiError } from '../lib/api';
import { cn } from '../lib/cn';
import {
  useAddItem,
  useDeleteItem,
  useDeleteList,
  useList,
  useRenameList,
} from '../lib/queries';
import type { ListDetail } from '../lib/types';

type Filter = 'all' | 'open' | 'done';

function Panel({ children }: { children: ReactNode }) {
  return (
    <section className="flex w-full flex-col px-4 pt-3 pb-10 md:rounded-2xl md:bg-surface md:p-8 md:ring-1 md:ring-border">
      {children}
    </section>
  );
}

function BackLink() {
  return (
    <Link
      to="/"
      className="-ml-2 inline-flex min-h-11 items-center gap-0.5 self-start pr-3 text-[17px] text-accent md:hidden"
    >
      <ChevronLeft className="size-6" aria-hidden />
      Lists
    </Link>
  );
}

export function ListPage() {
  const { id = '' } = useParams();
  const list = useList(id);

  if (list.isPending) {
    return (
      <Panel>
        <BackLink />
        <Spinner label="Loading list" />
      </Panel>
    );
  }

  if (list.isError) {
    const missing =
      list.error instanceof ApiError &&
      (list.error.status === 404 || list.error.status === 400);
    return (
      <Panel>
        <BackLink />
        <title>List not found · Maventa</title>
        {missing ? (
          <div className="py-16 text-center">
            <h1 className="text-xl font-semibold">List not found</h1>
            <p className="mt-1 text-[15px] text-muted">
              It may have been deleted.
            </p>
            <Link
              to="/"
              className="mt-4 inline-block py-2 font-semibold text-accent"
            >
              Back to my lists
            </Link>
          </div>
        ) : (
          <Alert>
            Couldn't load this list.{' '}
            <button
              className="font-semibold underline"
              onClick={() => void list.refetch()}
            >
              Try again
            </button>
          </Alert>
        )}
      </Panel>
    );
  }

  // key: switching lists starts with fresh edit and filter state.
  return <ListView key={list.data.id} list={list.data} />;
}

function ListView({ list }: { list: ListDetail }) {
  const navigate = useNavigate();
  const rename = useRenameList();
  const deleteList = useDeleteList();
  const deleteItem = useDeleteItem(list.id);
  const [renaming, setRenaming] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  const doneCount = list.totalCount - list.openCount;
  const progress =
    list.totalCount === 0 ? 0 : Math.round((doneCount / list.totalCount) * 100);

  // Open items first (newest at the top, right under the input), then
  // completed items, most recently completed first.
  const { open, done } = useMemo(() => {
    const byNewest = (a: string, b: string) => b.localeCompare(a);
    return {
      open: list.items
        .filter((i) => !i.done)
        .sort((a, b) => byNewest(a.createdAt, b.createdAt)),
      done: list.items
        .filter((i) => i.done)
        .sort((a, b) => byNewest(a.updatedAt, b.updatedAt)),
    };
  }, [list.items]);

  const summary =
    list.totalCount === 0
      ? 'No items yet'
      : list.openCount === 0
        ? 'All done'
        : `${list.openCount} open · ${doneCount} done`;

  const handleClearCompleted = async () => {
    if (done.length === 0) return;
    setClearing(true);
    try {
      await Promise.all(done.map((item) => deleteItem.mutateAsync(item.id)));
      setConfirmClearOpen(false);
      toast.success(
        `Cleared ${done.length} completed ${done.length === 1 ? 'item' : 'items'}`,
      );
      if (filter === 'done') setFilter('all');
    } catch {
      toast.error("Couldn't clear all completed items. Please try again.");
    } finally {
      setClearing(false);
    }
  };

  const showOpen = filter === 'all' || filter === 'open';
  const showDone = filter === 'all' || filter === 'done';

  return (
    <Panel>
      <title>{`${list.name} · Maventa`}</title>
      <BackLink />

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {renaming ? (
            <RenameForm
              name={list.name}
              saving={rename.isPending}
              onCancel={() => setRenaming(false)}
              onSave={(name) => {
                if (name === list.name) return setRenaming(false);
                rename.mutate(
                  { id: list.id, name },
                  { onSuccess: () => setRenaming(false) },
                );
              }}
            />
          ) : (
            <h1 className="text-[28px] leading-tight font-bold tracking-tight break-words">
              {list.name}
            </h1>
          )}
          <p className="mt-1 text-[15px] text-muted" aria-live="polite">
            {summary}
          </p>
          {list.totalCount > 0 && !renaming && (
            <div
              className="mt-2.5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-surface-2"
              aria-label={`${progress}% completed`}
            >
              <div
                className="h-full rounded-full bg-success transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>
        {!renaming && (
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => setRenaming(true)}
              className="min-h-9 px-3 text-sm"
            >
              <Pencil className="size-3.5" aria-hidden />
              Rename
            </Button>
            <Button
              variant="secondary"
              onClick={() => setConfirmOpen(true)}
              className="min-h-9 px-3 text-sm hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 className="size-3.5" aria-hidden />
              Delete
            </Button>
          </div>
        )}
      </header>

      <AddItemForm listId={list.id} autoFocus={list.totalCount === 0} />

      {list.totalCount > 0 && (
        <div
          role="tablist"
          aria-label="Filter items"
          className="mt-4 inline-flex self-start rounded-xl bg-surface-2 p-1"
        >
          {(
            [
              { id: 'all', label: 'All', count: list.totalCount },
              { id: 'open', label: 'Open', count: open.length },
              { id: 'done', label: 'Done', count: done.length },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'min-h-9 rounded-lg px-3 text-sm font-medium transition-colors tabular-nums',
                  active
                    ? 'bg-surface text-fg shadow-xs ring-1 ring-border'
                    : 'text-muted hover:text-fg',
                )}
              >
                {tab.label} · {tab.count}
              </button>
            );
          })}
        </div>
      )}

      {list.totalCount === 0 ? (
        <p className="py-10 text-center text-[15px] text-muted">
          Add your first item above.
        </p>
      ) : (
        <>
          {showOpen && open.length > 0 && (
            <ul
              aria-label="Open items"
              className="mt-4 divide-y divide-border rounded-2xl bg-surface ring-1 ring-border md:rounded-none md:ring-0"
            >
              {open.map((item) => (
                <ItemRow key={item.id} item={item} />
              ))}
            </ul>
          )}
          {showOpen && open.length === 0 && (
            <p className="py-6 text-center text-[15px] text-success">
              Everything's done. Nice work!
            </p>
          )}
          {showDone && done.length > 0 && (
            <>
              <div
                className={cn(
                  'mb-2 flex items-center justify-between px-1',
                  showOpen ? 'mt-8' : 'mt-4',
                )}
              >
                <h2 className="text-[13px] font-semibold tracking-wide text-muted uppercase">
                  Completed · {done.length}
                </h2>
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className="min-h-9 rounded-lg px-2 text-sm font-medium text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                >
                  Clear completed
                </button>
              </div>
              <ul
                aria-label="Completed items"
                className="divide-y divide-border rounded-2xl bg-surface ring-1 ring-border md:rounded-none md:ring-0"
              >
                {done.map((item) => (
                  <ItemRow key={item.id} item={item} />
                ))}
              </ul>
            </>
          )}
          {filter === 'done' && done.length === 0 && (
            <p className="py-8 text-center text-[15px] text-muted">
              No completed items yet.
            </p>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete "${list.name}"?`}
        description={
          list.totalCount > 0
            ? `This list and its ${list.totalCount} ${list.totalCount === 1 ? 'item' : 'items'} will be deleted. You can't undo this.`
            : "This list will be deleted. You can't undo this."
        }
        confirmLabel="Delete list"
        loading={deleteList.isPending}
        onConfirm={() =>
          deleteList.mutate(list.id, {
            onSuccess: () => {
              setConfirmOpen(false);
              toast.success(`Deleted "${list.name}"`);
              navigate('/', { replace: true });
            },
          })
        }
      />

      <ConfirmDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title="Clear completed items?"
        description={`This will permanently delete ${done.length} completed ${done.length === 1 ? 'item' : 'items'} from "${list.name}". Open items won't be affected.`}
        confirmLabel="Clear completed"
        loading={clearing}
        onConfirm={() => void handleClearCompleted()}
      />
    </Panel>
  );
}

function RenameForm({
  name,
  saving,
  onSave,
  onCancel,
}: {
  name: string;
  saving: boolean;
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState('');

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = value.trim();
        if (!trimmed) return setError('List name is required');
        onSave(trimmed);
      }}
    >
      <label htmlFor="rename-list" className="sr-only">
        List name
      </label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="rename-list"
          autoFocus
          value={value}
          maxLength={100}
          aria-invalid={!!error}
          onChange={(e) => {
            setValue(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => e.key === 'Escape' && onCancel()}
          onFocus={(e) => e.target.select()}
          className="min-w-0 flex-1 text-xl font-semibold"
        />
        <Button type="submit" loading={saving}>
          Save
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </form>
  );
}

function AddItemForm({
  listId,
  autoFocus,
}: {
  listId: string;
  autoFocus: boolean;
}) {
  const add = useAddItem(listId);
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <form
      className="mt-6 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = text.trim();
        if (!trimmed) return;
        setText('');
        add.mutate(trimmed, {
          // Put the text back so nothing is lost if saving failed.
          onError: () => setText((current) => current || trimmed),
        });
        inputRef.current?.focus();
      }}
    >
      <label htmlFor="add-item" className="sr-only">
        New item
      </label>
      <Input
        ref={inputRef}
        id="add-item"
        value={text}
        maxLength={500}
        autoFocus={autoFocus}
        autoComplete="off"
        enterKeyHint="done"
        placeholder="Add an item"
        onChange={(e) => setText(e.target.value)}
      />
      <Button type="submit" disabled={!text.trim()} className="px-3.5">
        <Plus className="size-5" aria-hidden />
        <span className="max-sm:sr-only">Add</span>
      </Button>
    </form>
  );
}