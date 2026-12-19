export type User = { id: string; email: string; name: string; role: string };

export type AuthResponse = { accessToken: string; user: User };

export type ListSummary = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  openCount: number;
  totalCount: number;
};

export type Item = {
  id: string;
  listId: string;
  text: string;
  done: boolean;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ListDetail = ListSummary & { items: Item[] };
