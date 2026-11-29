<script lang="ts">
import { onMount } from 'svelte';
import { AudioLines, BellOff, Bell, Headphones } from '@lucide/svelte';

type AlertPattern = 'continuous' | 'intermittent' | 'rapid';

let buzzerActive = $state(false);
let browserAudioEnabled = $state(false);
let alertPattern = $state<AlertPattern>('intermittent');
let gasRuleEnabled = $state(true);
let temperatureRuleEnabled = $state(true);
let soilRuleEnabled = $state(false);
let audioContext: AudioContext | undefined;
let activeOscillator: OscillatorNode | undefined;

function stopBrowserAudio() {
    if (!activeOscillator) return;

    try {
        activeOscillator.stop();
    } catch {
        // what is there to catch?
    }
    activeOscillator.disconnect();
    activeOscillator = undefined;
}

function setBrowserAudioEnabled(enabled: boolean) {
    browserAudioEnabled = enabled;
    if (!enabled) stopBrowserAudio();
}

async function triggerTestBeep() {
    if (!browserAudioEnabled) return;

    audioContext ??= new AudioContext();
    if (audioContext.state === 'suspended') await audioContext.resume();

    stopBrowserAudio();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;

    oscillator.type = 'sine';
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.15, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    activeOscillator = oscillator;
    oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
        if (activeOscillator === oscillator) activeOscillator = undefined;
    };
    oscillator.start(now);
    oscillator.stop(now + 0.24);
}

function silenceAndReset() {
    buzzerActive = false;
    stopBrowserAudio();
}

onMount(() => () => {
    stopBrowserAudio();
    void audioContext?.close();
});
</script>

