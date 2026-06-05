<script lang="ts">
	import '../app.css';
	import { initSettings } from '$lib/stores/settings';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props();

	// Seed the settings store from the server once, before children render.
	initSettings(data.settings);
</script>

{@render children()}
