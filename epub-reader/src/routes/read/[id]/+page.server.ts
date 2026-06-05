import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, fetch }) => {
	const res = await fetch(`/api/books/${params.id}`);
	if (!res.ok) throw error(res.status, 'Book not found');
	const book = await res.json();
	return { book };
};
