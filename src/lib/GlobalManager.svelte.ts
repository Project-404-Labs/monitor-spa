import { DeviceBuzzer, type DeviceCommand } from './DeviceBuzzer';
import { NdjsonParser } from './NdjsonParser';

export type SerialPortInfo = {
	usbVendorId?: number;
	usbProductId?: number;
};

export type SerialPort = {
	readonly readable: ReadableStream<BufferSource> | null;
	readonly writable: WritableStream<BufferSource> | null;
	open(options: { baudRate: number }): Promise<void>;
	close(): Promise<void>;
	getInfo(): SerialPortInfo;
};

export type SerialConnectionEvent = Event & { port?: SerialPort };

export type Serial = {
	requestPort(options?: {
		filters?: { usbVendorId: number; usbProductId?: number }[];
	}): Promise<SerialPort>;
	getPorts(): Promise<SerialPort[]>;
	addEventListener(type: 'connect' | 'disconnect', listener: (event: Event) => void): void;
	removeEventListener(type: 'connect' | 'disconnect', listener: (event: Event) => void): void;
};

export type PortEntry = {
	id: string;
	name: string;
	port: SerialPort;
	info: SerialPortInfo;
	chip: string;
	vidPid: string;
};

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'disconnecting';

export type AlertPattern = 'continuous' | 'intermittent' | 'rapid';

export type PinStatus = 'idle' | 'pending' | 'authorised' | 'unauthorised';

export type SensorPacket = {
	mq2: number;
	rh: number;
	temp: number;
	soil_moisture: number;
};

export type SensorReading = {
	gasPpm: number;
	humidity: number;
	temperature: number;
	soilMoisture: number;
	dewPoint: number;
	vpd: number;
	feelsLike: number;
	receivedAt: number;
};

export type RollupIntervalSeconds = 1 | 60 | 300 | 600;

export type ChartInterval = 'auto' | RollupIntervalSeconds;

export type ReadingRollup = {
	intervalSeconds: RollupIntervalSeconds;
	bucketStart: number;
	bucketEnd: number;
	count: number;
	gasPpm: number;
	humidity: number;
	temperature: number;
	soilMoisture: number;
	dewPoint: number;
	vpd: number;
	feelsLike: number;
};

type RollupAccumulator = {
	bucketStart: number;
	gasPpm: number[];
	humidity: number[];
	temperature: number[];
	soilMoisture: number[];
};

const USB_CHIPS: Record<string, string> = {
	'10c4:ea60': 'CP210x USB to UART',
	'1a86:7523': 'CH340 USB to UART',
	'1a86:55d4': 'CH9102 USB to UART',
	'0403:6001': 'FTDI FT232R',
	'303a:0002': 'ESP32-S2 USB Serial/JTAG',
	'303a:1001': 'ESP32 USB Serial/JTAG'
};

const SERIAL_BAUD_RATE = 115200;
const MAX_READINGS = 500;
const ROLLUP_INTERVALS = [1, 60, 300, 600] as const;
const ROLLUP_RETENTION = 144;
const CHART_POINTS = 50;
const MS_PER_SECOND = 1_000;
const TEXT_ENCODER = new TextEncoder();

function formatId(value?: number): string {
	return value === undefined ? '----' : value.toString(16).padStart(4, '0').toUpperCase();
}

function formatVidPid(info: SerialPortInfo): string {
	return `${formatId(info.usbVendorId)}:${formatId(info.usbProductId)}`;
}

function chipLabel(info: SerialPortInfo): string {
	if (info.usbVendorId === undefined) return 'USB Serial Device';
	return USB_CHIPS[formatVidPid(info).toLowerCase()] ?? 'USB Serial Device';
}

function isSensorPacket(value: unknown): value is SensorPacket {
	if (!value || typeof value !== 'object') return false;
	const packet = value as Record<string, unknown>;
	return [packet.mq2, packet.rh, packet.temp, packet.soil_moisture].every(
		(entry) => typeof entry === 'number' && Number.isFinite(entry)
	);
}

function isPinStatusPacket(value: unknown): value is { PIN_STATUS: 'AUTHORISED' | 'UNAUTHORISED' } {
	if (!value || typeof value !== 'object') return false;
	const status = (value as Record<string, unknown>).PIN_STATUS;
	return status === 'AUTHORISED' || status === 'UNAUTHORISED';
}

