<script lang="ts">
	import { ArrowLeft, Home, RotateCw, SearchX, TriangleAlert } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const status = $derived(page.status ?? 500);
	const isNotFound = $derived(status === 404);
	const isForbidden = $derived(status === 403);

	const heading = $derived(
		isNotFound ? 'Page not found' : isForbidden ? 'Access denied' : 'Something went wrong'
	);

	const message = $derived(
		isNotFound
			? 'The page you are looking for does not exist or has been moved.'
			: page.error?.message || 'An unexpected error occurred while loading this page.'
	);

	function handleBack() {
		if (window.history.length > 1) {
			window.history.back();
		} else {
			goto('/monitor');
		}
	}
</script>

<svelte:head>
	<title>{status} — {heading} | GreenSense</title>
</svelte:head>

<div class="flex h-full w-full items-center justify-center p-6">
	<div
		role="alert"
		class="flex w-full max-w-md flex-col items-center gap-6 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10"
	>
		<div
			class="flex h-14 w-14 items-center justify-center rounded-2xl border {isNotFound
				? 'border-emerald-200/70 bg-emerald-50 text-emerald-600'
				: 'border-amber-200/70 bg-amber-50 text-amber-600'}"
		>
			{#if isNotFound}
				<SearchX class="h-7 w-7" aria-hidden="true" />
			{:else}
				<TriangleAlert class="h-7 w-7" aria-hidden="true" />
			{/if}
		</div>

		<div class="flex flex-col gap-2">
			<span class="font-mono text-5xl font-bold tracking-tight text-slate-900">
				{status}
			</span>
			<h1 class="text-xl font-bold text-slate-900">
				{heading}
			</h1>
			<p class="max-w-sm text-sm leading-relaxed text-slate-500">
				{message}
			</p>
		</div>

		<div class="flex w-full flex-wrap items-center justify-center gap-3 pt-1">
			<a
				href="/monitor"
				class="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
			>
				<Home class="h-4 w-4" aria-hidden="true" />
				Back to Monitor
			</a>

			{#if isNotFound}
				<button
					type="button"
					onclick={handleBack}
					class="inline-flex min-w-40 cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
				>
					<ArrowLeft class="h-4 w-4" aria-hidden="true" />
					Go Back
				</button>
			{:else}
				<button
					type="button"
					onclick={() => location.reload()}
					class="inline-flex min-w-40 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
				>
					<RotateCw class="h-4 w-4" aria-hidden="true" />
					Try Again
				</button>
			{/if}
		</div>
	</div>
</div>