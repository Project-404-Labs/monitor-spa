<script lang="ts">
	import { Sprout , Heart} from '@lucide/svelte';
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
	<div id="footer" class="absolute bottom-0 flex flex-col h-16 w-64 items-center justify-center border-r border-t border-gray-300 bg-gray-100">
		<p class="text-xs text-gray-500">Made with <Heart class="inline-block text-red-500" /> by Project GreenSense</p>
		<p class="text-xs text-gray-500">Session 2026-2027</p>
	</div>
</div>
