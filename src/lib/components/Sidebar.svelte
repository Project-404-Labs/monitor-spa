<script lang="ts">
	import { Activity, Cpu, Sprout, Heart } from '@lucide/svelte';
	import { page } from '$app/state';
</script>

<div id="sidebar" class="relative h-full w-64 shrink-0 bg-white text-black">
	<div id="header" class="flex h-16 items-center justify-center gap-3 border-r border-b border-gray-300">
		<span class="inline-flex size-10 items-center justify-center rounded-md bg-[#ECFDF5] outline-1 outline-[#B5F5D7]">
			<Sprout color="#30A16B" />
		</span>
		<div class="flex flex-col">
			<h2 class="text-lg font-bold leading-tight" style="font-family: Inter;">GreenSense</h2>
			<p class="text-xs text-gray-500">Greenhouse Monitor</p>
		</div>
	</div>
	<nav aria-label="Main navigation" class="flex flex-col gap-3 px-3 py-3">
		<a data-sveltekit-preload-data="hover" href="/monitor" class="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors {page.url.pathname === '/monitor' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}">
			<Activity class="size-4" />
			<span>Monitor</span>
		</a>
		<a data-sveltekit-preload-data="hover" href="/devices" class="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors {page.url.pathname === '/devices' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}">
			<Cpu class="size-4" />
			<span>Devices</span>
		</a>
	</nav>

	<div id="footer" class="absolute bottom-0 flex h-16 w-64 flex-col items-center justify-center border-r border-t border-gray-300 bg-gray-100">
		<p class="text-xs text-gray-500">Made with <Heart class="inline-block text-red-500" /> by Project GreenSense</p>
		<p class="text-xs text-gray-500">Session 2026-2027</p>
	</div>
</div>
