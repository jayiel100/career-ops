import {
	pgTable,
	uuid,
	text,
	integer,
	real,
	timestamp,
	customType,
	jsonb
} from 'drizzle-orm/pg-core';

/**
 * `bytea` column type. Drizzle has no first-class bytea, so we declare one.
 * We read/write Node Buffers directly.
 */
const bytea = customType<{ data: Buffer; default: false }>({
	dataType() {
		return 'bytea';
	}
});

/**
 * One row per imported book. The raw EPUB and its extracted cover live in
 * Postgres so the library is fully self-contained — no external file store.
 */
export const books = pgTable('books', {
	id: uuid('id').primaryKey().defaultRandom(),
	title: text('title').notNull(),
	author: text('author').notNull().default('Unknown'),
	description: text('description'),
	language: text('language'),
	publisher: text('publisher'),

	/** Original filename, for display / re-download. */
	fileName: text('file_name').notNull(),
	fileSize: integer('file_size').notNull(),
	/** The raw EPUB archive. */
	fileData: bytea('file_data').notNull(),

	/** Extracted cover image (may be null if the EPUB has none). */
	coverData: bytea('cover_data'),
	coverMime: text('cover_mime'),

	/** Reading progress. `location` is an epub.js CFI string. */
	location: text('location'),
	progress: real('progress').notNull().default(0),

	addedAt: timestamp('added_at', { withTimezone: true }).notNull().defaultNow(),
	lastReadAt: timestamp('last_read_at', { withTimezone: true })
});

export type Book = typeof books.$inferSelect;
export type NewBook = typeof books.$inferInsert;

/**
 * Reader/app preferences. Single-user app, so a single row keyed by `id = 'default'`.
 */
export const settings = pgTable('settings', {
	id: text('id').primaryKey().default('default'),
	theme: text('theme').notNull().default('light'), // light | dark
	readerTheme: text('reader_theme').notNull().default('white'), // white | sepia | night
	fontFamily: text('font_family').notNull().default('Georgia, serif'),
	fontSize: integer('font_size').notNull().default(100), // percentage
	lineHeight: real('line_height').notNull().default(1.5),
	margin: integer('margin').notNull().default(40), // px
	flow: text('flow').notNull().default('paginated'), // paginated | scrolled
	extra: jsonb('extra')
});

export type Settings = typeof settings.$inferSelect;
