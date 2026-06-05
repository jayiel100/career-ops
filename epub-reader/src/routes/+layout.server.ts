import type { LayoutServerLoad } from './$types';
import type { AppSettings } from '$lib/types';

export const load: LayoutServerLoad = async ({ fetch }) => {
	const res = await fetch('/api/settings');
	const settings: AppSettings = await res.json();
	return { settings };
};
