<script lang="ts">
	import {
		Check,
		CircuitBoard,
		LoaderCircle,
		PlugZap,
		Plus,
		ShieldCheck,
		TriangleAlert,
		Unplug,
		Usb
	} from '@lucide/svelte';
	import { globalManager } from '#lib';

	const supported = $derived(globalManager.supported);
	const ports = $derived(globalManager.ports);
	const selectedPort = $derived(globalManager.selectedPort);
	const selectedPortId = $derived(globalManager.selectedPortId);
	const connectedPortId = $derived(globalManager.connectedPortId);
	const connectionState = $derived(globalManager.connectionState);
	const requesting = $derived(globalManager.requesting);
	const errorMessage = $derived(globalManager.errorMessage);
	const selectedChip = $derived(globalManager.selectedChip);
	const selectedVidPid = $derived(globalManager.selectedVidPid);
	const isConnected = $derived(globalManager.isConnected);
	const baudRate = $derived(globalManager.baudRate);
	const pinStatus = $derived(globalManager.pinStatus);
	let pin = $state('');
	const pinValid = $derived(/^\d+$/.test(pin) && Number.isSafeInteger(Number(pin)));

	function addDevice() {
		void globalManager.addDevice();
	}

	function connectDevice() {
		void globalManager.connectDevice();
	}

	function disconnectDevice() {
		void globalManager.disconnectDevice();
	}

	function sendPin() {
		if (!pinValid) return;
		globalManager.sendPin(Number(pin));
		pin = '';
	}
</script>

