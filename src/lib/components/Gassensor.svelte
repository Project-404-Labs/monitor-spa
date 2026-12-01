<script lang="ts">
	import { onMount } from 'svelte';
	import { Chart, registerables } from 'chart.js';
	import { Flame } from '@lucide/svelte';
	import { globalManager } from '#lib';

	Chart.register(...registerables);

	let chartCanvas: HTMLCanvasElement;
	let chart = $state.raw<Chart | undefined>(undefined);

	const gasPpm = $derived(globalManager.gasPpm);
	const peakGasPpm = $derived(globalManager.peakGasPpm);
	const gasThreshold = $derived(globalManager.gasThreshold);
	const gasSegments = $derived(
		Array.from({ length: 10 }, (_, index) => {
			const level = (index + 1) * 100;
			const active = (gasPpm ?? 0) >= level;
			const color =
				level <= 200
					? 'bg-emerald-500'
					: level <= 500
						? 'bg-amber-600'
						: level <= 800
							? 'bg-red-500'
							: 'bg-red-700';
			return { level, active, color };
		})
	);

	function formatValue(value: number | null) {
		return value === null ? '—' : `${Math.round(value)}`;
	}

	function formatTime(timestamp: number) {
		return new Date(timestamp).toLocaleTimeString([], {
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23'
		});
	}

	onMount(() => {
		chart = new Chart(chartCanvas, {
			type: 'line',
			data: {
				labels: [],
				datasets: [
					{
						label: 'Gas Concentration',
						data: [],
						borderColor: '#10b981',
						backgroundColor: 'rgba(16, 185, 129, 0.12)',
						borderWidth: 2,
						tension: 0.35,
						fill: true,
						pointRadius: 0
					},
					{
						label: 'Alert Threshold',
						data: [],
						borderColor: '#f59e0b',
						borderWidth: 2,
						borderDash: [6, 6],
						tension: 0,
						pointRadius: 0,
						fill: false
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				interaction: { intersect: false, mode: 'index' },
				plugins: {
					legend: { display: false },
					tooltip: {
						callbacks: { label: (context) => `${context.dataset.label}: ${context.parsed.y} ppm` }
					}
				},
				scales: {
					x: {
						grid: { display: false },
						ticks: {
							color: '#94a3b8',
							font: { size: 10 },
							maxRotation: 0,
							autoSkip: true,
							autoSkipPadding: 12,
							maxTicksLimit: 6
						}
					},
					y: {
						beginAtZero: true,
						suggestedMax: 1000,
						ticks: { color: '#94a3b8', font: { size: 10 } }
					}
				}
			}
		});

		return () => {
			chart?.destroy();
			chart = undefined;
		};
	});

	$effect(() => {
		const { points } = globalManager.chartRollups;
		const threshold = globalManager.gasThreshold;
		const instance = chart;
		if (!instance) return;

		instance.data.labels = points.map((point) => formatTime(point.bucketStart));
		instance.data.datasets[0].data = points.map((point) => point.gasPpm);
		instance.data.datasets[1].data = points.map(() => threshold);
		instance.update('none');
	});
</script>

<div id="gassensor" class="flex flex-col items-center justify-center p-4">
	<div class="flex w-full gap-3 rounded-t-2xl bg-white pt-4 pb-4 pl-4">
		<div
			class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/70 bg-amber-50 text-amber-600"
		>
			<Flame />
		</div>
		<div class="flex flex-col">
			<h3 class="text-base font-bold text-slate-900">Gas Sensor</h3>
			<p class="text-xs text-slate-500">Combustible gas content present in air in PPM</p>
		</div>
	</div>
	<div
		class="grid w-full grid-cols-1 gap-6 rounded-b-2xl border-t border-gray-300 bg-white p-5 xl:grid-cols-12"
	>
		<div class="flex flex-col justify-between gap-4 xl:col-span-5">
			<div class="rounded-2xl border border-slate-200/80 bg-slate-50 p-4 sm:p-5">
				<div class="mt-2 flex items-baseline gap-2">
					<span id="mq2-ppm-val" class="font-mono text-4xl font-bold tracking-tight text-slate-900">
						{formatValue(gasPpm)}
					</span>
					<span class="text-sm font-semibold text-slate-500">PPM</span>
					<span id="mq2-peak-readout" class="ml-auto font-mono text-xs font-medium text-slate-500">
						Peak: {formatValue(peakGasPpm)} ppm
					</span>
				</div>

				<div class="mt-4">
					<div id="mq2-segments" class="grid h-3 grid-cols-10 gap-1.5">
						{#each gasSegments as segment}
							<div
								class="rounded-sm transition-colors {segment.active
									? segment.color
									: 'bg-slate-200'}"
							></div>
						{/each}
					</div>
					<div
						class="mt-1.5 flex justify-between text-[10px] font-semibold text-slate-400 uppercase"
					>
						<span>0 Safe</span>
						<span>300 Caution</span>
						<span>600 Danger</span>
						<span>1000&lt;</span>
					</div>
				</div>
			</div>

			<div class="rounded-2xl border border-slate-200 bg-white p-4">
				<div class="mb-1.5 flex items-center justify-between">
					<div class="flex flex-col gap-y-1">
						<label for="slider-gas-threshold" class="text-s font-semibold text-slate-700">
							Gas Alert Threshold
						</label>
						<span class="text-xs font-medium text-slate-400">
							Triggers alerts when gas exceeds this level
						</span>
					</div>
					<span
						id="label-gas-threshold"
						class="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-xs font-bold text-amber-700"
					>
						{gasThreshold} ppm
					</span>
				</div>
				<input
					id="slider-gas-threshold"
					type="range"
					min="100"
					max="1000"
					step="10"
					value={gasThreshold}
					oninput={(event) => globalManager.setGasThreshold(Number(event.currentTarget.value))}
					class="h-2 w-full cursor-pointer rounded-lg bg-slate-200 accent-emerald-600"
				/>
			</div>
		</div>
		<div class="flex flex-col xl:col-span-7">
			<div class="mb-2.5 flex items-center justify-between">
				<span class="text-xs font-semibold tracking-wider text-slate-500 uppercase">
					Gas Concentration Trend (PPM)
				</span>
				<span class="text-[11px] text-slate-400">Dashed line = Alert Threshold</span>
			</div>
			<div
				class="relative min-h-60 w-full flex-1 rounded-2xl border border-slate-100 bg-slate-50/60 p-3"
			>
				<canvas bind:this={chartCanvas} id="chart-mq2"></canvas>
			</div>
		</div>
	</div>
</div>
