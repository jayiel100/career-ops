<script lang="ts">
	import { goto } from '$app/navigation';
	import BookCover from './BookCover.svelte';
	import type { BookSummary } from '$lib/types';

	let { book, ondelete }: { book: BookSummary; ondelete: (id: string) => void } = $props();

	const pct = $derived(Math.round(book.progress * 100));

	function open() {
		goto(`/read/${book.id}`);
	}

	async function remove(e: MouseEvent) {
		e.stopPropagation();
		if (!confirm(`Remove "${book.title}" from your library?`)) return;
		const res = await fetch(`/api/books/${book.id}`, { method: 'DELETE' });
		if (res.ok) ondelete(book.id);
	}
</script>

<div class="group animate-fade-in flex flex-col">
	<button
		type="button"
		onclick={open}
		class="relative block cursor-pointer text-left transition-transform duration-150 hover:-translate-y-1 focus:outline-none"
		aria-label="Read {book.title}"
	>
		<BookCover {book} />

		<!-- Delete affordance, revealed on hover -->
		<span
			role="button"
			tabindex="-1"
			onclick={remove}
			onkeydown={(e) => e.key === 'Enter' && remove(e as unknown as MouseEvent)}
			class="absolute top-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100 hover:bg-black/75"
			aria-label="Remove book"
			title="Remove from library"
		>
			<svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2">
				<path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
			</svg>
		</span>

		<!-- Progress bar, Apple Books style -->
		{#if pct > 0}
			<span
				class="absolute right-0 bottom-0 left-0 h-1 rounded-b-md bg-black/15 dark:bg-white/15"
			>
				<span class="block h-full rounded-bl-md bg-accent" style="width: {pct}%"></span>
			</span>
		{/if}
	</button>

	<div class="mt-2 px-0.5">
		<p class="truncate text-[13px] leading-tight font-semibold text-neutral-900 dark:text-neutral-100">
			{book.title}
		</p>
		<p class="truncate text-[12px] text-neutral-500 dark:text-neutral-400">{book.author}</p>
		{#if pct > 0}
			<p class="mt-0.5 text-[11px] text-neutral-400 dark:text-neutral-500">{pct}% · read</p>
		{/if}
	</div>
</div>
