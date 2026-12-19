import { Calendar, Check, Pencil, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { useDeleteItem, useUpdateItem } from '../lib/queries';
import type { Item } from '../lib/types';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDueLabel(dueDate: string, done: boolean) {
  const today = getTodayIso();
  const [y, m, d] = dueDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const shortDate = dateObj.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  if (done) return { text: shortDate, tone: 'muted' as const };
  if (dueDate < today)
    return { text: `Overdue · ${shortDate}`, tone: 'danger' as const };
  if (dueDate === today) return { text: 'Today', tone: 'accent' as const };
  return { text: shortDate, tone: 'muted' as const };
}

export function ItemRow({ item }: { item: Item }) {
  const update = useUpdateItem(item.listId);
  const remove = useDeleteItem(item.listId);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.text);

  const startEditing = () => {
    setDraft(item.text);
    setEditing(true);
  };

  const save = () => {
    setEditing(false);
    const text = draft.trim();
    // Empty text puts the old text back rather than saving a blank item.
    if (text && text !== item.text) update.mutate({ id: item.id, text });
  };

  const due = item.dueDate ? formatDueLabel(item.dueDate, item.done) : null;

  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 py-1.5 sm:flex-nowrap">
      <button
        type="button"
        role="checkbox"
        aria-checked={item.done}
        aria-label={
          item.done
            ? `Mark "${item.text}" as open`
            : `Mark "${item.text}" as done`
        }
        onClick={() => update.mutate({ id: item.id, done: !item.done })}
        className="group flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-fg"
      >
        <span
          className={cn(
            'grid size-[22px] place-items-center rounded-full border-2 transition-colors',
            item.done
              ? 'border-accent bg-accent text-accent-fg'
              : 'border-muted/60 group-hover:border-accent',
          )}
        >
          {item.done && (
            <Check className="size-3.5" strokeWidth={3.5} aria-hidden />
          )}
        </span>
        <span className="hidden sm:inline">
          {item.done ? 'Undo' : 'Done'}
        </span>
      </button>

      {editing ? (
        <form
          className="min-w-0 flex-1 py-0.5"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label htmlFor={`edit-${item.id}`} className="sr-only">
            Edit item
          </label>
          <input
            id={`edit-${item.id}`}
            autoFocus
            value={draft}
            maxLength={500}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setDraft(item.text);
                setEditing(false);
              }
            }}
            className="min-h-9 w-full rounded-lg bg-surface-2 px-2.5 text-[17px] focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-accent"
          />
        </form>
      ) : (
        <button
          type="button"
          onClick={startEditing}
          title="Click to edit"
          className="min-h-11 min-w-0 flex-1 rounded-lg px-2 py-2 text-left text-[17px] leading-6 break-words hover:bg-surface-2"
        >
          <span className="sr-only">Edit: </span>
          <span
            className={cn(
              'block transition-colors',
              item.done && 'text-muted line-through decoration-muted/70',
            )}
          >
            {item.text}
          </span>
          {due && (
            <span
              className={cn(
                'mt-0.5 inline-flex items-center gap-1 text-xs font-medium',
                due.tone === 'danger' && 'text-danger',
                due.tone === 'accent' && 'text-accent',
                due.tone === 'muted' && 'text-muted',
              )}
            >
              <Calendar className="size-3" aria-hidden />
              {due.text}
            </span>
          )}
        </button>
      )}

      <div className="ml-auto flex shrink-0 items-center gap-1">
        {!editing && (
          <button
            type="button"
            onClick={startEditing}
            aria-label={`Edit "${item.text}"`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <Pencil className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Edit</span>
          </button>
        )}

        <div className="relative">
          <input
            ref={dateInputRef}
            type="date"
            aria-label={`Due date for "${item.text}"`}
            value={item.dueDate ?? ''}
            onChange={(e) =>
              update.mutate({
                id: item.id,
                dueDate: e.target.value ? e.target.value : null,
              })
            }
            className="sr-only"
          />
          <button
            type="button"
            aria-label={
              item.dueDate ? `Change due date (${item.dueDate})` : 'Set due date'
            }
            onClick={() => {
              if (typeof dateInputRef.current?.showPicker === 'function') {
                dateInputRef.current.showPicker();
              } else {
                dateInputRef.current?.click();
              }
            }}
            className={cn(
              'inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-fg',
              item.dueDate &&
                due?.tone === 'danger' &&
                'text-danger hover:bg-danger-soft hover:text-danger',
              item.dueDate && due?.tone === 'accent' && 'text-accent',
            )}
          >
            <Calendar className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">
              {item.dueDate ? 'Date' : 'Due'}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => remove.mutate(item.id)}
          aria-label={`Delete "${item.text}"`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-danger-soft hover:text-danger"
        >
          <Trash2 className="size-3.5" aria-hidden />
          <span className="hidden sm:inline">Delete</span>
        </button>
      </div>
    </li>
  );
}