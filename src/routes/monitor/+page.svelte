<script lang="ts">
	import Gassensor from '#lib/components/Gassensor.svelte';
	import Dht from '#lib/components/DHT.svelte';
	import SoilSensor from '#lib/components/SoilSensor.svelte';
	import Alert from '#lib/components/Alert.svelte';
	import { globalManager, type ChartInterval } from '#lib';

	const intervals: { value: ChartInterval; label: string }[] = [
		{ value: 'auto', label: 'Auto' },
		{ value: 1, label: '1s' },
		{ value: 60, label: '1m' },
		{ value: 300, label: '5m' },
		{ value: 600, label: '10m' }
	];

	const chartInterval = $derived(globalManager.chartInterval);
</script>

<div
	id="view-environment"
	class="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 sm:px-6 lg:px-8"
>
	<div
		class="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
	>
		<div class="flex flex-col">
			<span class="text-xs font-semibold tracking-wider text-slate-500 uppercase">
				Chart Interval
			</span>
			<span class="text-[11px] text-slate-400">
				Choose the rollup window for all trend charts
			</span>
		</div>
		<div class="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
			{#each intervals as interval}
				<button
					type="button"
					aria-pressed={chartInterval === interval.value}
					onclick={() => globalManager.setChartInterval(interval.value)}
					class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors {chartInterval ===
					interval.value
						? 'bg-slate-900 text-white shadow-xs'
						: 'text-slate-600 hover:bg-white hover:text-slate-900'}"
				>
					{interval.label}
				</button>
			{/each}
		</div>
	</div>
	<Gassensor />
	<Dht />
	<SoilSensor />
	<Alert />
</div>
