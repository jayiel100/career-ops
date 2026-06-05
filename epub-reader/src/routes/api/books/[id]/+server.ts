import { json, error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db, schema } from '$lib/server/db';
import type { RequestHandler } from './$types';

/** Single book metadata (no blobs). */
export const GET: RequestHandler = async ({ params }) => {
	const [row] = await db
		.select({
			id: schema.books.id,
			title: schema.books.title,
			author: schema.books.author,
			description: schema.books.description,
			coverMime: schema.books.coverMime,
			location: schema.books.location,
			progress: schema.books.progress
		})
		.from(schema.books)
		.where(eq(schema.books.id, params.id));
	if (!row) throw error(404, 'Book not found');
	return json(row);
};

/** Persist reading progress (CFI location + percentage). */
export const PATCH: RequestHandler = async ({ params, request }) => {
	const body = await request.json();
	const updates: Record<string, unknown> = { lastReadAt: new Date() };
	if (typeof body.location === 'string') updates.location = body.location;
	if (typeof body.progress === 'number') {
		updates.progress = Math.max(0, Math.min(1, body.progress));
	}

	const [row] = await db
		.update(schema.books)
		.set(updates)
		.where(eq(schema.books.id, params.id))
		.returning({ id: schema.books.id, progress: schema.books.progress });
	if (!row) throw error(404, 'Book not found');
	return json(row);
};

export const DELETE: RequestHandler = async ({ params }) => {
	const deleted = await db
		.delete(schema.books)
		.where(eq(schema.books.id, params.id))
		.returning({ id: schema.books.id });
	if (deleted.length === 0) throw error(404, 'Book not found');
	return new Response(null, { status: 204 });
};
