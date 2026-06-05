<script lang="ts">
	import type { BookSummary } from '$lib/types';

	let { book }: { book: BookSummary } = $props();

	let failed = $state(false);
	const hasCover = $derived(!!book.coverMime && !failed);

	// Deterministic gradient for the placeholder so a given book always looks
	// the same, similar to Apple Books' generated covers.
	function hashHue(s: string): number {
		let h = 0;
		for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
		return h;
	}
	const hue = $derived(hashHue(book.title + book.author));
</script>

<div
	class="relative aspect-[2/3] w-full overflow-hidden rounded-md bg-neutral-200 shadow-[0_4px_14px_rgba(0,0,0,0.18)] ring-1 ring-black/5 dark:bg-neutral-800 dark:ring-white/10"
>
	{#if hasCover}
		<img
			src="/api/books/{book.id}/cover"
			alt="Cover of {book.title}"
			class="h-full w-full object-cover"
			loading="lazy"
			onerror={() => (failed = true)}
		/>
	{:else}
		<div
			class="flex h-full w-full flex-col justify-between p-3 text-white"
			style="background: linear-gradient(150deg, hsl({hue} 55% 45%), hsl({(hue + 40) %
				360} 60% 32%));"
		>
			<span class="line-clamp-4 text-sm leading-snug font-semibold">{book.title}</span>
			<span class="line-clamp-2 text-[11px] opacity-80">{book.author}</span>
		</div>
	{/if}
</div>
