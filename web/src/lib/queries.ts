import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, ApiError } from './api';
import type { Item, ListDetail, ListSummary } from './types';

export const keys = {
  lists: ['lists'] as const,
  list: (id: string) => ['lists', id] as const,
};

const showError = (err: unknown) =>
  toast.error(err instanceof ApiError ? err.message : 'Something went wrong');

export function useLists() {
  return useQuery({ queryKey: keys.lists, queryFn: api.lists });
}

export function useList(id: string) {
  return useQuery({ queryKey: keys.list(id), queryFn: () => api.list(id) });
}

export function useCreateList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.createList(name),
    onSuccess: (list) => {
      qc.setQueryData<ListSummary[]>(keys.lists, (old = []) => [...old, list]);
      qc.setQueryData<ListDetail>(keys.list(list.id), { ...list, items: [] });
    },
    onError: showError,
  });
}

export function useRenameList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      api.renameList(id, name),
    onSuccess: (list) => {
      qc.setQueryData<ListSummary[]>(keys.lists, (old) =>
        old?.map((l) => (l.id === list.id ? { ...l, name: list.name } : l)),
      );
      qc.setQueryData<ListDetail>(keys.list(list.id), (old) =>
        old ? { ...old, name: list.name } : old,
      );
    },
    onError: showError,
  });
}

export function useDeleteList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteList(id),
    onSuccess: (_data, id) => {
      qc.setQueryData<ListSummary[]>(keys.lists, (old) =>
        old?.filter((l) => l.id !== id),
      );
      qc.removeQueries({ queryKey: keys.list(id) });
    },
    onError: showError,
  });
}

/** Recomputes a list's counts in both the detail and the sidebar caches. */
function writeItems(
  qc: QueryClient,
  listId: string,
  update: (items: Item[]) => Item[],
) {
  qc.setQueryData<ListDetail>(keys.list(listId), (old) => {
    if (!old) return old;
    const items = update(old.items);
    return {
      ...old,
      items,
      openCount: items.filter((i) => !i.done).length,
      totalCount: items.length,
    };
  });
  const detail = qc.getQueryData<ListDetail>(keys.list(listId));
  if (detail) {
    qc.setQueryData<ListSummary[]>(keys.lists, (old) =>
      old?.map((l) =>
        l.id === listId
          ? { ...l, openCount: detail.openCount, totalCount: detail.totalCount }
          : l,
      ),
    );
  }
}

/**
 * Optimistic item changes: the UI updates instantly and rolls back if the
 * server says no.
 */
function useOptimisticItemMutation<V>(
  listId: string,
  mutationFn: (vars: V) => Promise<unknown>,
  apply: (items: Item[], vars: V) => Item[],
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onMutate: async (vars: V) => {
      await qc.cancelQueries({ queryKey: keys.list(listId) });
      const previous = qc.getQueryData<ListDetail>(keys.list(listId));
      writeItems(qc, listId, (items) => apply(items, vars));
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        const prev = context.previous;
        writeItems(qc, listId, () => prev.items);
      }
      showError(err);
    },
    onSettled: () =>
      qc.invalidateQueries({ queryKey: keys.lists, exact: true }),
  });
}

export function useAddItem(listId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => api.addItem(listId, text),
    onSuccess: (item) => writeItems(qc, listId, (items) => [...items, item]),
    onError: showError,
  });
}

export function useUpdateItem(listId: string) {
  return useOptimisticItemMutation(
    listId,
    ({
      id,
      ...changes
    }: {
      id: string;
      text?: string;
      done?: boolean;
      dueDate?: string | null;
    }) => api.updateItem(id, changes),
    (items, { id, ...changes }) =>
      items.map((i) =>
        i.id === id
          ? { ...i, ...changes, updatedAt: new Date().toISOString() }
          : i,
      ),
  );
}

export function useDeleteItem(listId: string) {
  return useOptimisticItemMutation(
    listId,
    (id: string) => api.deleteItem(id),
    (items, id) => items.filter((i) => i.id !== id),
  );
}
