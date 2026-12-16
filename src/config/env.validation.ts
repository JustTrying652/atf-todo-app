const REQUIRED = ['DATABASE_URL', 'JWT_ACCESS_SECRET'] as const;

/** Fails fast at startup instead of on the first request. */
export function validateEnv(config: Record<string, unknown>) {
  const missing = REQUIRED.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(', ')}. See .env.example.`,
    );
  }

  const secret = String(config.JWT_ACCESS_SECRET);
  if (config.NODE_ENV === 'production' && secret.length < 32) {
    throw new Error('JWT_ACCESS_SECRET must be at least 32 characters.');
  }

  return config;
}
