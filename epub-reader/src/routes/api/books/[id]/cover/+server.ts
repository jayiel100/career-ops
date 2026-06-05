import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db, schema } from '$lib/server/db';
import type { RequestHandler } from './$types';

/** Serve the extracted cover image, or 404 if the book has none. */
export const GET: RequestHandler = async ({ params }) => {
	const [row] = await db
		.select({ data: schema.books.coverData, mime: schema.books.coverMime })
		.from(schema.books)
		.where(eq(schema.books.id, params.id));
	if (!row || !row.data) throw error(404, 'No cover');

	const body = row.data as Buffer;
	const bytes = new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
	return new Response(bytes as unknown as BodyInit, {
		headers: {
			'Content-Type': row.mime ?? 'image/jpeg',
			'Content-Length': String(body.length),
			'Cache-Control': 'private, max-age=31536000, immutable'
		}
	});
};
