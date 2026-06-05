import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db, schema } from '$lib/server/db';
import type { RequestHandler } from './$types';

/** Stream the raw EPUB archive so epub.js can open it in the browser. */
export const GET: RequestHandler = async ({ params }) => {
	const [row] = await db
		.select({ data: schema.books.fileData, name: schema.books.fileName })
		.from(schema.books)
		.where(eq(schema.books.id, params.id));
	if (!row) throw error(404, 'Book not found');

	const body = row.data as Buffer;
	const bytes = new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
	return new Response(bytes as unknown as BodyInit, {
		headers: {
			'Content-Type': 'application/epub+zip',
			'Content-Length': String(body.length),
			'Content-Disposition': `inline; filename="${encodeURIComponent(row.name)}"`,
			'Cache-Control': 'private, max-age=31536000, immutable'
		}
	});
};
