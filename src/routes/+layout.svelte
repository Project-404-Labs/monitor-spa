<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import Sidebar from '#lib/components/Sidebar.svelte';
	import Topbar from '#lib/components/Topbar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="flex min-h-screen">
	<Sidebar />
	<div class="flex flex-1 flex-col">
		<Topbar />
		<main class="flex-1">
			{@render children()}
		</main>
	</div>
</div>