<div id="devices" class="flex flex-col items-center justify-center p-4">
	<div class="flex w-full gap-3 rounded-t-2xl bg-white pt-4 pb-4 pl-4">
		<div
			class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/70 bg-emerald-50 text-emerald-600"
		>
			<Usb />
		</div>
		<div class="flex flex-col">
			<h3 class="text-base font-bold text-slate-900">Devices</h3>
			<p class="text-xs text-slate-500">Select and connect a device over USB serial</p>
		</div>
	</div>

	<div
		class="grid w-full grid-cols-1 gap-6 rounded-b-2xl border-t border-gray-300 bg-white p-5 xl:grid-cols-12"
	>
		{#if supported === false}
			<div
				class="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800 xl:col-span-12"
			>
				<TriangleAlert class="mt-0.5 h-4 w-4 shrink-0" />
				<div class="flex flex-col gap-1">
					<span class="text-xs font-bold">Web Serial is not available</span>
					<span class="text-[11px]">
						Open this page in a Chromium-based browser over HTTPS to connect a Device over USB.
					</span>
				</div>
			</div>
		{/if}

		<div class="flex flex-col gap-3 xl:col-span-8">
			<div class="flex items-center justify-between">
				<span class="text-xs font-semibold tracking-wider text-slate-500 uppercase">
					Serial Ports
				</span>
				<span class="text-[11px] text-slate-400">
					{ports.length}
					{ports.length === 1 ? 'device' : 'devices'} authorized
				</span>
			</div>

			{#if errorMessage}
				<div
					class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-red-700"
				>
					<TriangleAlert class="mt-0.5 h-3.5 w-3.5 shrink-0" />
					<span class="text-[11px] font-medium">{errorMessage}</span>
				</div>
			{/if}

			{#if ports.length === 0}
				<div
					class="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center"
				>
					<span
						class="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-200/70 bg-emerald-50 text-emerald-600"
					>
						<Usb class="h-6 w-6" />
					</span>
					<div class="flex flex-col gap-1">
						<span class="text-sm font-bold text-slate-900">No Device connected</span>
						<span class="max-w-sm text-xs text-slate-500">
							Plug the device in over USB, then add it using the browser's serial port picker.
						</span>
					</div>
					<button
						type="button"
						onclick={addDevice}
						disabled={requesting || supported !== true}
						class="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
					>
						<Plus class="h-4 w-4" />
						Add Device
					</button>
				</div>
			{:else}
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup">
					{#each ports as entry (entry.id)}
						{@const isSelected = selectedPortId === entry.id}
						{@const isPortConnected = connectedPortId === entry.id}
						<button
							type="button"
							role="radio"
							aria-checked={isSelected}
							onclick={() => globalManager.selectPort(entry.id)}
							class="flex w-full flex-col gap-3 rounded-2xl border p-4 text-left transition-colors {isSelected
								? 'border-emerald-600 bg-emerald-50/60'
								: 'border-slate-200/80 bg-slate-50 hover:border-slate-300 hover:bg-slate-100'}"
						>
							<div class="flex items-start justify-between gap-3">
								<div class="flex min-w-0 items-center gap-3">
									<span
										class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border {isSelected
											? 'border-emerald-200/70 bg-emerald-100/70 text-emerald-700'
											: 'border-slate-200 bg-white text-slate-500'}"
									>
										<CircuitBoard class="h-5 w-5" />
									</span>
									<span class="flex min-w-0 flex-col">
										<span class="truncate text-sm font-bold text-slate-900">{entry.name}</span>
										<span class="truncate font-mono text-[11px] text-slate-500">
											{entry.chip}
										</span>
									</span>
								</div>
							</div>

							<dl class="grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
								<div class="flex min-w-0 items-center gap-1.5 text-slate-500">
									<Usb class="h-3.5 w-3.5 shrink-0 text-slate-400" />
									<span>USB Serial</span>
								</div>
								<div class="flex min-w-0 items-center gap-1.5 text-slate-500">
									<CircuitBoard class="h-3.5 w-3.5 shrink-0 text-slate-400" />
									<span class="font-mono">{entry.vidPid}</span>
								</div>
							</dl>

							<div
								class="flex items-center justify-between gap-2 border-t pt-3 {isSelected
									? 'border-emerald-200/70'
									: 'border-slate-200/80'}"
							>
								<span
									class="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500"
								>
									<PlugZap class="h-3.5 w-3.5 text-slate-400" />
									<span class="font-mono">
										{isPortConnected ? `${baudRate} baud` : 'Not connected'}
									</span>
								</span>
								<span
									class="flex h-5 w-5 items-center justify-center rounded-full {isSelected
										? 'bg-emerald-600 text-white'
										: 'border border-slate-300 bg-white text-transparent'}"
								>
									<Check class="h-3 w-3" />
								</span>
							</div>
						</button>
					{/each}

					<button
						type="button"
						onclick={addDevice}
						disabled={requesting || supported !== true}
						class="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-slate-500 transition-colors hover:border-emerald-400 hover:bg-emerald-50/40 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
					>
						<Plus class="h-6 w-6" />
						<span class="text-xs font-semibold">Add Device</span>
						<span class="text-[11px] text-slate-400">Open the serial port picker</span>
					</button>
				</div>
			{/if}
		</div>

		<aside class="xl:col-span-4">
			<section class="rounded-2xl border border-slate-200/80 bg-slate-50 p-4 sm:p-5">
				{#if selectedPort}
					<div class="flex items-start justify-between gap-2">
						<div class="flex min-w-0 flex-col gap-y-1">
							<span class="text-xs font-semibold tracking-wider text-slate-500 uppercase">
								Selected Device
							</span>
							<h4 class="truncate text-lg font-bold text-slate-900">{selectedPort.name}</h4>
							<span class="truncate font-mono text-[11px] text-slate-500">{selectedChip}</span>
						</div>
						<span
							class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/70 bg-emerald-50 text-emerald-600"
						>
							<Usb class="h-5 w-5" />
						</span>
					</div>

					<dl
						class="mt-4 flex flex-col divide-y divide-slate-200/80 border-t border-slate-200/80 text-[11px]"
					>
						<div class="flex items-center justify-between gap-2 py-2">
							<dt class="text-slate-500">Status</dt>
							<dd
								class="inline-flex items-center gap-1.5 font-semibold {isConnected
									? 'text-emerald-700'
									: 'text-slate-700'}"
							>
								<span
									class="h-1.5 w-1.5 rounded-full {isConnected
										? 'bg-emerald-500'
										: connectionState === 'connecting'
											? 'bg-amber-500'
											: 'bg-slate-400'}"
								></span>
								{#if isConnected}
									Connected
								{:else if connectionState === 'connecting'}
									Connecting
								{:else}
									Ready
								{/if}
							</dd>
						</div>
						<div class="flex items-center justify-between gap-2 py-2">
							<dt class="text-slate-500">Interface</dt>
							<dd class="font-semibold text-slate-700">USB Serial</dd>
						</div>
						<div class="flex items-center justify-between gap-2 py-2">
							<dt class="text-slate-500">VID:PID</dt>
							<dd class="font-mono font-semibold text-slate-700">{selectedVidPid}</dd>
						</div>
						<div class="flex items-center justify-between gap-2 py-2">
							<dt class="text-slate-500">Port Access</dt>
							<dd class="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
								<ShieldCheck class="h-3.5 w-3.5" />
								Granted
							</dd>
						</div>
					</dl>

					{#if isConnected}
						<div class="mt-4 flex items-stretch gap-2">
							<div
								class="flex min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-xl border border-slate-200 bg-white px-3 py-2 transition-colors focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20"
								class:pin-correct={pinStatus === 'authorised'}
								class:pin-incorrect={pinStatus === 'unauthorised'}
							>
								<div class="pointer-events-none flex items-center justify-between gap-2">
									<label for="device-pin" class="text-[10px] font-semibold text-slate-500">
										User PIN
									</label>
									<span
										class="text-[10px] font-semibold {pinStatus === 'authorised'
											? 'text-emerald-700'
											: pinStatus === 'unauthorised'
												? 'text-red-600'
												: pinStatus === 'pending'
													? 'text-amber-600'
													: 'text-slate-400'}"
									>
										{#if pinStatus === 'authorised'}
											Authorised
										{:else if pinStatus === 'unauthorised'}
											Unauthorised
										{:else if pinStatus === 'pending'}
											Waiting…
										{:else}
											Not verified
										{/if}
									</span>
								</div>
								<input
									id="device-pin"
									type="text"
									inputmode="numeric"
									autocomplete="one-time-code"
									placeholder="Enter PIN"
									bind:value={pin}
									onkeydown={(event) => {
										if (event.key === 'Enter') sendPin();
									}}
									class="w-full bg-transparent font-mono text-xs text-slate-800 outline-none placeholder:font-sans placeholder:text-slate-400"
								/>
							</div>
							<button
								type="button"
								onclick={sendPin}
								disabled={!pinValid}
								class="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
							>
								Send
							</button>
						</div>
						<button
							type="button"
							onclick={disconnectDevice}
							disabled={connectionState !== 'connected'}
							class="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
						>
							<Unplug class="h-4 w-4" />
							Disconnect
						</button>
					{:else}
						<button
							type="button"
							onclick={connectDevice}
							disabled={connectionState !== 'idle' || supported !== true}
							class="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
						>
							{#if connectionState === 'connecting'}
								<LoaderCircle class="h-4 w-4 animate-spin" />
								Connecting…
							{:else}
								<PlugZap class="h-4 w-4" />
								Connect Device
							{/if}
						</button>
					{/if}
				{:else}
					<div class="flex flex-col items-center justify-center gap-3 py-8 text-center">
						<span
							class="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400"
						>
							<Usb class="h-6 w-6" />
						</span>
						<div class="flex flex-col gap-1">
							<span class="text-sm font-bold text-slate-900">No port selected</span>
							<span class="text-xs text-slate-500">
								Add a Device over USB to inspect and connect it.
							</span>
						</div>
					</div>
				{/if}
			</section>
		</aside>
	</div>
</div>

<style>
	.pin-correct {
		animation: pin-correct-pulse 1.4s ease-in-out infinite;
	}

	.pin-incorrect {
		animation: pin-incorrect-pulse 0.9s ease-in-out infinite;
	}

	@keyframes pin-correct-pulse {
		0%,
		100% {
			border-color: rgb(16 185 129);
			box-shadow: 0 0 0 0 rgb(16 185 129 / 0.35);
		}
		50% {
			border-color: rgb(52 211 153);
			box-shadow: 0 0 0 4px rgb(16 185 129 / 0.15);
		}
	}

	@keyframes pin-incorrect-pulse {
		0%,
		100% {
			border-color: rgb(239 68 68);
			box-shadow: 0 0 0 0 rgb(239 68 68 / 0.4);
		}
		50% {
			border-color: rgb(248 113 113);
			box-shadow: 0 0 0 4px rgb(239 68 68 / 0.18);
		}
	}
</style>
