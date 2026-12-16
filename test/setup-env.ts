
import { resolve } from 'node:path';
import { config } from 'dotenv';

// Load .env before the application modules are imported.
if (!process.env.DATABASE_URL) {
  const result = config({
    path: resolve(__dirname, '..', '.env'),
    override: true,
  });

  if (result.error) {
    throw new Error(`Failed to load .env: ${result.error.message}`);
  }
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is still missing after loading .env.');
}

process.env.NODE_ENV = 'test';
process.env.MIGRATE_ON_START = 'false';
process.env.JWT_ACCESS_SECRET ??=
  'test-secret-that-is-long-enough-1234567890';
