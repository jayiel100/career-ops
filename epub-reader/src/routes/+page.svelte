<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import BookCard from '$lib/components/BookCard.svelte';
	import { settings, toggleTheme } from '$lib/stores/settings';
	import type { BookSummary } from '$lib/types';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let books = $state<BookSummary[]>(data.books);
	$effect(() => {
		books = data.books;
	});

	let fileInput: HTMLInputElement;
	let uploading = $state(false);
	let dragging = $state(false);
	let errorMsg = $state<string | null>(null);

	async function uploadFiles(fileList: FileList | File[]) {
		const files = Array.from(fileList).filter((f) => f.name.toLowerCase().endsWith('.epub'));
		if (files.length === 0) {
			errorMsg = 'Please choose .epub files.';
			return;
		}
		errorMsg = null;
		uploading = true;
		try {
			const form = new FormData();
			for (const f of files) form.append('files', f);
			const res = await fetch('/api/books', { method: 'POST', body: form });
			if (!res.ok) {
				const body = await res.json().catch(() => ({}));
				errorMsg = body.message ?? `Import failed (${res.status})`;
			} else {
				await invalidateAll();
			}
		} catch (e) {
			errorMsg = (e as Error).message;
		} finally {
			uploading = false;
		}
	}

	function onPick(e: Event) {
		const input = e.target as HTMLInputElement;
		if (input.files) uploadFiles(input.files);
		input.value = '';
	}

	function onDrop(e: DragEvent) {
		e.preventDefault();
		dragging = false;
		if (e.dataTransfer?.files) uploadFiles(e.dataTransfer.files);
	}

	function handleDelete(id: string) {
		books = books.filter((b) => b.id !== id);
	}
</script>

<svelte:window
	ondragover={(e) => {
		e.preventDefault();
		dragging = true;
	}}
	ondragleave={(e) => {
		if (e.relatedTarget === null) dragging = false;
	}}
	ondrop={onDrop}
/>

<div class="min-h-screen">
	<!-- Header -->
	<header
		class="sticky top-0 z-20 border-b border-neutral-200/70 bg-neutral-50/80 backdrop-blur-xl dark:border-neutral-800/70 dark:bg-neutral-950/80"
	>
		<div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
			<h1 class="text-[22px] font-bold tracking-tight">Books</h1>
			<div class="flex items-center gap-1.5">
				<button
					type="button"
					onclick={toggleTheme}
					class="grid h-9 w-9 place-items-center rounded-full text-neutral-600 transition hover:bg-neutral-200/70 dark:text-neutral-300 dark:hover:bg-neutral-800/70"
					aria-label="Toggle dark mode"
					title="Toggle dark mode"
				>
					{#if $settings.theme === 'dark'}
						<svg viewBox="0 0 24 24" class="h-5 w-5" fill="currentColor"
							><path
								d="M12 4V2m0 20v-2m8-8h2M2 12h2m13.66 5.66 1.41 1.41M4.93 4.93l1.41 1.41m0 11.32-1.41 1.41M19.07 4.93l-1.41 1.41M12 7a5 5 0 100 10 5 5 0 000-10z"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
							/></svg
						>
					{:else}
						<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2"
							><path
								d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
								stroke-linecap="round"
								stroke-linejoin="round"
							/></svg
						>
					{/if}
				</button>
				<button
					type="button"
					onclick={() => fileInput.click()}
					disabled={uploading}
					class="flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
				>
					{#if uploading}
						<svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none"
							><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" opacity="0.25"
							/><path d="M22 12a10 10 0 00-10-10" stroke="currentColor" stroke-width="3" /></svg
						>
						Importing…
					{:else}
						<svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2"
							><path d="M12 5v14M5 12h14" stroke-linecap="round" /></svg
						>
						Import
					{/if}
				</button>
			</div>
		</div>
	</header>

	<input
		bind:this={fileInput}
		type="file"
		accept=".epub,application/epub+zip"
		multiple
		class="hidden"
		onchange={onPick}
	/>

	<main class="mx-auto max-w-6xl px-5 py-6">
		{#if errorMsg}
			<div
				class="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
			>
				{errorMsg}
			</div>
		{/if}

		{#if books.length === 0}
			<button
				type="button"
				onclick={() => fileInput.click()}
				class="flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-neutral-300 py-24 text-center text-neutral-500 transition hover:border-accent hover:text-accent dark:border-neutral-700"
			>
				<svg viewBox="0 0 24 24" class="h-12 w-12" fill="none" stroke="currentColor" stroke-width="1.5"
					><path
						d="M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 006.5 22H20V2H6.5A2.5 2.5 0 004 4.5v15z"
						stroke-linecap="round"
						stroke-linejoin="round"
					/></svg
				>
				<div>
					<p class="text-base font-semibold">Your library is empty</p>
					<p class="text-sm">Drop an EPUB here or click to import</p>
				</div>
			</button>
		{:else}
			<div
				class="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
			>
				{#each books as book (book.id)}
					<BookCard {book} ondelete={handleDelete} />
				{/each}
			</div>
		{/if}
	</main>
</div>

<!-- Drag-and-drop overlay -->
{#if dragging}
	<div
		class="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-accent/10 backdrop-blur-sm"
	>
		<div
			class="rounded-2xl border-2 border-dashed border-accent bg-neutral-50/90 px-10 py-8 text-center text-accent dark:bg-neutral-900/90"
		>
			<p class="text-lg font-semibold">Drop to import</p>
			<p class="text-sm opacity-80">.epub files</p>
		</div>
	</div>
{/if}
