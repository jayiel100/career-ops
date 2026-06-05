<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { settings } from '$lib/stores/settings';
	import { FONT_CHOICES } from '$lib/types';
	import ReaderSettings from '$lib/components/ReaderSettings.svelte';
	import TocDrawer from '$lib/components/TocDrawer.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let viewerEl: HTMLDivElement;
	// epub.js has loose types; keep these as `any` to avoid fighting the lib.
	let book: any = null;
	let rendition: any = null;

	let toc = $state<{ label: string; href: string; subitems?: any[] }[]>([]);
	let chapterLabel = $state('');
	let percent = $state(Math.round((data.book.progress ?? 0) * 100));
	let loading = $state(true);
	let loadError = $state<string | null>(null);

	let showChrome = $state(true);
	let showSettings = $state(false);
	let showToc = $state(false);

	let currentFlow = '';
	let currentCfi: string | undefined = data.book.location ?? undefined;
	let saveTimer: ReturnType<typeof setTimeout> | null = null;

	const READER_BG: Record<string, string> = {
		white: '#ffffff',
		sepia: '#faf3e3',
		night: '#1c1c1e'
	};

	const READER_THEMES = {
		white: { body: { background: '#ffffff', color: '#111111' } },
		sepia: { body: { background: '#faf3e3', color: '#5b4636' } },
		night: { body: { background: '#1c1c1e', color: '#cfcfcf' } }
	};

	function saveProgress() {
		if (saveTimer) clearTimeout(saveTimer);
		saveTimer = setTimeout(() => {
			void fetch(`/api/books/${data.book.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ location: currentCfi, progress: percent / 100 })
			});
		}, 600);
	}

	/** Apply the current reader settings (font, theme, spacing) to the rendition. */
	function applySettings() {
		if (!rendition) return;
		const s = $settings;
		Object.entries(READER_THEMES).forEach(([name, rules]) =>
			rendition.themes.register(name, rules)
		);
		rendition.themes.select(s.readerTheme);
		rendition.themes.fontSize(`${s.fontSize}%`);
		rendition.themes.font(s.fontFamily);
		rendition.themes.override('line-height', String(s.lineHeight), true);
	}

	/** Build (or rebuild) the rendition. Needed when the flow mode changes. */
	async function buildRendition() {
		if (rendition) {
			try {
				rendition.destroy();
			} catch {
				/* ignore */
			}
		}
		const s = $settings;
		currentFlow = s.flow;
		rendition = book.renderTo(viewerEl, {
			width: '100%',
			height: '100%',
			flow: s.flow,
			spread: s.flow === 'paginated' ? 'auto' : 'none',
			allowScriptedContent: false
		});

		rendition.on('relocate', (loc: any) => {
			currentCfi = loc?.start?.cfi;
			if (book.locations?.length() && currentCfi) {
				percent = Math.round(book.locations.percentageFromCfi(currentCfi) * 100);
			}
			// Chapter title from the TOC.
			const href = loc?.start?.href;
			const match = findTocLabel(toc, href);
			if (match) chapterLabel = match;
			saveProgress();
		});

		// Forward arrow keys pressed while focus is inside the book iframe.
		rendition.on('keyup', onKey);

		applySettings();
		await rendition.display(currentCfi);
	}

	function findTocLabel(items: any[], href?: string): string | null {
		if (!href) return null;
		const base = href.split('#')[0];
		for (const it of items) {
			if ((it.href ?? '').split('#')[0].endsWith(base) || base.endsWith((it.href ?? '').split('#')[0]))
				return it.label?.trim() ?? null;
			if (it.subitems?.length) {
				const sub = findTocLabel(it.subitems, href);
				if (sub) return sub;
			}
		}
		return null;
	}

	function next() {
		rendition?.next();
	}
	function prev() {
		rendition?.prev();
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') next();
		else if (e.key === 'ArrowLeft') prev();
	}

	function goToc(href: string) {
		rendition?.display(href);
	}

	function scrub(e: Event) {
		const p = +(e.target as HTMLInputElement).value;
		percent = p;
		if (book?.locations?.length()) {
			const cfi = book.locations.cfiFromPercentage(p / 100);
			rendition?.display(cfi);
		}
	}

	onMount(async () => {
		try {
			const ePub = (await import('epubjs')).default;
			const res = await fetch(`/api/books/${data.book.id}/file`);
			if (!res.ok) throw new Error(`Could not load book (${res.status})`);
			const buffer = await res.arrayBuffer();
			book = ePub(buffer);

			await book.ready;
			const nav = await book.loaded.navigation;
			toc = nav?.toc ?? [];

			await buildRendition();
			loading = false;

			// Generate locations in the background for accurate progress + scrubbing.
			book.locations.generate(1650).then(() => {
				if (currentCfi) percent = Math.round(book.locations.percentageFromCfi(currentCfi) * 100);
			});
		} catch (e) {
			loadError = (e as Error).message;
			loading = false;
		}
	});

	onDestroy(() => {
		if (saveTimer) clearTimeout(saveTimer);
		try {
			rendition?.destroy();
			book?.destroy();
		} catch {
			/* ignore */
		}
	});

	// Re-apply settings live. Rebuild only when the flow mode changes.
	$effect(() => {
		const s = $settings;
		if (!rendition) return;
		if (s.flow !== currentFlow) {
			void buildRendition();
		} else {
			applySettings();
			rendition.resize();
		}
	});

	function fontLabel(value: string) {
		return FONT_CHOICES.find((f) => f.value === value)?.label ?? 'Font';
	}
</script>

<svelte:window onkeydown={onKey} />

<div
	class="fixed inset-0 flex flex-col overflow-hidden"
	style="background: {READER_BG[$settings.readerTheme]}"
>
	<!-- Top chrome -->
	<header
		class="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 border-b border-black/5 bg-white/80 px-3 py-2 backdrop-blur-xl transition-all duration-300 dark:border-white/10 dark:bg-neutral-900/80 {showChrome
			? 'translate-y-0 opacity-100'
			: '-translate-y-full opacity-0'}"
	>
		<div class="flex min-w-0 items-center gap-1">
			<button
				type="button"
				onclick={() => goto('/')}
				class="flex items-center gap-1 rounded-full px-2.5 py-1.5 text-sm font-medium text-accent transition hover:bg-black/5 dark:hover:bg-white/10"
				aria-label="Back to library"
			>
				<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2.2"
					><path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" /></svg
				>
				Library
			</button>
		</div>
		<div class="min-w-0 flex-1 text-center">
			<p class="truncate text-sm font-semibold text-neutral-800 dark:text-neutral-100">
				{data.book.title}
			</p>
			{#if chapterLabel}
				<p class="truncate text-[11px] text-neutral-400">{chapterLabel}</p>
			{/if}
		</div>
		<div class="flex items-center gap-1">
			<button
				type="button"
				onclick={() => {
					showToc = true;
				}}
				class="grid h-9 w-9 place-items-center rounded-full text-neutral-600 transition hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10"
				aria-label="Table of contents"
			>
				<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2"
					><path d="M4 6h16M4 12h16M4 18h16" stroke-linecap="round" /></svg
				>
			</button>
			<div class="relative">
				<button
					type="button"
					onclick={() => (showSettings = !showSettings)}
					class="grid h-9 w-9 place-items-center rounded-full text-neutral-600 transition hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10"
					aria-label="Reading settings"
				>
					<span class="text-[17px] font-bold leading-none">A<span class="text-[11px]">a</span></span>
				</button>
				<ReaderSettings open={showSettings} onclose={() => (showSettings = false)} />
			</div>
		</div>
	</header>

	<!-- Reading stage -->
	<div class="relative flex-1">
		{#if loading}
			<div class="absolute inset-0 grid place-items-center">
				<svg class="h-8 w-8 animate-spin text-accent" viewBox="0 0 24 24" fill="none"
					><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" opacity="0.25" /><path
						d="M22 12a10 10 0 00-10-10"
						stroke="currentColor"
						stroke-width="3"
					/></svg
				>
			</div>
		{/if}
		{#if loadError}
			<div class="absolute inset-0 grid place-items-center p-6 text-center">
				<div>
					<p class="font-semibold text-red-600">Couldn’t open this book</p>
					<p class="mt-1 text-sm text-neutral-500">{loadError}</p>
				</div>
			</div>
		{/if}

		<div
			class="mx-auto h-full"
			style="max-width: 50rem; padding-left: {$settings.margin}px; padding-right: {$settings.margin}px;"
		>
			<div bind:this={viewerEl} class="h-full w-full"></div>
		</div>

		<!-- Tap zones: sides page, center toggles chrome -->
		<button
			type="button"
			class="absolute inset-y-0 left-0 z-10 w-[12%] cursor-w-resize focus:outline-none"
			onclick={prev}
			aria-label="Previous page"
		></button>
		<button
			type="button"
			class="absolute inset-y-0 right-0 z-10 w-[12%] cursor-e-resize focus:outline-none"
			onclick={next}
			aria-label="Next page"
		></button>
		<button
			type="button"
			class="absolute inset-y-0 left-[12%] right-[12%] -z-0 focus:outline-none"
			onclick={() => (showChrome = !showChrome)}
			aria-label="Toggle controls"
			tabindex="-1"
		></button>
	</div>

	<!-- Bottom chrome -->
	<footer
		class="absolute inset-x-0 bottom-0 z-20 flex items-center gap-3 border-t border-black/5 bg-white/80 px-4 py-2.5 backdrop-blur-xl transition-all duration-300 dark:border-white/10 dark:bg-neutral-900/80 {showChrome
			? 'translate-y-0 opacity-100'
			: 'translate-y-full opacity-0'}"
	>
		<button
			type="button"
			onclick={prev}
			class="grid h-8 w-8 place-items-center rounded-full text-neutral-500 hover:bg-black/5 dark:hover:bg-white/10"
			aria-label="Previous"
		>
			<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2"
				><path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" /></svg
			>
		</button>
		<input
			type="range"
			min="0"
			max="100"
			value={percent}
			onchange={scrub}
			class="h-1.5 flex-1 cursor-pointer accent-accent"
			aria-label="Reading position"
		/>
		<span class="w-10 text-right text-xs tabular-nums text-neutral-500 dark:text-neutral-400"
			>{percent}%</span
		>
		<button
			type="button"
			onclick={next}
			class="grid h-8 w-8 place-items-center rounded-full text-neutral-500 hover:bg-black/5 dark:hover:bg-white/10"
			aria-label="Next"
		>
			<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2"
				><path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round" /></svg
			>
		</button>
	</footer>

	<TocDrawer open={showToc} {toc} onclose={() => (showToc = false)} onnavigate={goToc} />
</div>
