import { ListChecks } from 'lucide-react';
import { useLists } from '../lib/queries';

/** Desktop placeholder when no list is selected (hidden on phones). */
export function ListsIndex() {
  const lists = useLists();
  const hasLists = (lists.data?.length ?? 0) > 0;

  return (
    <section className="flex w-full flex-col items-center justify-center rounded-2xl bg-surface p-10 text-center ring-1 ring-border">
      <title>My lists · To-Do</title>
      <span className="grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
        <ListChecks className="size-7" aria-hidden />
      </span>
      <h2 className="mt-4 text-xl font-semibold">
        {hasLists ? 'Pick a list' : 'Create your first list'}
      </h2>
      <p className="mt-1 max-w-xs text-[15px] text-muted">
        {hasLists
          ? 'Choose a list on the left to see its items.'
          : 'Type a name on the left, such as "Groceries", and press Create.'}
      </p>
    </section>
  );
}
