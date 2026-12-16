import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import { and, eq, gt, lt } from 'drizzle-orm';
import { db } from '../db';
import { sessions } from '../db/schema';

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const sha256 = (value: string) =>
  crypto.createHash('sha256').update(value).digest('hex');

@Injectable()
export class SessionsService {
  /** Creates a session and returns the raw token to put in the cookie. */
  async create(userId: string) {
    const token = crypto.randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await db
      .insert(sessions)
      .values({ userId, tokenHash: sha256(token), expiresAt });

    // Opportunistic cleanup so the table doesn't grow forever.
    void db
      .delete(sessions)
      .where(lt(sessions.expiresAt, new Date()))
      .catch(() => undefined);

    return { token, expiresAt };
  }

  /** Returns the user id for a valid, unexpired session token. */
  async findUserId(token: string) {
    const session = await db.query.sessions.findFirst({
      where: and(
        eq(sessions.tokenHash, sha256(token)),
        gt(sessions.expiresAt, new Date()),
      ),
    });
    return session?.userId ?? null;
  }

  async revoke(token: string) {
    await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  }

  async revokeAllForUser(userId: string) {
    await db.delete(sessions).where(eq(sessions.userId, userId));
  }
}
