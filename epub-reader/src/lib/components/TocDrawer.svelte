<script lang="ts">
	interface TocItem {
		label: string;
		href: string;
		subitems?: TocItem[];
	}

	let {
		open,
		toc,
		onclose,
		onnavigate
	}: {
		open: boolean;
		toc: TocItem[];
		onclose: () => void;
		onnavigate: (href: string) => void;
	} = $props();

	function go(href: string) {
		onnavigate(href);
		onclose();
	}
</script>

{#if open}
	<button
		class="fixed inset-0 z-30 cursor-default bg-black/30"
		onclick={onclose}
		aria-label="Close contents"
		tabindex="-1"
	></button>

	<aside
		class="fixed inset-y-0 left-0 z-40 flex w-80 max-w-[85vw] animate-fade-in flex-col border-r border-black/10 bg-white shadow-2xl dark:border-white/10 dark:bg-neutral-900"
	>
		<div class="flex items-center justify-between border-b border-black/10 px-4 py-3 dark:border-white/10">
			<h2 class="text-sm font-bold tracking-wide uppercase text-neutral-500 dark:text-neutral-400">
				Contents
			</h2>
			<button
				type="button"
				onclick={onclose}
				class="grid h-8 w-8 place-items-center rounded-full text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
				aria-label="Close"
			>
				<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2"
					><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" /></svg
				>
			</button>
		</div>

		<nav class="flex-1 overflow-y-auto py-2">
			{#if toc.length === 0}
				<p class="px-4 py-6 text-sm text-neutral-400">No table of contents.</p>
			{:else}
				{#each toc as item (item.href)}
					<button
						type="button"
						onclick={() => go(item.href)}
						class="block w-full truncate px-4 py-2 text-left text-sm text-neutral-800 transition hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
						>{item.label.trim()}</button
					>
					{#if item.subitems?.length}
						{#each item.subitems as sub (sub.href)}
							<button
								type="button"
								onclick={() => go(sub.href)}
								class="block w-full truncate py-1.5 pr-4 pl-8 text-left text-[13px] text-neutral-500 transition hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
								>{sub.label.trim()}</button
							>
						{/each}
					{/if}
				{/each}
			{/if}
		</nav>
	</aside>
{/if}
