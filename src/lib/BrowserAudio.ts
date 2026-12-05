import type { AlertPattern } from './GlobalManager.svelte.js';

export type AlertTiming = {
	durationSeconds: number;
	gapSeconds: number;
};

export const ALERT_TIMINGS: Record<AlertPattern, AlertTiming> = {
	continuous: { durationSeconds: 0.9, gapSeconds: 0.1 },
	intermittent: { durationSeconds: 0.24, gapSeconds: 0.75 },
	rapid: { durationSeconds: 0.12, gapSeconds: 0.12 }
};

const BEEP_FREQUENCY = 880;
const BEEP_GAIN = 0.15;
const FADE_SECONDS = 0.02;
const TEST_BEEP_SECONDS = 0.24;

export class BrowserAudio {
	private context: AudioContext | undefined;
	private oscillator: OscillatorNode | undefined;
	private timer: ReturnType<typeof setTimeout> | undefined;
	private pattern: AlertPattern | undefined;
	private generation = 0;

	async unlock(): Promise<void> {
		await this.ensureContext();
	}

	async start(pattern: AlertPattern): Promise<void> {
		if (this.pattern === pattern && this.timer !== undefined) return;

		this.stop();
		const generation = ++this.generation;
		this.pattern = pattern;

		await this.ensureContext();
		if (generation !== this.generation) return;

		this.schedulePattern();
	}

	async playTestBeep(): Promise<void> {
		await this.ensureContext();
		this.playTone(TEST_BEEP_SECONDS);
	}

	stop(): void {
		this.generation += 1;
		this.pattern = undefined;
		this.clearTimer();
		this.stopTone();
	}

	async dispose(): Promise<void> {
		this.stop();
		await this.context?.close();
		this.context = undefined;
	}

	private async ensureContext(): Promise<AudioContext> {
		this.context ??= new AudioContext();
		if (this.context.state === 'suspended') await this.context.resume();
		return this.context;
	}

	private schedulePattern(): void {
		if (!this.pattern) return;

		const timing = ALERT_TIMINGS[this.pattern];
		this.playTone(timing.durationSeconds);
		this.timer = setTimeout(
			() => this.schedulePattern(),
			(timing.durationSeconds + timing.gapSeconds) * 1000
		);
	}

	private playTone(durationSeconds: number): void {
		const context = this.context;
		if (!context) return;

		this.stopTone();

		const oscillator = context.createOscillator();
		const gain = context.createGain();
		const now = context.currentTime;
		const attackEnd = now + Math.min(FADE_SECONDS, durationSeconds / 2);
		const releaseStart = Math.max(attackEnd, now + durationSeconds - FADE_SECONDS);

		oscillator.type = 'sine';
		oscillator.frequency.value = BEEP_FREQUENCY;
		gain.gain.setValueAtTime(0.0001, now);
		gain.gain.exponentialRampToValueAtTime(BEEP_GAIN, attackEnd);
		gain.gain.setValueAtTime(BEEP_GAIN, releaseStart);
		gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);
		oscillator.connect(gain);
		gain.connect(context.destination);
		this.oscillator = oscillator;
		oscillator.onended = () => {
			oscillator.disconnect();
			gain.disconnect();
			if (this.oscillator === oscillator) this.oscillator = undefined;
		};
		oscillator.start(now);
		oscillator.stop(now + durationSeconds);
	}

	private clearTimer(): void {
		if (this.timer === undefined) return;
		clearTimeout(this.timer);
		this.timer = undefined;
	}

	private stopTone(): void {
		if (!this.oscillator) return;

		try {
			this.oscillator.stop();
		} catch {
			// what is there to catch?
		}
		this.oscillator.disconnect();
		this.oscillator = undefined;
	}
}

export const browserAudio = new BrowserAudio();
