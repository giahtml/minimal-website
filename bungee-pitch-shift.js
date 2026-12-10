/**
 * BungeePitchShift - High-quality pitch shifting and time stretching for Web Audio API
 *
 * Provides professional-grade pitch shifting and time stretching using the Bungee
 * phase vocoder algorithm compiled to WebAssembly. Runs in an AudioWorklet for
 * low-latency, glitch-free processing in the audio thread.
 *
 * ## Features
 * - Independent pitch shifting (±2 octaves) and time stretching (0.25x-4x)
 * - Low latency (~40ms algorithmic delay)
 * - High audio quality using phase vocoder technology
 * - Real-time parameter updates without audio discontinuities
 * - Efficient WebAssembly implementation
 * - Built-in dry/wet mixing
 *
 * ## Usage Pattern
 * 1. Create instance with {@link BungeePitchShift.create}
 * 2. Connect to Web Audio graph via {@link node} property
 * 3. Control parameters with {@link setPitch}, {@link setSpeed}, {@link setMix}
 * 4. Clean up with {@link dispose} when done
 *
 * @example
 * Basic usage:
 * ```typescript
 * const audioContext = new AudioContext();
 * const pitchShift = await BungeePitchShift.create(audioContext, {
 *   workletPath: '/bungee-processor.js'
 * });
 *
 * // Connect to audio graph
 * sourceNode.connect(pitchShift.node);
 * pitchShift.connect(audioContext.destination);
 *
 * // Control parameters
 * pitchShift.setPitch(5);    // +5 semitones (perfect fourth up)
 * pitchShift.setSpeed(1.2);  // 20% faster
 * pitchShift.setMix(0.8);    // 80% wet, 20% dry
 *
 * // Cleanup when done
 * pitchShift.dispose();
 * ```
 *
 * @example
 * Listening to events:
 * ```typescript
 * pitchShift.addEventListener((event) => {
 *   if (event.type === 'initialized') {
 *     console.log(`Bungee v${event.info.version} ready`);
 *     console.log(`Latency: ${event.info.latency} samples`);
 *   } else if (event.type === 'error') {
 *     console.error('Pitch shift error:', event.message);
 *   }
 * });
 * ```
 */
