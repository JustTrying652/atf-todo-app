import type {
  AuthResponse,
  Item,
  ListDetail,
  ListSummary,
} from './types';

export class ApiError extends Error {
  constructor(
    public status: number,
    public messages: string[],
  ) {
    super(messages[0] ?? 'Something went wrong');
  }
}

// The access token lives only in memory, never in localStorage, so other
// scripts on the page can't read it. The long-lived session is an httpOnly
// cookie the browser sends to /api/auth/* automatically.
let accessToken: string | null = null;
let onSessionExpired: (() => void) | null = null;
let refreshing: Promise<AuthResponse | null> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

/** Restores the session from the cookie. Concurrent calls share one request. */
export function refreshSession(): Promise<AuthResponse | null> {
  refreshing ??= (async () => {
    try {
      const res = await fetch('/api/auth/refresh', { method: 'POST' });
      if (!res.ok) {
        accessToken = null;
        return null;
      }
      const data = (await res.json()) as AuthResponse;
      accessToken = data.accessToken;
      return data;
    } catch {
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

function toMessages(status: number, body: unknown): string[] {
  if (status === 429) {
    return ['Too many attempts. Please wait a minute and try again.'];
  }
  const message = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.map(String);
  if (typeof message === 'string' && message) return [message];
  return ['Something went wrong. Please try again.'];
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
  retry = true,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, [
      "Can't reach the server. Check your connection and try again.",
    ]);
  }

  // The access token lasts 15 minutes. When it expires, get a new one from
  // the session cookie and retry once. Auth endpoints report their own 401s.
  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    if (await refreshSession()) return request<T>(path, options, false);
    onSessionExpired?.();
  }

  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null);
    throw new ApiError(res.status, toMessages(res.status, body));
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  register: (email: string, password: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: { email, password },
    }),
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),

  lists: () => request<ListSummary[]>('/lists'),
  list: (id: string) => request<ListDetail>(`/lists/${id}`),
  createList: (name: string) =>
    request<ListSummary>('/lists', { method: 'POST', body: { name } }),
  renameList: (id: string, name: string) =>
    request<ListSummary>(`/lists/${id}`, { method: 'PATCH', body: { name } }),
  deleteList: (id: string) =>
    request<void>(`/lists/${id}`, { method: 'DELETE' }),

  addItem: (listId: string, text: string) =>
    request<Item>(`/lists/${listId}/items`, { method: 'POST', body: { text } }),
  updateItem: (
    id: string,
    changes: { text?: string; done?: boolean; dueDate?: string | null },
  ) => request<Item>(`/items/${id}`, { method: 'PATCH', body: changes }),
  deleteItem: (id: string) =>
    request<void>(`/items/${id}`, { method: 'DELETE' }),
};
