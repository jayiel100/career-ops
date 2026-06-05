import { unzipSync, strFromU8 } from 'fflate';
import { XMLParser } from 'fast-xml-parser';

export interface EpubMeta {
	title: string;
	author: string;
	description: string | null;
	language: string | null;
	publisher: string | null;
	cover: { data: Buffer; mime: string } | null;
}

const xml = new XMLParser({
	ignoreAttributes: false,
	attributeNamePrefix: '@_',
	removeNSPrefix: true
});

const MIME_BY_EXT: Record<string, string> = {
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	gif: 'image/gif',
	svg: 'image/svg+xml',
	webp: 'image/webp'
};

function dirname(path: string): string {
	const i = path.lastIndexOf('/');
	return i === -1 ? '' : path.slice(0, i + 1);
}

/** Resolve a path that is relative to `base`, collapsing `..` segments. */
function resolvePath(base: string, rel: string): string {
	const stack = base.split('/').filter(Boolean);
	for (const part of rel.split('/')) {
		if (part === '..') stack.pop();
		else if (part !== '.' && part !== '') stack.push(part);
	}
	return stack.join('/');
}

/** Pull a human-readable string out of a value that may be a string or {#text}. */
function textOf(node: unknown): string | null {
	if (node == null) return null;
	if (typeof node === 'string') return node.trim() || null;
	if (Array.isArray(node)) return textOf(node[0]);
	if (typeof node === 'object') {
		const t = (node as Record<string, unknown>)['#text'];
		return typeof t === 'string' ? t.trim() || null : null;
	}
	return String(node);
}

/**
 * Parse an EPUB archive and extract display metadata plus a cover image.
 * Pure server-side: only needs the bytes, no DOM.
 */
export function parseEpub(buffer: Buffer): EpubMeta {
	const files = unzipSync(new Uint8Array(buffer));

	// 1. META-INF/container.xml -> path to the OPF package document.
	const containerRaw = files['META-INF/container.xml'];
	if (!containerRaw) throw new Error('Not a valid EPUB: missing META-INF/container.xml');
	const container = xml.parse(strFromU8(containerRaw));
	const rootfile = container?.container?.rootfiles?.rootfile;
	const opfPath: string | undefined = Array.isArray(rootfile)
		? rootfile[0]?.['@_full-path']
		: rootfile?.['@_full-path'];
	if (!opfPath || !files[opfPath]) throw new Error('Not a valid EPUB: package document not found');

	const opfDir = dirname(opfPath);
	const opf = xml.parse(strFromU8(files[opfPath]));
	const pkg = opf.package ?? {};
	const metadata = pkg.metadata ?? {};
	const manifest = pkg.manifest ?? {};

	// 2. Core metadata (Dublin Core fields, possibly arrays).
	const title = textOf(metadata.title) ?? 'Untitled';
	const author = textOf(metadata.creator) ?? 'Unknown';
	const description = textOf(metadata.description);
	const language = textOf(metadata.language);
	const publisher = textOf(metadata.publisher);

	// 3. Cover lookup. Two conventions:
	//    a) <meta name="cover" content="<item-id>"> in metadata.
	//    b) a manifest item with properties="cover-image" (EPUB 3).
	const items = Array.isArray(manifest.item) ? manifest.item : manifest.item ? [manifest.item] : [];

	let coverHref: string | undefined;

	const metaTags = Array.isArray(metadata.meta)
		? metadata.meta
		: metadata.meta
			? [metadata.meta]
			: [];
	const coverMeta = metaTags.find((m: Record<string, string>) => m?.['@_name'] === 'cover');
	const coverId = coverMeta?.['@_content'];
	if (coverId) {
		coverHref = items.find((it: Record<string, string>) => it?.['@_id'] === coverId)?.['@_href'];
	}
	if (!coverHref) {
		const byProp = items.find((it: Record<string, string>) =>
			(it?.['@_properties'] ?? '').split(/\s+/).includes('cover-image')
		);
		coverHref = byProp?.['@_href'];
	}
	// Last resort: an image whose id/href hints at "cover".
	if (!coverHref) {
		const guess = items.find((it: Record<string, string>) => {
			const type = it?.['@_media-type'] ?? '';
			const id = (it?.['@_id'] ?? '').toLowerCase();
			const href = (it?.['@_href'] ?? '').toLowerCase();
			return type.startsWith('image/') && (id.includes('cover') || href.includes('cover'));
		});
		coverHref = guess?.['@_href'];
	}

	let cover: EpubMeta['cover'] = null;
	if (coverHref) {
		const coverPath = resolvePath(opfDir, decodeURIComponent(coverHref));
		const coverBytes = files[coverPath];
		if (coverBytes) {
			const ext = coverPath.split('.').pop()?.toLowerCase() ?? '';
			const item = items.find(
				(it: Record<string, string>) => resolvePath(opfDir, it?.['@_href'] ?? '') === coverPath
			);
			const mime = item?.['@_media-type'] ?? MIME_BY_EXT[ext] ?? 'image/jpeg';
			cover = { data: Buffer.from(coverBytes), mime };
		}
	}

	return { title, author, description, language, publisher, cover };
}
