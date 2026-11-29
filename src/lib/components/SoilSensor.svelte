<script lang="ts">
import { onMount } from 'svelte';
import { Droplets } from '@lucide/svelte';
import { Chart, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip } from 'chart.js';

Chart.register(CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip);

let soilCanvas: HTMLCanvasElement;
let soilThreshold = $state(20);
let soilChart: Chart | undefined;

onMount(() => {
    soilChart = new Chart(soilCanvas, {
        type: 'line',
        data: {
            labels: ['12h ago', '10h', '8h', '6h', '4h', '2h', 'Now'],
            datasets: [
                {
                    label: 'Soil moisture',
                    data: [52, 49, 53, 56, 55, 60, 58],
                    borderColor: '#059669',
                    backgroundColor: '#059669',
                    tension: 0.35,
                    pointRadius: 3,
                    pointHoverRadius: 5
                },
                {
                    label: 'Dry threshold',
                    data: Array(7).fill(soilThreshold),
                    borderColor: '#f59e0b',
                    borderDash: [6, 5],
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 0
                }
            ]
        },
        options: {
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: { mode: 'index', intersect: false }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#64748b', maxRotation: 0 }
                },
                y: {
                    min: 0,
                    max: 100,
                    title: { display: true, text: 'Moisture (%)', color: '#64748b' },
                    grid: { color: '#e2e8f0' },
                    ticks: { color: '#64748b', callback: (value) => `${value}%` }
                }
            }
        }
    });

    return () => {
        soilChart?.destroy();
        soilChart = undefined;
    };
});

$effect(() => {
    const threshold = soilThreshold;
    if (soilChart) {
        soilChart.data.datasets[1].data = Array(soilChart.data.labels?.length ?? 7).fill(threshold);
        soilChart.update('none');
    }
});
</script>

<div id="soilsensor" class="flex flex-col items-center justify-center p-4">
    <div class="flex w-full gap-3 rounded-t-2xl bg-white pt-4 pl-4 pb-4">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-green-200/70 bg-green-50 text-green-600">
            <Droplets />
        </div>
        <div class="flex flex-col">
            <h3 class="text-base font-bold text-slate-900">Soil Moisture Sensor</h3>
            <p class="text-xs text-slate-500">Moisture content in the soil in percentage</p>
        </div>
    </div>
    <div class="grid w-full grid-cols-1 gap-6 rounded-b-2xl border-t border-gray-300 bg-white p-5 xl:grid-cols-12">
        <div class="flex flex-col gap-4 xl:col-span-3">
            <div class="flex flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 sm:p-5">
                <div class="relative h-24 w-24 shrink-0" role="progressbar" aria-label="Average soil moisture" aria-valuemin="0" aria-valuemax="100" aria-valuenow="58">
                    <svg class="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                        <circle cx="50" cy="50" r="42" stroke-width="10" class="fill-none stroke-slate-200"></circle>
                        <circle id="soil-svg-ring" cx="50" cy="50" r="42" stroke-width="10" stroke-linecap="round" class="fill-none stroke-emerald-500 transition-all duration-500" stroke-dasharray="263.89" stroke-dashoffset="110"></circle>
                    </svg>
                    <div class="absolute inset-0 flex flex-col items-center justify-center">
                        <span id="soil-avg-readout" class="font-mono text-xl font-bold text-slate-900">58%</span>
                        <span class="text-[10px] font-semibold uppercase text-slate-400">Avg</span>
                    </div>
                </div>
                <div class="min-w-0 text-center">
                    <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">Soil Moisture</div>
                    <div class="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span class="flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-amber-500"></span>&lt;20%</span>
                        <span class="flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-emerald-500"></span>20-60%</span>
                        <span class="flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-blue-500"></span>60%&lt;</span>
                    </div>
                </div>
            </div>
            <div class="rounded-2xl border border-slate-200 bg-white p-4">
                <div class="mb-1.5 flex items-center justify-between gap-2">
                    <div class="flex min-w-0 flex-col gap-y-1">
                        <label for="slider-soil-threshold" class="text-sm font-semibold text-slate-700">Soil Dry Threshold</label>
                        <span class="text-xs font-medium text-slate-400">Alerts when moisture falls below this level</span>
                    </div>
                    <span id="label-soil-threshold" class="shrink-0 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-xs font-bold text-amber-700">{soilThreshold}%</span>
                </div>
                <input id="slider-soil-threshold" type="range" min="5" max="40" step="1" bind:value={soilThreshold} class="h-2 w-full cursor-pointer rounded-lg bg-slate-200 accent-emerald-600" />
            </div>
        </div>
        <div class="flex flex-col xl:col-span-9">
            <div class="mb-2.5 flex items-center justify-between gap-2">
                <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Soil Moisture Trend (%)</span>
                <span class="text-[11px] text-slate-400">Dashed line = Dry Threshold</span>
            </div>
            <div class="relative h-76 w-full rounded-2xl border border-slate-100 bg-slate-50/60 p-3">
                <canvas bind:this={soilCanvas} aria-label="Soil moisture trend over the last 12 hours with a 20 percent dry threshold"></canvas>
            </div>
        </div>
    </div>
</div>