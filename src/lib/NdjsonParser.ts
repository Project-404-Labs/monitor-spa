export type NdjsonParserOptions<T> = {
	onData: (data: T) => void;
	onParseError?: (rawLine: string, error: unknown) => void;
	onStreamError?: (error: unknown) => void;
};

// I copy-pasted this from AI, so don't fucking ask me how it works. Alright?

export class NdjsonParser<T = unknown> {
	private reader: ReadableStreamDefaultReader<string> | null = null;
	private streamClosed: Promise<void> | null = null;
	private buffer = '';

	async start(
		readable: ReadableStream<BufferSource>,
		options: NdjsonParserOptions<T>
	): Promise<void> {
		const textDecoder = new TextDecoderStream();
		this.streamClosed = readable.pipeTo(textDecoder.writable);
		this.reader = textDecoder.readable.getReader();
		this.buffer = '';

		try {
			while (true) {
				const { value, done } = await this.reader.read();
				if (done) break;
				if (value) {
					this.processChunk(value, options);
				}
			}
		} catch (error) {
			// Ignore The Damn Errors
			const isExpectedClose =
				error instanceof DOMException &&
				(error.name === 'AbortError' || error.name === 'NetworkError');

			if (!isExpectedClose) {
				options.onStreamError?.(error);
			}
		} finally {
			this.reader?.releaseLock();
			this.reader = null;
			await this.streamClosed?.catch(() => {});
			this.streamClosed = null;
		}
	}

	async stop(): Promise<void> {
		if (this.reader) {
			await this.reader.cancel().catch(() => {});
		}
		await this.streamClosed?.catch(() => {});
		this.reader = null;
		this.streamClosed = null;
		this.buffer = '';
	}

	private processChunk(chunk: string, options: NdjsonParserOptions<T>): void {
		this.buffer += chunk;
		const lines = this.buffer.split(/\r?\n/);

		// Keep the last element in the buffer if it is a incomplete line.
		this.buffer = lines.pop() ?? '';

		for (const line of lines) {
			const trimmed = line.trim();
			if (!trimmed) continue;

			try {
				const parsed = JSON.parse(trimmed) as T;
				options.onData(parsed);
			} catch (error) {
				options.onParseError?.(trimmed, error);
			}
		}
	}
}
