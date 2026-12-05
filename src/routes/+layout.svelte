<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import Sidebar from '#lib/components/Sidebar.svelte';
	import Topbar from '#lib/components/Topbar.svelte';
	import { browserAudio, globalManager } from '#lib';
	import type { LayoutProps } from './$types';
	import { onNavigate } from '$app/navigation';
	import { onMount } from 'svelte';

	const alarmActive = $derived(
		globalManager.browserAudioEnabled &&
			(globalManager.buzzerActive || globalManager.anyAlertActive)
	);
	const deviceAlarmActive = $derived(
		globalManager.connectedPortId !== null &&
			(globalManager.buzzerActive || globalManager.anyAlertActive)
	);

	$effect(() => {
		if (alarmActive) void browserAudio.start(globalManager.alertPattern);
		else browserAudio.stop();
	});

	$effect(() => {
		if (deviceAlarmActive) globalManager.startDeviceBuzzer(globalManager.alertPattern);
		else globalManager.stopDeviceBuzzer();
	});

	onMount(() => {
		globalManager.init();

		return () => {
			void browserAudio.dispose();
		};
	});

	onNavigate((navigation) => {
		// Fallback for browsers that don't support View Transitions
		if (!document.startViewTransition) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="flex h-dvh overflow-hidden">
	<Sidebar />
	<div class="flex min-h-0 min-w-0 flex-1 flex-col">
		<Topbar />
		<main class="min-h-0 flex-1 scrollbar-none overflow-y-auto">
			{@render children()}
		</main>
	</div>
</div>
