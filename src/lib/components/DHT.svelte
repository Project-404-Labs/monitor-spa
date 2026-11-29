<script lang="ts">
import { onMount } from 'svelte';
import { ThermometerSun, Thermometer, Droplet, Wind } from '@lucide/svelte';
import {
    Chart,
    CategoryScale,
    LinearScale,
    LineController,
    LineElement,
    PointElement,
    Tooltip
} from 'chart.js';

Chart.register(CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip);

let climateCanvas: HTMLCanvasElement;

onMount(() => {
    const climateChart = new Chart(climateCanvas, {
        type: 'line',
        data: {
            labels: ['12h ago', '10h', '8h', '6h', '4h', '2h', 'Now'],
            datasets: [
                {
                    label: 'Temperature (°C)',
                    data: [23.8, 24.1, 24.6, 24.3, 24.8, 25.0, 25.2],
                    yAxisID: 'temperature',
                    borderColor: '#f97316',
                    backgroundColor: '#f97316',
                    tension: 0.35
                },
                {
                    label: 'Humidity (% RH)',
                    data: [68.2, 67.1, 65.4, 66.2, 64.8, 64.2, 63.8],
                    yAxisID: 'humidity',
                    borderColor: '#0ea5e9',
                    backgroundColor: '#0ea5e9',
                    tension: 0.35
                },
                {
                    label: 'Dew point (°C)',
                    data: [17.5, 17.6, 17.7, 17.8, 17.7, 17.8, 17.8],
                    yAxisID: 'temperature',
                    borderColor: '#16a34a',
                    backgroundColor: '#16a34a',
                    tension: 0.35
                },
                {
                    label: 'VPD (kPa)',
                    data: [0.92, 0.97, 1.05, 1.01, 1.09, 1.13, 1.16],
                    yAxisID: 'vpd',
                    borderColor: '#a855f7',
                    backgroundColor: '#a855f7',
                    tension: 0.35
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
            elements: { line: { borderWidth: 2 }, point: { radius: 2, hoverRadius: 4 } },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#64748b', maxRotation: 0 }
                },
                temperature: {
                    type: 'linear',
                    position: 'left',
                    title: { display: true, text: 'Temperature (°C)', color: '#64748b' },
                    grid: { color: '#e2e8f0' },
                    ticks: { color: '#64748b' }
                },
                humidity: {
                    type: 'linear',
                    position: 'right',
                    title: { display: true, text: 'Humidity (% RH)', color: '#64748b' },
                    min: 0,
                    max: 100,
                    grid: { drawOnChartArea: false },
                    ticks: { color: '#0284c7' }
                },
                vpd: {
                    type: 'linear',
                    title: { display: false },
                    border: { display: false },
                    ticks: { display: false },
                    min: 0,
                    grid: { drawOnChartArea: false },
                }
            }
        }
    });

    return () => climateChart.destroy();
});
</script>

<div id="dht" class="flex flex-col items-center justify-center p-4">
    <div class="flex w-full gap-3 rounded-t-2xl bg-white pt-4 pl-4 pb-4">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/70 bg-blue-50 text-blue-400">
            <ThermometerSun />
        </div>
        <div class="flex flex-col">
            <h3 class="text-base font-bold text-slate-900">Temperature & Humidity</h3>
            <p class="text-xs text-slate-500">Ambient temperature, relative humidity, dew point & vapor pressure deficit</p>
        </div>
    </div>
    <div class="grid w-full grid-cols-1 gap-6 rounded-b-2xl border-t border-gray-300 bg-white p-5 xl:grid-cols-12">
        <div class="rounded-2xl border border-slate-200/80 bg-slate-50 p-4 sm:p-5 xl:col-span-4">
            <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Ambient Temperature</span>
                <Thermometer class="w-4 h-4 text-orange-500" />
            </div>
            <div class="mt-2.5 flex items-baseline gap-1">
                <span id="dht11-temp-val" class="text-3xl font-bold text-slate-900 font-mono">25.2</span>
                <span class="unit-temp-symbol text-sm font-semibold text-slate-500">°C</span>
            </div>
            <p class="mt-1 text-xs text-slate-400">
              Feels like <span class="font-medium text-slate-500">27.5°C</span>
            </p>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-slate-50 p-4 sm:p-5 xl:col-span-4">
            <div class="flex items-center justify-between">
                <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Ambient Humidity</span>
                <Droplet class="w-4 h-4 text-blue-400" />
            </div>
            <div class="mt-2.5 flex items-baseline gap-1">
                <span id="dht11-hum-val" class="text-3xl font-bold text-slate-900 font-mono">63.8</span>
                <span class="text-sm font-semibold text-slate-500">% RH</span>
            </div>
        </div>
        <div class="rounded-2xl border border-slate-200/80 bg-slate-50 p-4 sm:p-5 xl:col-span-4">
            <div class="flex items-center justify-between">
                  <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Dew Point & VPD</span>
                  <Wind class="w-4 h-4 text-green-600" />
            </div>
            <div class="mt-2.5 grid grid-cols-2 gap-2">
            <div>
                <div class="text-xl font-bold text-slate-900 font-mono"><span id="dht11-dew-val">17.8</span><span class="unit-temp-symbol text-xs text-slate-500">°C</span></div>
                <div class="text-[11px] text-slate-500">Dew Point</div>
            </div>
            <div class="border-l border-slate-200 pl-2.5">
                <div class="text-xl font-bold text-slate-900 font-mono"><span id="dht11-vpd-val">1.16</span> <span class="text-[11px] text-slate-500 font-sans">kPa</span></div>
                <div class="text-[11px] text-slate-500">VPD</div>
            </div>
            </div>
        </div>
        <div class="col-span-full">
            <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-600">Climate Trend</h4>
                <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600">
                    <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-orange-500"></span>Temperature</span>
                    <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-sky-500"></span>Humidity</span>
                    <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-green-600"></span>Dew point</span>
                    <span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-purple-500"></span>VPD</span>
                </div>
            </div>
            <div class="relative h-64 w-full rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                <canvas bind:this={climateCanvas}></canvas>
            </div>
        </div>
    </div>
</div>