function calculateDewPoint(temperature: number, humidity: number): number {
	const clampedHumidity = Math.min(100, Math.max(0.01, humidity));
	const a = 17.62;
	const b = 243.12;
	const gamma = Math.log(clampedHumidity / 100) + (a * temperature) / (b + temperature);
	return (b * gamma) / (a - gamma);
}

function calculateVpd(temperature: number, humidity: number): number {
	const clampedHumidity = Math.min(100, Math.max(0, humidity));
	const saturationPressure = 0.6108 * Math.exp((17.27 * temperature) / (temperature + 237.3));
	return saturationPressure * (1 - clampedHumidity / 100);
}

function median(values: number[]): number {
	const sorted = [...values].sort((a, b) => a - b);
	const middle = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function calculateFeelsLike(temperature: number, humidity: number): number {
	const fahrenheit = (temperature * 9) / 5 + 32;
	if (fahrenheit < 80) return temperature;

	const heatIndex =
		-42.379 +
		2.04901523 * fahrenheit +
		10.14333127 * humidity -
		0.22475541 * fahrenheit * humidity -
		0.00683783 * fahrenheit * fahrenheit -
		0.05481717 * humidity * humidity +
		0.00122874 * fahrenheit * fahrenheit * humidity +
		0.00085282 * fahrenheit * humidity * humidity -
		0.00000199 * fahrenheit * fahrenheit * humidity * humidity;

	return ((heatIndex - 32) * 5) / 9;
}

export class GlobalManager {
	#serial: Serial | undefined;
	#parser: NdjsonParser<unknown> | null = null;
	#writer: WritableStreamDefaultWriter<BufferSource> | undefined;
	#writeQueue: Promise<void> = Promise.resolve();
	#deviceBuzzer = new DeviceBuzzer((command) => this.#queueCommand(command));
	#portSequence = 0;
	#initialized = false;

	#supported = $state<boolean | null>(null);
	#ports = $state.raw<PortEntry[]>([]);
	#selectedPortId = $state<string | null>(null);
	#connectedPortId = $state<string | null>(null);
	#connectionState = $state<ConnectionState>('idle');
	#requesting = $state(false);
	#errorMessage = $state<string | null>(null);

	#latestReading = $state.raw<SensorReading | null>(null);
	#readings = $state.raw<SensorReading[]>([]);
	#rollups = $state.raw<Record<RollupIntervalSeconds, ReadingRollup[]>>({
		1: [],
		60: [],
		300: [],
		600: []
	});
	#rollupAccumulators: Record<RollupIntervalSeconds, RollupAccumulator | null> = {
		1: null,
		60: null,
		300: null,
		600: null
	};
	#chartInterval = $state<ChartInterval>('auto');

	#gasThreshold = $state(600);
	#soilThreshold = $state(20);
	#buzzerActive = $state(false);
	#browserAudioEnabled = $state(false);
	#alertPattern = $state<AlertPattern>('intermittent');
	#gasRuleEnabled = $state(true);
	#soilRuleEnabled = $state(true);
	#pinStatus = $state<PinStatus>('idle');

	#handleSerialConnect = (): void => {
		void this.refreshPorts();
	};

	#handleSerialDisconnect = (event: Event): void => {
		const port = (event as SerialConnectionEvent).port;
		if (!port) return;
		const entry = this.#ports.find((item) => item.port === port);
		if (!entry) return;

		if (this.#connectedPortId === entry.id) {
			this.#deviceBuzzer.reset();
			void this.#parser?.stop();
			this.#parser = null;
			this.#releaseWriter();
			this.#connectedPortId = null;
			this.#pinStatus = 'idle';
			this.#connectionState = 'idle';
		}

		this.#ports = this.#ports.filter((item) => item.port !== port);
		if (this.#selectedPortId === entry.id) {
			this.#selectedPortId = this.#ports[0]?.id ?? null;
		}
	};

	get supported(): boolean | null {
		return this.#supported;
	}

	get ports(): PortEntry[] {
		return this.#ports;
	}

	get portCount(): number {
		return this.#ports.length;
	}

	get selectedPortId(): string | null {
		return this.#selectedPortId;
	}

	get connectedPortId(): string | null {
		return this.#connectedPortId;
	}

	get connectionState(): ConnectionState {
		return this.#connectionState;
	}

	get requesting(): boolean {
		return this.#requesting;
	}

	get errorMessage(): string | null {
		return this.#errorMessage;
	}

	get baudRate(): number {
		return SERIAL_BAUD_RATE;
	}

	get selectedPort(): PortEntry | null {
		return this.#ports.find((entry) => entry.id === this.#selectedPortId) ?? null;
	}

	get selectedChip(): string {
		return this.selectedPort?.chip ?? '';
	}

	get selectedVidPid(): string {
		return this.selectedPort?.vidPid ?? '';
	}

	get isConnected(): boolean {
		return this.#connectedPortId !== null && this.#connectedPortId === this.#selectedPortId;
	}

	get latestReading(): SensorReading | null {
		return this.#latestReading;
	}

	get readings(): SensorReading[] {
		return this.#readings;
	}

	get rollups1s(): ReadingRollup[] {
		return this.#rollups[1];
	}

	get rollups1m(): ReadingRollup[] {
		return this.#rollups[60];
	}

	get rollups5m(): ReadingRollup[] {
		return this.#rollups[300];
	}

	get rollups10m(): ReadingRollup[] {
		return this.#rollups[600];
	}

	get chartInterval(): ChartInterval {
		return this.#chartInterval;
	}

	get chartRollups(): { intervalSeconds: RollupIntervalSeconds; points: ReadingRollup[] } {
		const intervalSeconds =
			this.#chartInterval === 'auto' ? this.#getAutoChartInterval() : this.#chartInterval;
		return {
			intervalSeconds,
			points: this.#rollups[intervalSeconds].slice(-CHART_POINTS)
		};
	}

	get hasReading(): boolean {
		return this.#latestReading !== null;
	}

	get temperature(): number | null {
		return this.#latestReading?.temperature ?? null;
	}

	get humidity(): number | null {
		return this.#latestReading?.humidity ?? null;
	}

	get gasPpm(): number | null {
		return this.#latestReading?.gasPpm ?? null;
	}

	get soilMoisture(): number | null {
		return this.#latestReading?.soilMoisture ?? null;
	}

	get dewPoint(): number | null {
		return this.#latestReading?.dewPoint ?? null;
	}

	get vpd(): number | null {
		return this.#latestReading?.vpd ?? null;
	}

	get feelsLike(): number | null {
		return this.#latestReading?.feelsLike ?? null;
	}

	get peakGasPpm(): number | null {
		if (this.#readings.length === 0) return null;
		return Math.max(...this.#readings.map((reading) => reading.gasPpm));
	}

	get gasThreshold(): number {
		return this.#gasThreshold;
	}

	get soilThreshold(): number {
		return this.#soilThreshold;
	}

	get buzzerActive(): boolean {
		return this.#buzzerActive;
	}

	get browserAudioEnabled(): boolean {
		return this.#browserAudioEnabled;
	}

	get pinStatus(): PinStatus {
		return this.#pinStatus;
	}

	get alertPattern(): AlertPattern {
		return this.#alertPattern;
	}

	get gasRuleEnabled(): boolean {
		return this.#gasRuleEnabled;
	}

	get soilRuleEnabled(): boolean {
		return this.#soilRuleEnabled;
	}

	get gasAlertActive(): boolean {
		const reading = this.#latestReading;
		return this.#gasRuleEnabled && reading !== null && reading.gasPpm > this.#gasThreshold;
	}

	get soilAlertActive(): boolean {
		const reading = this.#latestReading;
		return this.#soilRuleEnabled && reading !== null && reading.soilMoisture < this.#soilThreshold;
	}

	get anyAlertActive(): boolean {
		return this.gasAlertActive || this.soilAlertActive;
	}

	init(): void {
		if (this.#initialized) return;
		this.#initialized = true;

		const serialApi = (navigator as Navigator & { serial?: Serial }).serial;
		if (!serialApi) {
			this.#supported = false;
			return;
		}

		this.#serial = serialApi;
		this.#supported = true;
		serialApi.addEventListener('connect', this.#handleSerialConnect);
		serialApi.addEventListener('disconnect', this.#handleSerialDisconnect);
		void this.refreshPorts();
	}

	async destroy(): Promise<void> {
		if (this.#serial && this.#initialized) {
			this.#serial.removeEventListener('connect', this.#handleSerialConnect);
			this.#serial.removeEventListener('disconnect', this.#handleSerialDisconnect);
		}
		this.#initialized = false;
		await this.disconnectDevice();
		this.#serial = undefined;
		this.#supported = null;
	}

	async refreshPorts(): Promise<void> {
		if (!this.#serial) return;
		try {
			const granted = await this.#serial.getPorts();
			const next = [...this.#ports];
			for (const port of granted) {
				if (!next.some((entry) => entry.port === port)) next.push(this.#createEntry(port));
			}
			this.#ports = next;
			if (!this.#selectedPortId && this.#ports.length > 0) {
				this.#selectedPortId = this.#ports[0].id;
			}
		} catch {
			this.#errorMessage = 'Could not list previously authorized serial ports.';
		}
	}

	async addDevice(): Promise<void> {
		if (!this.#serial || this.#requesting) return;
		this.#requesting = true;
		this.#errorMessage = null;
		try {
			const port = await this.#serial.requestPort();
			const existing = this.#ports.find((entry) => entry.port === port);
			const entry = existing ?? this.#createEntry(port);
			if (!existing) this.#ports = [...this.#ports, entry];
			this.#selectedPortId = entry.id;
		} catch (error) {
			if (!(error instanceof DOMException && error.name === 'NotFoundError')) {
				this.#errorMessage =
					error instanceof Error ? error.message : 'Could not access the serial port.';
			}
		} finally {
			this.#requesting = false;
		}
	}

	selectPort(id: string): void {
		this.#selectedPortId = id;
		this.#errorMessage = null;
	}

	async connectDevice(): Promise<void> {
		const entry = this.selectedPort;
		if (!entry || !this.#serial || this.#connectionState !== 'idle') return;
		this.#errorMessage = null;
		if (this.#connectedPortId) await this.disconnectDevice();
		this.#connectionState = 'connecting';
		try {
			await entry.port.open({ baudRate: SERIAL_BAUD_RATE });
			this.#writer = entry.port.writable?.getWriter();
			this.#connectedPortId = entry.id;
			this.#pinStatus = 'idle';
			this.#connectionState = 'connected';
			this.#queueCommand({ BUZZ: 'OFF' });

			if (entry.port.readable) {
				this.#parser = new NdjsonParser<unknown>();
				void this.#parser.start(entry.port.readable, {
					onData: (packet) => this.#storePacket(packet),
					onParseError: (rawLine) => {
						console.warn('Non-JSON serial line:', rawLine);
					},
					onStreamError: (error) => {
						this.#errorMessage =
							error instanceof Error ? error.message : 'Error reading from serial port.';
					}
				});
			}
		} catch (error) {
			this.#connectionState = 'idle';
			this.#errorMessage =
				error instanceof Error ? error.message : 'Could not open the serial port.';
		}
	}

	async disconnectDevice(): Promise<void> {
		this.#connectionState = 'disconnecting';
		try {
			this.#deviceBuzzer.stop();
			await this.#writeQueue;
			this.#releaseWriter();
			await this.#parser?.stop();
			this.#parser = null;
			const entry = this.#ports.find((item) => item.id === this.#connectedPortId);
			await entry?.port.close();
		} catch (error) {
			this.#errorMessage =
				error instanceof Error ? error.message : 'Could not close the serial port.';
		}
		this.#connectedPortId = null;
		this.#pinStatus = 'idle';
		this.#connectionState = 'idle';
	}

	clearError(): void {
		this.#errorMessage = null;
	}

	setGasThreshold(value: number): void {
		this.#gasThreshold = value;
	}

	setSoilThreshold(value: number): void {
		this.#soilThreshold = value;
	}

	setBuzzerActive(value: boolean): void {
		this.#buzzerActive = value;
	}

	setBrowserAudioEnabled(value: boolean): void {
		this.#browserAudioEnabled = value;
	}

	setAlertPattern(value: AlertPattern): void {
		this.#alertPattern = value;
	}

	startDeviceBuzzer(pattern: AlertPattern): void {
		this.#deviceBuzzer.start(pattern);
	}

	stopDeviceBuzzer(): void {
		this.#deviceBuzzer.stop();
	}

	pulseDeviceBuzzer(durationSeconds?: number): void {
		this.#deviceBuzzer.pulse(durationSeconds);
	}

	sendPin(pin: number): void {
		if (!Number.isSafeInteger(pin)) return;
		this.#pinStatus = 'pending';
		this.#queueCommand({ PIN: pin });
	}

	setGasRuleEnabled(value: boolean): void {
		this.#gasRuleEnabled = value;
	}

	setSoilRuleEnabled(value: boolean): void {
		this.#soilRuleEnabled = value;
	}

	setChartInterval(value: ChartInterval): void {
		this.#chartInterval = value;
	}

	#queueCommand(command: DeviceCommand): void {
		this.#writeQueue = this.#writeQueue
			.then(async () => {
				const writer = this.#writer;
				if (!writer) return;
				await writer.write(TEXT_ENCODER.encode(`${JSON.stringify(command)}\n`));
			})
			.catch((error) => {
				this.#errorMessage =
					error instanceof Error ? error.message : 'Could not send a command to the device.';
			});
	}

	#releaseWriter(): void {
		const writer = this.#writer;
		this.#writer = undefined;
		try {
			writer?.releaseLock();
		} catch {
			// The stream is already closed or errored.
		}
	}

	#createEntry(port: SerialPort): PortEntry {
		this.#portSequence += 1;
		const info = port.getInfo();
		return {
			id: `serial-port-${this.#portSequence}`,
			name: `Device ${this.#portSequence}`,
			port,
			info,
			chip: chipLabel(info),
			vidPid: formatVidPid(info)
		};
	}

	#storePacket(packet: unknown): void {
		if (isPinStatusPacket(packet)) {
			this.#pinStatus = packet.PIN_STATUS === 'AUTHORISED' ? 'authorised' : 'unauthorised';
			return;
		}

		if (!isSensorPacket(packet)) {
			console.warn('Ignored sensor packet with unexpected shape:', packet);
			return;
		}

		const reading: SensorReading = {
			gasPpm: packet.mq2,
			humidity: packet.rh,
			temperature: packet.temp,
			soilMoisture: packet.soil_moisture,
			dewPoint: calculateDewPoint(packet.temp, packet.rh),
			vpd: calculateVpd(packet.temp, packet.rh),
			feelsLike: calculateFeelsLike(packet.temp, packet.rh),
			receivedAt: Date.now()
		};

		this.#latestReading = reading;
		this.#readings = [...this.#readings, reading].slice(-MAX_READINGS);
		this.#updateRollups(reading);
	}

	#getAutoChartInterval(): RollupIntervalSeconds {
		return this.#rollups[1].length < CHART_POINTS || this.#rollups[60].length === 0
			? 1
			: this.#rollups[60].length < CHART_POINTS
				? 60
				: this.#rollups[300].length < CHART_POINTS
					? 300
					: 600;
	}

	#updateRollups(reading: SensorReading): void {
		for (const intervalSeconds of ROLLUP_INTERVALS) {
			this.#updateRollupInterval(intervalSeconds, reading);
		}
	}

	#updateRollupInterval(intervalSeconds: RollupIntervalSeconds, reading: SensorReading): void {
		const intervalMs = intervalSeconds * MS_PER_SECOND;
		const bucketStart = Math.floor(reading.receivedAt / intervalMs) * intervalMs;
		const accumulator = this.#rollupAccumulators[intervalSeconds];

		if (accumulator === null) {
			this.#rollupAccumulators[intervalSeconds] = this.#createRollupAccumulator(
				bucketStart,
				reading
			);
			return;
		}

		if (bucketStart === accumulator.bucketStart) {
			accumulator.gasPpm.push(reading.gasPpm);
			accumulator.humidity.push(reading.humidity);
			accumulator.temperature.push(reading.temperature);
			accumulator.soilMoisture.push(reading.soilMoisture);
			return;
		}

		if (bucketStart < accumulator.bucketStart) return;

		this.#finalizeRollup(intervalSeconds, accumulator);
		this.#rollupAccumulators[intervalSeconds] = this.#createRollupAccumulator(bucketStart, reading);
	}

	#createRollupAccumulator(bucketStart: number, reading: SensorReading): RollupAccumulator {
		return {
			bucketStart,
			gasPpm: [reading.gasPpm],
			humidity: [reading.humidity],
			temperature: [reading.temperature],
			soilMoisture: [reading.soilMoisture]
		};
	}

	#finalizeRollup(intervalSeconds: RollupIntervalSeconds, accumulator: RollupAccumulator): void {
		const temperature = median(accumulator.temperature);
		const humidity = median(accumulator.humidity);
		const rollup: ReadingRollup = {
			intervalSeconds,
			bucketStart: accumulator.bucketStart,
			bucketEnd: accumulator.bucketStart + intervalSeconds * MS_PER_SECOND,
			count: accumulator.temperature.length,
			gasPpm: median(accumulator.gasPpm),
			humidity,
			temperature,
			soilMoisture: median(accumulator.soilMoisture),
			dewPoint: calculateDewPoint(temperature, humidity),
			vpd: calculateVpd(temperature, humidity),
			feelsLike: calculateFeelsLike(temperature, humidity)
		};
		this.#rollups = {
			...this.#rollups,
			[intervalSeconds]: [...this.#rollups[intervalSeconds], rollup].slice(-ROLLUP_RETENTION)
		};
	}
}

export const globalManager = new GlobalManager();
