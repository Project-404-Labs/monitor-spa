<script lang="ts">
	import { Sprout } from '@lucide/svelte';
</script>

<div id="sidebar" class="h-screen w-64 bg-white text-black">
	<div id="header" class="flex h-16 items-center justify-center gap-3 border-r border-b border-gray-300">
		<span class="inline-flex size-10 items-center justify-center rounded-md bg-[#ECFDF5] outline-1 outline-[#B5F5D7]">
			<Sprout color="#30A16B" />
		</span>
		<div class="flex flex-col">
			<h2 class="text-lg font-bold leading-tight" style="font-family: Inter;">GreenSense</h2>
			<p class="text-xs text-gray-500">Greenhouse Monitor</p>
		</div>
	</div>
</div>
