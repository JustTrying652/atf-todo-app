import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { NewUser, User, users } from '../db/schema';

export type PublicUser = Pick<User, 'id' | 'email' | 'name' | 'role'>;

export function toPublicUser(user: User): PublicUser {
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

@Injectable()
export class UsersService {
  findByEmail(email: string) {
    return db.query.users.findFirst({ where: eq(users.email, email) });
  }

  findById(id: string) {
    return db.query.users.findFirst({ where: eq(users.id, id) });
  }

  findByResetTokenHash(hash: string) {
    return db.query.users.findFirst({ where: eq(users.resetTokenHash, hash) });
  }

  async create(data: NewUser) {
    const [user] = await db.insert(users).values(data).returning();
    return user;
  }

  async update(id: string, data: Partial<NewUser>) {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  findAll() {
    return db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users);
  }

  async delete(id: string) {
    const deleted = await db
      .delete(users)
      .where(eq(users.id, id))
      .returning({ id: users.id });
    return deleted.length > 0;
  }
}
