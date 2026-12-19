import { Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '../db';
import { items, lists } from '../db/schema';
import { itemColumns, ListsService } from '../lists/lists.service';
import type { CreateItemDto, UpdateItemDto } from './dto/item.dto';

const notFound = () => new NotFoundException('Item not found');

@Injectable()
export class ItemsService {
  constructor(private listsService: ListsService) {}

  /** Subquery: ids of the lists this user owns. */
  private ownedListIds(userId: string) {
    return db
      .select({ id: lists.id })
      .from(lists)
      .where(eq(lists.userId, userId));
  }

  async create(listId: string, userId: string, dto: CreateItemDto) {
    await this.listsService.assertOwned(listId, userId);
    const [item] = await db
      .insert(items)
      .values({
        listId,
        text: dto.text,
        ...(dto.dueDate !== undefined ? { dueDate: dto.dueDate } : {}),
      })
      .returning(itemColumns);
    return item;
  }

  async update(id: string, userId: string, dto: UpdateItemDto) {
    const changes: Partial<typeof items.$inferInsert> = {};
    if (dto.text !== undefined) changes.text = dto.text;
    if (dto.done !== undefined) changes.done = dto.done;
    if (dto.dueDate !== undefined) changes.dueDate = dto.dueDate;

    const [item] = await db
      .update(items)
      .set({ ...changes, updatedAt: new Date() })
      .where(
        and(eq(items.id, id), inArray(items.listId, this.ownedListIds(userId))),
      )
      .returning(itemColumns);
    if (!item) throw notFound();
    return item;
  }

  async delete(id: string, userId: string) {
    const deleted = await db
      .delete(items)
      .where(
        and(eq(items.id, id), inArray(items.listId, this.ownedListIds(userId))),
      )
      .returning({ id: items.id });
    if (deleted.length === 0) throw notFound();
    return { message: 'Item deleted' };
  }
}