export class BungeePitchShift {
    /**
     * Private constructor - use BungeePitchShift.create() instead
     */
    constructor(audioContext, config) {
        this._node = null;
        this._initialized = false;
        this._info = {};
        this._eventListeners = new Set();
        this._audioContext = audioContext;
        this._config = {
            workletPath: config.workletPath ?? '/bungee-processor-bundled.js',
            // wasmPath and wasmBinaryPath are deprecated - WASM is embedded in the bundled file
            wasmPath: config.wasmPath ?? '/bungee-wasm.js', // Kept for backward compatibility
            wasmBinaryPath: config.wasmBinaryPath ?? '/bungee-wasm.wasm', // Kept for backward compatibility
            initialPitch: config.initialPitch ?? 0,
            initialSpeed: config.initialSpeed ?? 1.0,
            initialMix: config.initialMix ?? 1.0,
        };
        this._params = {
            pitchSemitones: this._config.initialPitch,
            speed: this._config.initialSpeed,
            mix: this._config.initialMix,
        };
    }
    /**
     * Create and initialize a new BungeePitchShift instance
     *
     * This is the main entry point for creating a pitch shifter. The method is
     * asynchronous because it loads the AudioWorklet processor and WASM module.
     *
     * @param audioContext - Web Audio API AudioContext (must be in 'running' state)
     * @param config - Configuration options for paths and initial parameters
     * @returns Promise that resolves to initialized BungeePitchShift instance
     *
     * @throws {Error} If AudioWorklet module fails to load (check workletPath)
     * @throws {Error} If WASM module fails to load (check wasmPath/wasmBinaryPath)
     * @throws {DOMException} If AudioContext is in 'closed' state
     *
     * @example
     * Basic creation with defaults:
     * ```typescript
     * const audioContext = new AudioContext();
     * await audioContext.resume(); // Ensure context is running
     *
     * const pitchShift = await BungeePitchShift.create(audioContext);
     * ```
     *
     * @example
     * Custom configuration:
     * ```typescript
     * const pitchShift = await BungeePitchShift.create(audioContext, {
     *   workletPath: '/audio-worklets/bungee-processor.js',
     *   wasmPath: 'https://cdn.example.com/bungee-wasm.js',
     *   initialPitch: 2,    // Start with +2 semitones
     *   initialSpeed: 1.0,  // Normal speed
     *   initialMix: 0.7     // 70% wet
     * });
     * ```
     *
     * @example
     * Error handling:
     * ```typescript
     * try {
     *   const pitchShift = await BungeePitchShift.create(audioContext);
     * } catch (error) {
     *   console.error('Failed to initialize pitch shifter:', error);
     *   // Handle error - maybe show user a message or fall back to no processing
     * }
     * ```
     */
    static async create(audioContext, config = {}) {
        const instance = new BungeePitchShift(audioContext, config);
        await instance._initialize();
        return instance;
    }
    /**
     * Initialize the AudioWorklet
     */
    async _initialize() {
        try {
            // Add the AudioWorklet module (bundled processor with embedded WASM)
            // The WASM binary is already embedded in the bundled file via Emscripten's SINGLE_FILE=1
            // so we don't need to load or pass it separately
            await this._audioContext.audioWorklet.addModule(this._config.workletPath);
            // Create the worklet node
            this._node = new AudioWorkletNode(this._audioContext, 'bungee-processor', {
                numberOfInputs: 1,
                numberOfOutputs: 1,
                channelCount: 2,
                channelCountMode: 'explicit',
                channelInterpretation: 'speakers',
            });
            // Handle messages from the worklet
            this._node.port.onmessage = (event) => {
                this._handleWorkletMessage(event.data);
            };
            // Set initial parameters
            this._sendMessage('setPitch', this._params.pitchSemitones);
            this._sendMessage('setSpeed', this._params.speed);
            this._sendMessage('setMix', this._params.mix);
            // Request info
            this._sendMessage('getInfo');
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            this._emitEvent({ type: 'error', message: `Failed to initialize: ${message}` });
            throw error;
        }
    }
    /**
     * Handle messages from the AudioWorklet processor
     */
    _handleWorkletMessage(data) {
        const { type, ...rest } = data;
        switch (type) {
            case 'initialized':
                this._initialized = true;
                this._info = {
                    version: rest.version,
                    edition: rest.edition,
                };
                this._emitEvent({ type: 'initialized', info: this._info });
                break;
            case 'info':
                this._info = {
                    version: rest.version,
                    edition: rest.edition,
                    latency: rest.latency,
                };
                this._emitEvent({ type: 'info', info: this._info });
                break;
            case 'error':
                this._emitEvent({ type: 'error', message: rest.message });
                break;
            default:
                console.warn('[BungeePitchShift] Unknown message type:', type);
        }
    }
    /**
     * Send a message to the AudioWorklet processor
     */
    _sendMessage(type, value) {
        if (!this._node) {
            console.warn('[BungeePitchShift] Cannot send message: node not initialized');
            return;
        }
        this._node.port.postMessage({ type, value });
    }
    /**
     * Emit an event to all listeners
     */
    _emitEvent(event) {
        this._eventListeners.forEach((listener) => listener(event));
    }
    /**
     * Get the AudioWorkletNode for connecting to the audio graph
     *
     * This node can be connected like any other Web Audio API node.
     * Connect audio sources to this node's input, and connect this node's
     * output to your destination or other effects.
     *
     * @returns The underlying AudioWorkletNode
     *
     * @throws {Error} If accessed before initialization completes
     *
     * @example
     * ```typescript
     * const pitchShift = await BungeePitchShift.create(audioContext);
     *
     * // Connect source -> pitch shifter -> destination
     * sourceNode.connect(pitchShift.node);
     * pitchShift.node.connect(audioContext.destination);
     *
     * // Or use the convenience method:
     * sourceNode.connect(pitchShift.node);
     * pitchShift.connect(audioContext.destination);
     * ```
     */
    get node() {
        if (!this._node) {
            throw new Error('BungeePitchShift not initialized');
        }
        return this._node;
    }
    /**
     * Check if the pitch shifter is initialized
     */
    get initialized() {
        return this._initialized;
    }
    /**
     * Get current parameters
     */
    get params() {
        return { ...this._params };
    }
    /**
     * Get Bungee library information
     */
    get info() {
        return { ...this._info };
    }
    /**
     * Set pitch shift in semitones
     *
     * @param semitones - Pitch shift (-12 to +12 typical range)
     *
     * @example
     * ```typescript
     * pitchShift.setPitch(5); // +5 semitones (perfect fourth up)
     * pitchShift.setPitch(-12); // -12 semitones (one octave down)
     * ```
     */
    setPitch(semitones) {
        this._params.pitchSemitones = semitones;
        this._sendMessage('setPitch', semitones);
    }
    /**
     * Set playback speed
     *
     * @param speed - Playback speed (0.5 to 2.0 typical range)
     *
     * @example
     * ```typescript
     * pitchShift.setSpeed(1.5); // 50% faster
     * pitchShift.setSpeed(0.75); // 25% slower
     * ```
     */
    setSpeed(speed) {
        this._params.speed = speed;
        this._sendMessage('setSpeed', speed);
    }
    /**
     * Set wet/dry mix
     *
     * @param mix - Mix amount (0 = dry, 1 = wet)
     *
     * @example
     * ```typescript
     * pitchShift.setMix(1.0); // 100% wet (fully processed)
     * pitchShift.setMix(0.5); // 50/50 mix
     * pitchShift.setMix(0.0); // 100% dry (bypass)
     * ```
     */
    setMix(mix) {
        this._params.mix = mix;
        this._sendMessage('setMix', mix);
    }
    /**
     * Reset the internal state (useful for seeking in audio playback)
     *
     * @example
     * ```typescript
     * // When seeking to a new position:
     * pitchShift.reset();
     * ```
     */
    reset() {
        this._sendMessage('reset');
    }
    /**
     * Connect the pitch shifter to another audio node
     *
     * @param destination - Audio node to connect to
     *
     * @example
     * ```typescript
     * pitchShift.connect(audioContext.destination);
     * pitchShift.connect(reverbNode);
     * ```
     */
    connect(destination) {
        this.node.connect(destination);
    }
    /**
     * Disconnect from all connected nodes, or from a specific node
     *
     * @param destination - Optional specific node to disconnect from
     */
    disconnect(destination) {
        if (destination) {
            this.node.disconnect(destination);
        }
        else {
            this.node.disconnect();
        }
    }
    /**
     * Add an event listener
     *
     * @param listener - Callback function to handle events
     *
     * @example
     * ```typescript
     * pitchShift.addEventListener((event) => {
     *   if (event.type === 'initialized') {
     *     console.log('Bungee version:', event.info.version);
     *   }
     * });
     * ```
     */
    addEventListener(listener) {
        this._eventListeners.add(listener);
    }
    /**
     * Remove an event listener
     *
     * @param listener - Callback function to remove
     */
    removeEventListener(listener) {
        this._eventListeners.delete(listener);
    }
    /**
     * Dispose and clean up resources
     *
     * Call this when you're done using the pitch shifter.
     *
     * @example
     * ```typescript
     * pitchShift.dispose();
     * ```
     */
    dispose() {
        if (this._node) {
            this._node.disconnect();
            this._node = null;
        }
        this._eventListeners.clear();
        this._initialized = false;
    }
}
