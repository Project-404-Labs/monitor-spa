<script lang="ts">
import { onMount } from 'svelte';
import { Chart, registerables } from 'chart.js';
import { Flame } from '@lucide/svelte';

Chart.register(...registerables);

let gasThreshold = $state(600);
let chartCanvas: HTMLCanvasElement;
let chart: Chart | undefined;

onMount(() => {
    chart = new Chart(chartCanvas, {
        type: 'line',
        data: {
            labels: ['10m', '9m', '8m', '7m', '6m', '5m', '4m', '3m', '2m', '1m', 'Now'],
            datasets: [
                {
                    label: 'Gas Concentration',
                    data: [82, 96, 88, 112, 105, 118, 126, 121, 130, 128, 134],
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                    borderWidth: 2,
                    tension: 0.35,
                    fill: true,
                    pointRadius: 0
                },
                {
                    label: 'Alert Threshold',
                    data: Array(11).fill(gasThreshold),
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
                tooltip: { callbacks: { label: (context) => `${context.dataset.label}: ${context.parsed.y} ppm` } }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 10 } } },
                y: { beginAtZero: true, suggestedMax: 1000, ticks: { color: '#94a3b8', font: { size: 10 } } }
            }
        }
    });

    return () => chart?.destroy();
});

$effect(() => {
    const threshold = gasThreshold;
    if (chart) {
        chart.data.datasets[1].data = Array(chart.data.labels?.length ?? 11).fill(threshold);
        chart.update('none');
    }
});
</script>

<div id="gassensor" class="flex flex-col items-center justify-center p-4">
    <div class="flex w-full gap-3 rounded-t-2xl bg-white pt-4 pl-4 pb-4">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/70 bg-amber-50 text-amber-600">
            <Flame />
        </div>
        <div class="flex flex-col">
            <h3 class="text-base font-bold text-slate-900">Gas Sensor</h3>
            <p class="text-xs text-slate-500">Combustible gas content present in air in PPM</p>
        </div>
    </div>
    <div class="grid w-full grid-cols-1 gap-6 rounded-b-2xl border-t border-gray-300 bg-white p-5 xl:grid-cols-12">
        <div class="flex flex-col justify-between gap-4 xl:col-span-5">
            <div class="rounded-2xl border border-slate-200/80 bg-slate-50 p-4 sm:p-5">
                <div class="mt-2 flex items-baseline gap-2">
                    <span id="mq2-ppm-val" class="font-mono text-4xl font-bold tracking-tight text-slate-900">134</span>
                    <span class="text-sm font-semibold text-slate-500">PPM</span>
                    <span id="mq2-peak-readout" class="ml-auto font-mono text-xs font-medium text-slate-500">Peak: 145 ppm</span>
                </div>

                <div class="mt-4">
                    <div id="mq2-segments" class="grid h-3 grid-cols-10 gap-1.5">
                        <div class="rounded-sm bg-emerald-500 transition-colors"></div>
                        <div class="rounded-sm bg-emerald-500 transition-colors"></div>
                        <div class="rounded-sm bg-amber-600 transition-colors"></div>
                        <div class="rounded-sm bg-amber-600 transition-colors"></div>
                        <div class="rounded-sm bg-amber-600 transition-colors"></div>
                        <div class="rounded-sm bg-red-500 transition-colors"></div>
                        <div class="rounded-sm bg-red-500 transition-colors"></div>
                        <div class="rounded-sm bg-red-500 transition-colors"></div>
                        <div class="rounded-sm bg-red-700 transition-colors"></div>
                        <div class="rounded-sm bg-red-700 transition-colors"></div>
                    </div>
                    <div class="mt-1.5 flex justify-between text-[10px] font-semibold uppercase text-slate-400">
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
                        <label for="slider-gas-threshold" class="text-s font-semibold text-slate-700">Gas Alert Threshold</label>
                        <span class="text-xs font-medium text-slate-400">Triggers alerts when gas exceeds this level</span>
                    </div>
                    <span id="label-gas-threshold" class="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-xs font-bold text-amber-700">{gasThreshold} ppm</span>
                </div>
                <input id="slider-gas-threshold" type="range" min="100" max="1000" step="10" bind:value={gasThreshold} class="h-2 w-full cursor-pointer rounded-lg bg-slate-200 accent-emerald-600" />
            </div>
        </div>
        <div class="flex flex-col xl:col-span-7">
            <div class="mb-2.5 flex items-center justify-between">
                <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Gas Concentration Trend (PPM)</span>
                <span class="text-[11px] text-slate-400">Dashed line = Alert Threshold</span>
            </div>
            <div class="relative min-h-60 w-full flex-1 rounded-2xl border border-slate-100 bg-slate-50/60 p-3">
                <canvas bind:this={chartCanvas} id="chart-mq2"></canvas>
            </div>
        </div>
    </div>
</div>