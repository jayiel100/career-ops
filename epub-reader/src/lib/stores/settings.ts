import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import type { AppSettings, AppTheme } from '$lib/types';

const DEFAULTS: AppSettings = {
	id: 'default',
	theme: 'light',
	readerTheme: 'white',
	fontFamily: 'Georgia, serif',
	fontSize: 100,
	lineHeight: 1.5,
	margin: 40,
	flow: 'paginated'
};

export const settings = writable<AppSettings>(DEFAULTS);

let initialized = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

/** Reflect the app theme onto <html> and remember it for the no-flash script. */
function applyTheme(theme: AppTheme) {
	if (!browser) return;
	document.documentElement.classList.toggle('dark', theme === 'dark');
	try {
		localStorage.setItem('app-theme', theme);
	} catch {
		/* ignore */
	}
}

/** Seed the store from server data (called once from the root layout). */
export function initSettings(serverSettings: AppSettings) {
	settings.set(serverSettings);
	applyTheme(serverSettings.theme);
	initialized = true;
}

/** Debounced persist to the settings API. */
function persist(current: AppSettings) {
	if (!browser || !initialized) return;
	if (saveTimer) clearTimeout(saveTimer);
	saveTimer = setTimeout(() => {
		const { id, ...patch } = current;
		void fetch('/api/settings', {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(patch)
		});
	}, 350);
}

/** Merge a partial update, apply side effects, and persist. */
export function updateSettings(patch: Partial<AppSettings>) {
	settings.update((s) => {
		const next = { ...s, ...patch };
		if (patch.theme && patch.theme !== s.theme) applyTheme(patch.theme);
		persist(next);
		return next;
	});
}

export function toggleTheme() {
	settings.update((s) => {
		const theme: AppTheme = s.theme === 'dark' ? 'light' : 'dark';
		const next = { ...s, theme };
		applyTheme(theme);
		persist(next);
		return next;
	});
}
