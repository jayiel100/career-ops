<script lang="ts">
	import { settings, updateSettings } from '$lib/stores/settings';
	import { FONT_CHOICES, type ReaderTheme, type Flow } from '$lib/types';

	let { open, onclose }: { open: boolean; onclose: () => void } = $props();

	const THEMES: { value: ReaderTheme; label: string; bg: string; fg: string }[] = [
		{ value: 'white', label: 'White', bg: '#ffffff', fg: '#111111' },
		{ value: 'sepia', label: 'Sepia', bg: '#faf3e3', fg: '#5b4636' },
		{ value: 'night', label: 'Night', bg: '#1c1c1e', fg: '#cfcfcf' }
	];

	function setSize(delta: number) {
		const next = Math.max(60, Math.min(220, $settings.fontSize + delta));
		updateSettings({ fontSize: next });
	}
</script>

{#if open}
	<!-- click-away -->
	<button
		class="fixed inset-0 z-30 cursor-default"
		onclick={onclose}
		aria-label="Close settings"
		tabindex="-1"
	></button>

	<div
		class="absolute top-12 right-3 z-40 w-72 origin-top-right animate-fade-in rounded-2xl border border-black/10 bg-white/95 p-4 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/95"
		role="dialog"
		aria-label="Reading settings"
	>
		<!-- Font size -->
		<div class="flex items-center justify-between gap-3">
			<button
				type="button"
				onclick={() => setSize(-10)}
				class="grid h-10 flex-1 place-items-center rounded-lg bg-neutral-100 text-sm font-bold text-neutral-700 transition hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
				aria-label="Decrease font size">A</button
			>
			<span class="w-12 text-center text-xs tabular-nums text-neutral-500 dark:text-neutral-400"
				>{$settings.fontSize}%</span
			>
			<button
				type="button"
				onclick={() => setSize(10)}
				class="grid h-10 flex-1 place-items-center rounded-lg bg-neutral-100 text-xl font-bold text-neutral-700 transition hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
				aria-label="Increase font size">A</button
			>
		</div>

		<!-- Themes -->
		<div class="mt-4 grid grid-cols-3 gap-2">
			{#each THEMES as t (t.value)}
				<button
					type="button"
					onclick={() => updateSettings({ readerTheme: t.value })}
					class="flex h-14 flex-col items-center justify-center rounded-lg border-2 text-xs font-medium transition {$settings.readerTheme ===
					t.value
						? 'border-accent'
						: 'border-transparent ring-1 ring-black/10 dark:ring-white/10'}"
					style="background: {t.bg}; color: {t.fg};"
					aria-label="{t.label} theme">{t.label}</button
				>
			{/each}
		</div>

		<!-- Font family -->
		<label class="mt-4 block">
			<span class="mb-1 block text-xs font-medium text-neutral-500 dark:text-neutral-400">Font</span>
			<select
				value={$settings.fontFamily}
				onchange={(e) => updateSettings({ fontFamily: (e.target as HTMLSelectElement).value })}
				class="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800"
			>
				{#each FONT_CHOICES as f (f.value)}
					<option value={f.value} style="font-family: {f.value}">{f.label}</option>
				{/each}
			</select>
		</label>

		<!-- Line spacing -->
		<label class="mt-3 block">
			<span class="mb-1 flex justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400"
				>Line spacing <span class="tabular-nums">{$settings.lineHeight.toFixed(1)}</span></span
			>
			<input
				type="range"
				min="1"
				max="2.4"
				step="0.1"
				value={$settings.lineHeight}
				oninput={(e) => updateSettings({ lineHeight: +(e.target as HTMLInputElement).value })}
				class="w-full accent-accent"
			/>
		</label>

		<!-- Margins -->
		<label class="mt-3 block">
			<span class="mb-1 flex justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400"
				>Margins <span class="tabular-nums">{$settings.margin}px</span></span
			>
			<input
				type="range"
				min="0"
				max="120"
				step="10"
				value={$settings.margin}
				oninput={(e) => updateSettings({ margin: +(e.target as HTMLInputElement).value })}
				class="w-full accent-accent"
			/>
		</label>

		<!-- Layout: paginated / scrolled -->
		<div class="mt-4 grid grid-cols-2 gap-2">
			{#each [{ value: 'paginated', label: 'Pages' }, { value: 'scrolled', label: 'Scroll' }] as opt (opt.value)}
				<button
					type="button"
					onclick={() => updateSettings({ flow: opt.value as Flow })}
					class="rounded-lg py-2 text-sm font-medium transition {$settings.flow === opt.value
						? 'bg-accent text-white'
						: 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700'}"
					>{opt.label}</button
				>
			{/each}
		</div>
	</div>
{/if}
