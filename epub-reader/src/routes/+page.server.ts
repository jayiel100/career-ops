import type { PageServerLoad } from './$types';
import type { BookSummary } from '$lib/types';

export const load: PageServerLoad = async ({ fetch }) => {
	const res = await fetch('/api/books');
	const books: BookSummary[] = await res.json();
	return { books };
};
