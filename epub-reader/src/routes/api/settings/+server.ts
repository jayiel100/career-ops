import { json } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db, schema } from '$lib/server/db';
import type { Settings } from '$lib/server/db/schema';
import type { RequestHandler } from './$types';

const DEFAULT_ID = 'default';

async function loadSettings(): Promise<Settings> {
	const [row] = await db
		.select()
		.from(schema.settings)
		.where(eq(schema.settings.id, DEFAULT_ID));
	if (row) return row;
	const [created] = await db
		.insert(schema.settings)
		.values({ id: DEFAULT_ID })
		.onConflictDoNothing()
		.returning();
	return created ?? (await loadSettings());
}

export const GET: RequestHandler = async () => {
	return json(await loadSettings());
};

const ALLOWED = [
	'theme',
	'readerTheme',
	'fontFamily',
	'fontSize',
	'lineHeight',
	'margin',
	'flow'
] as const;

export const PATCH: RequestHandler = async ({ request }) => {
	await loadSettings(); // ensure the row exists
	const body = await request.json();
	const updates: Record<string, unknown> = {};
	for (const key of ALLOWED) {
		if (body[key] !== undefined) updates[key] = body[key];
	}
	if (Object.keys(updates).length === 0) return json(await loadSettings());

	const [row] = await db
		.update(schema.settings)
		.set(updates)
		.where(eq(schema.settings.id, DEFAULT_ID))
		.returning();
	return json(row);
};
