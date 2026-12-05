import { ALERT_TIMINGS } from './BrowserAudio';
import type { AlertPattern } from './GlobalManager.svelte.js';

export type BuzzerCommand = { BUZZ: 'ON' | 'OFF' };
export type DeviceCommand = BuzzerCommand | { PIN: number };

type SendCommand = (command: DeviceCommand) => void;

const TEST_PULSE_SECONDS = 0.24;

export class DeviceBuzzer {
	#send: SendCommand;
	#timer: ReturnType<typeof setTimeout> | undefined;
	#pattern: AlertPattern | undefined;
	#generation = 0;
	#on = false;

	constructor(send: SendCommand) {
		this.#send = send;
	}

	start(pattern: AlertPattern): void {
		if (this.#pattern === pattern && this.#timer !== undefined) return;

		const timing = ALERT_TIMINGS[pattern];
		this.#pattern = pattern;
		const generation = ++this.#generation;
		this.#clearTimer();

		const turnOn = () => {
			if (generation !== this.#generation) return;
			this.#set(true);
			this.#timer = setTimeout(() => {
				if (generation !== this.#generation) return;
				this.#set(false);
				this.#timer = setTimeout(turnOn, timing.gapSeconds * 1000);
			}, timing.durationSeconds * 1000);
		};

		turnOn();
	}

	stop(): void {
		this.#generation += 1;
		this.#pattern = undefined;
		this.#clearTimer();
		this.#set(false);
	}

	reset(): void {
		this.#generation += 1;
		this.#pattern = undefined;
		this.#clearTimer();
		this.#on = false;
	}

	pulse(durationSeconds = TEST_PULSE_SECONDS): void {
		const resume = this.#pattern;
		const generation = ++this.#generation;
		this.#clearTimer();
		this.#set(true);
		this.#timer = setTimeout(() => {
			if (generation !== this.#generation) return;
			this.#timer = undefined;
			this.#set(false);
			if (resume) this.start(resume);
		}, durationSeconds * 1000);
	}

	#set(active: boolean): void {
		if (this.#on === active) return;
		this.#on = active;
		this.#send({ BUZZ: active ? 'ON' : 'OFF' });
	}

	#clearTimer(): void {
		if (this.#timer === undefined) return;
		clearTimeout(this.#timer);
		this.#timer = undefined;
	}
}
