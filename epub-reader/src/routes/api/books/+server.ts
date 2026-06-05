import { json, error } from '@sveltejs/kit';
import { desc } from 'drizzle-orm';
import { db, schema } from '$lib/server/db';
import { parseEpub } from '$lib/server/epub';
import type { RequestHandler } from './$types';

/** List the library. Never selects the heavy `fileData` / `coverData` blobs. */
export const GET: RequestHandler = async () => {
	const rows = await db
		.select({
			id: schema.books.id,
			title: schema.books.title,
			author: schema.books.author,
			description: schema.books.description,
			language: schema.books.language,
			publisher: schema.books.publisher,
			fileName: schema.books.fileName,
			fileSize: schema.books.fileSize,
			coverMime: schema.books.coverMime,
			location: schema.books.location,
			progress: schema.books.progress,
			addedAt: schema.books.addedAt,
			lastReadAt: schema.books.lastReadAt
		})
		.from(schema.books)
		.orderBy(desc(schema.books.lastReadAt), desc(schema.books.addedAt));

	return json(rows);
};

/** Import one or more EPUB files via multipart/form-data (field name: `files`). */
export const POST: RequestHandler = async ({ request }) => {
	const form = await request.formData();
	const files = form.getAll('files').filter((f): f is File => f instanceof File);
	if (files.length === 0) throw error(400, 'No files uploaded');

	const imported = [];
	for (const file of files) {
		const name = file.name.toLowerCase();
		if (!name.endsWith('.epub')) {
			throw error(400, `"${file.name}" is not an .epub file`);
		}
		const buffer = Buffer.from(await file.arrayBuffer());

		let meta;
		try {
			meta = parseEpub(buffer);
		} catch (e) {
			throw error(400, `Could not read "${file.name}": ${(e as Error).message}`);
		}

		const [row] = await db
			.insert(schema.books)
			.values({
				title: meta.title,
				author: meta.author,
				description: meta.description,
				language: meta.language,
				publisher: meta.publisher,
				fileName: file.name,
				fileSize: buffer.length,
				fileData: buffer,
				coverData: meta.cover?.data ?? null,
				coverMime: meta.cover?.mime ?? null
			})
			.returning({
				id: schema.books.id,
				title: schema.books.title,
				author: schema.books.author,
				coverMime: schema.books.coverMime,
				progress: schema.books.progress,
				addedAt: schema.books.addedAt
			});
		imported.push(row);
	}

	return json({ imported }, { status: 201 });
};
