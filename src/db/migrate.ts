import { join } from 'path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, pool } from './index';

/** Applies any pending SQL migrations from the /drizzle folder. */
export function runMigrations() {
  return migrate(db, {
    migrationsFolder: join(__dirname, '..', '..', 'drizzle'),
  });
}

// `pnpm db:migrate` runs this file directly.
if (require.main === module) {
  runMigrations()
    .then(() => console.log('Migrations applied.'))
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
