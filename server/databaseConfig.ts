export function getDatabaseUrl(value: string | undefined): string {
  if (!value) {
    throw new Error('DATABASE_URL is required. Copy .env.example to .env and configure your PostgreSQL connection.');
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('DATABASE_URL must be a PostgreSQL URL containing a username and password.');
  }

  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error('DATABASE_URL must use the postgres:// or postgresql:// protocol.');
  }
  if (!url.username || !url.password) {
    throw new Error('DATABASE_URL is missing its username or password. Use the full connection URI from your PostgreSQL provider.');
  }

  try {
    decodeURIComponent(url.username);
    decodeURIComponent(url.password);
  } catch {
    throw new Error('DATABASE_URL contains invalid percent-encoding. URL-encode special characters in the username and password.');
  }

  return value;
}
