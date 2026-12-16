/**
 * Creates (or resets) the demo account judges use, with two lists and a mix
 * of done and open items. Safe to run more than once.
 *
 *   pnpm db:seed
 *
 * Requires SEED_PASSWORD; SEED_EMAIL defaults to demo@example.com.
 */
import * as bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db, pool } from './index';
import { runMigrations } from './migrate';
import { items, lists, users } from './schema';

const email = (process.env.SEED_EMAIL ?? 'demo@example.com').toLowerCase();
// No built-in default: this repo is public, so a fallback password here
// would let anyone log in to a production demo account.
const password = process.env.SEED_PASSWORD;
if (!password || password.length < 8) {
  console.error(
    'Set SEED_PASSWORD (at least 8 characters) in .env or the environment.',
  );
  process.exit(1);
}

const data: { name: string; items: [string, boolean][] }[] = [
  {
    name: 'Groceries',
    items: [
      ['Milk', true],
      ['Eggs', false],
      ['Bread', false],
      ['Coffee beans', true],
    ],
  },
  {
    name: 'Weekend',
    items: [
      ['Clean the kitchen', false],
      ['Call grandma', true],
      ['Go for a run', false],
    ],
  },
];

async function main() {
  await runMigrations();
  const passwordHash = await bcrypt.hash(password, 12);

  const [user] = await db
    .insert(users)
    .values({ email, name: 'Demo', passwordHash })
    .onConflictDoUpdate({
      target: users.email,
      set: { passwordHash, updatedAt: new Date() },
    })
    .returning();

  await db.delete(lists).where(eq(lists.userId, user.id));

  for (const list of data) {
    const [created] = await db
      .insert(lists)
      .values({ userId: user.id, name: list.name })
      .returning();
    await db
      .insert(items)
      .values(
        list.items.map(([text, done]) => ({ listId: created.id, text, done })),
      );
  }

  console.log(`Seeded ${email} with ${data.length} lists.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