<div id="alert" class="flex flex-col items-center justify-center p-4">
    <div class="flex w-full gap-3 rounded-t-2xl bg-white pt-4 pl-4 pb-4">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-200/70 bg-red-50 text-red-600">
            <Bell />
        </div>
        <div class="flex flex-col">
            <h3 class="text-base font-bold text-slate-900">Alert Settings</h3>
            <p class="text-xs text-slate-500">Configure Alert Settings and Preferences</p>
        </div>
    </div>
    <div class="grid w-full grid-cols-1 gap-6 rounded-b-2xl border-t border-gray-300 bg-white p-5 xl:grid-cols-12">
        <div class="col-span-full grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
            <section class="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4">
                <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 p-3">
                        <span>
                            <span class="block text-xs font-bold text-slate-900">Buzzer Active</span>
                            <span class="text-[11px] text-slate-500">Manual override</span>
                        </span>
                        <span class="relative inline-flex items-center">
                            <input type="checkbox" bind:checked={buzzerActive} class="peer sr-only" />
                            <span class="relative h-5 w-10 rounded-full bg-slate-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-xs after:transition-transform after:content-[''] peer-checked:bg-red-600 peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-red-600"></span>
                        </span>
                    </label>

                    <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 p-3">
                        <span>
                            <span class="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                                <Headphones class="h-3.5 w-3.5 text-emerald-600" />
                                Browser Audio
                            </span>
                            <span class="text-[11px] text-slate-500">Web Audio {browserAudioEnabled ? 'On' : 'Off'}</span>
                        </span>
                        <span class="relative inline-flex items-center">
                            <input type="checkbox" checked={browserAudioEnabled} onchange={(event) => setBrowserAudioEnabled(event.currentTarget.checked)} class="peer sr-only" />
                            <span class="relative h-5 w-10 rounded-full bg-slate-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-xs after:transition-transform after:content-[''] peer-checked:bg-emerald-600 peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-600"></span>
                        </span>
                    </label>
                </div>

                <div class="flex flex-wrap items-center gap-2.5">
                    <button type="button" onclick={triggerTestBeep} disabled={!browserAudioEnabled} class="inline-flex min-w-40 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45">
                        <AudioLines class="h-4 w-4" />
                        Test Beep
                    </button>
                    <button type="button" onclick={silenceAndReset} class="inline-flex min-w-40 flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100">
                        <BellOff class="h-4 w-4" />
                        Reset Alarm
                    </button>
                </div>

                <div class="border-t border-slate-100 pt-3">
                    <div class="mb-2 text-xs font-semibold text-slate-700">Alert Pattern</div>
                    <div class="grid grid-cols-3 gap-2" role="group">
                        {#each [{ id: 'continuous', label: 'Continuous' }, { id: 'intermittent', label: 'Intermittent' }, { id: 'rapid', label: 'Rapid' }] as pattern}
                            <button
                                type="button"
                                onclick={() => (alertPattern = pattern.id as AlertPattern)}
                                class="rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition-colors sm:text-xs {alertPattern === pattern.id ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'}"
                            >
                                {pattern.label}
                            </button>
                        {/each}
                    </div>
                </div>
            </section>

            <section class="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-bold uppercase tracking-wider text-slate-600">Auto-Trigger Rules</span>
                    <span class="text-[11px] text-slate-400">Independent thresholds</span>
                </div>

                <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-2.5 transition-colors hover:border-slate-200">
                    <span class="flex min-w-0 items-center gap-2.5">
                        <span class="h-2 w-2 shrink-0 rounded-full bg-amber-500"></span>
                        <span class="min-w-0">
                            <span class="block truncate text-xs font-semibold text-slate-800">Gas Sensor</span>
                            <span class="text-[11px] text-slate-500">Triggers when gas &gt; <span class="font-mono font-semibold text-slate-700">600 ppm</span></span>
                        </span>
                    </span>
                    <span class="relative ml-2 inline-flex shrink-0 items-center">
                        <input type="checkbox" bind:checked={gasRuleEnabled} class="peer sr-only" />
                        <span class="relative h-5 w-9 rounded-full bg-slate-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform after:content-[''] peer-checked:bg-emerald-600 peer-checked:after:translate-x-4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-600"></span>
                    </span>
                </label>

                <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-2.5 transition-colors hover:border-slate-200">
                    <span class="flex min-w-0 items-center gap-2.5">
                        <span class="h-2 w-2 shrink-0 rounded-full bg-orange-500"></span>
                        <span class="min-w-0">
                            <span class="block truncate text-xs font-semibold text-slate-800">Temperature & Humidity Sensor</span>
                            <span class="text-[11px] text-slate-500">Triggers when temperature &gt; <span class="font-mono font-semibold text-slate-700">32.0°C</span></span>
                        </span>
                    </span>
                    <span class="relative ml-2 inline-flex shrink-0 items-center">
                        <input type="checkbox" bind:checked={temperatureRuleEnabled} class="peer sr-only" />
                        <span class="relative h-5 w-9 rounded-full bg-slate-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform after:content-[''] peer-checked:bg-emerald-600 peer-checked:after:translate-x-4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-600"></span>
                    </span>
                </label>

                <label class="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-2.5 transition-colors hover:border-slate-200">
                    <span class="flex min-w-0 items-center gap-2.5">
                        <span class="h-2 w-2 shrink-0 rounded-full bg-emerald-500"></span>
                        <span class="min-w-0">
                            <span class="block truncate text-xs font-semibold text-slate-800">Soil Sensor</span>
                            <span class="text-[11px] text-slate-500">Triggers when moisture &lt; <span class="font-mono font-semibold text-slate-700">20%</span></span>
                        </span>
                    </span>
                    <span class="relative ml-2 inline-flex shrink-0 items-center">
                        <input type="checkbox" bind:checked={soilRuleEnabled} class="peer sr-only" />
                        <span class="relative h-5 w-9 rounded-full bg-slate-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform after:content-[''] peer-checked:bg-emerald-600 peer-checked:after:translate-x-4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-600"></span>
                    </span>
                </label>
            </section>
        </div>
    </div>
</div>