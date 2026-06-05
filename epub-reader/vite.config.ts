import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	// epubjs ships an ESM build that references some legacy globals; pre-bundle it.
	optimizeDeps: {
		include: ['epubjs']
	}
});
