import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { env } from '$env/dynamic/private';
import * as schema from './schema';

const connectionString =
	env.DATABASE_URL ?? 'postgres://epub:epub@localhost:5432/epub_reader';

// `postgres` keeps a small pool. `max: 4` is plenty for a single-user app and
// keeps memory low even when streaming large EPUB blobs.
const client = postgres(connectionString, { max: 4 });

export const db = drizzle(client, { schema });
export { schema };
