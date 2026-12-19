import { Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { items, lists } from '../db/schema';

const listColumns = {
  id: lists.id,
  name: lists.name,
  createdAt: lists.createdAt,
  updatedAt: lists.updatedAt,
};

const itemColumns = {
  id: items.id,
  listId: items.listId,
  text: items.text,
  done: items.done,
  dueDate: items.dueDate,
  createdAt: items.createdAt,
  updatedAt: items.updatedAt,
};

// Lists are looked up by id AND owner, so another user's list is simply
// "not found": we never confirm that someone else's id exists.
const notFound = () => new NotFoundException('List not found');

@Injectable()
export class ListsService {
  findAllForUser(userId: string) {
    return db
      .select({
        ...listColumns,
        openCount:
          sql<number>`count(${items.id}) filter (where ${items.done} = false)`.mapWith(
            Number,
          ),
        totalCount: sql<number>`count(${items.id})`.mapWith(Number),
      })
      .from(lists)
      .leftJoin(items, eq(items.listId, lists.id))
      .where(eq(lists.userId, userId))
      .groupBy(lists.id)
      .orderBy(asc(lists.createdAt));
  }

  async findOne(id: string, userId: string) {
    const [list] = await db
      .select(listColumns)
      .from(lists)
      .where(and(eq(lists.id, id), eq(lists.userId, userId)));
    if (!list) throw notFound();

    const listItems = await db
      .select(itemColumns)
      .from(items)
      .where(eq(items.listId, id))
      .orderBy(asc(items.createdAt));

    return {
      ...list,
      openCount: listItems.filter((i) => !i.done).length,
      totalCount: listItems.length,
      items: listItems,
    };
  }

  async create(userId: string, name: string) {
    const [list] = await db
      .insert(lists)
      .values({ userId, name })
      .returning(listColumns);
    return { ...list, openCount: 0, totalCount: 0 };
  }

  async rename(id: string, userId: string, name: string) {
    const [list] = await db
      .update(lists)
      .set({ name, updatedAt: new Date() })
      .where(and(eq(lists.id, id), eq(lists.userId, userId)))
      .returning(listColumns);
    if (!list) throw notFound();
    return list;
  }

  async delete(id: string, userId: string) {
    const deleted = await db
      .delete(lists)
      .where(and(eq(lists.id, id), eq(lists.userId, userId)))
      .returning({ id: lists.id });
    if (deleted.length === 0) throw notFound();
    return { message: 'List deleted' };
  }

  /** Throws 404 unless the list exists and belongs to the user. */
  async assertOwned(id: string, userId: string) {
    const [list] = await db
      .select({ id: lists.id })
      .from(lists)
      .where(and(eq(lists.id, id), eq(lists.userId, userId)));
    if (!list) throw notFound();
  }
}

export { itemColumns };
