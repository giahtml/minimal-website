/**
 * Web Worker for audio processing operations
 *
 * This worker handles CPU-intensive audio operations off the main thread:
 * - Offline audio processing with pitch shifting and time stretching
 * - Audio file loading and decoding
 * - Waveform generation for visualization
 * - Audio analysis
 *
 * All operations use Transferable objects where possible for efficient
 * data transfer between threads.
 */
import { serializeAudioBuffer, deserializeAudioBuffer, getTransferables, downsampleAudioBuffer, validateAudioBuffer, } from './utils';
// Worker state
let isTerminated = false;
/**
 * Send a response message back to the main thread
 */
function sendResponse(response, transferables) {
    if (isTerminated)
        return;
    if (transferables && transferables.length > 0) {
        self.postMessage(response, { transfer: transferables });
    }
    else {
        self.postMessage(response);
    }
}
/**
 * Send an error response
 */
function sendError(id, error) {
    const message = error instanceof Error ? error.message : error;
    const stack = error instanceof Error ? error.stack : undefined;
    sendResponse({
        type: 'error',
        id,
        message,
        stack,
    });
}
/**
 * Send a progress update
 */
function sendProgress(id, progress, message) {
    sendResponse({
        type: 'progress',
        id,
        progress: Math.max(0, Math.min(1, progress)),
        message,
    });
}
/**
 * Process audio with pitch shifting and time stretching
 *
 * NOTE: This function requires OfflineAudioContext which is NOT available in Web Workers.
 * Use OfflineProcessor.processWithContext() in the main thread instead.
 */
async function processAudio(request) {
    const { id } = request;
    // OfflineAudioContext is not available in Web Workers
    sendError(id, new Error('OfflineAudioContext is not available in Web Workers. ' +
        'Audio processing with AudioWorklet must be done in the main thread. ' +
        'Use OfflineProcessor.processWithContext(audioBuffer, audioContext, params) instead.'));
    return;
    /* Original implementation commented out - requires OfflineAudioContext
    try {
      const { id, audioData, params, config } = request;
  
      // Validate parameters
      validatePitch(params.pitch);
      validateSpeed(params.speed);
      if (params.mix !== undefined) {
        validateMix(params.mix);
      }
  
      sendProgress(id, 0.1, 'Creating offline audio context');
  
      // Deserialize the audio buffer
      const inputBuffer = deserializeAudioBuffer(audioData);
      validateAudioBuffer(inputBuffer);
  
      // Calculate output duration based on speed
      const outputDuration = inputBuffer.duration / params.speed;
      const outputLength = Math.ceil(outputDuration * inputBuffer.sampleRate);
  
      // Create offline context for processing
      const offlineContext = new OfflineAudioContext(
        inputBuffer.numberOfChannels,
        outputLength,
        inputBuffer.sampleRate
      );
  
      sendProgress(id, 0.2, 'Loading AudioWorklet module');
  
      // Load the AudioWorklet processor
      const workletPath = config.workletPath || '/bungee-processor.js';
      await offlineContext.audioWorklet.addModule(workletPath);
  
      sendProgress(id, 0.3, 'Creating pitch shift node');
  
      // Create the worklet node
      const pitchShiftNode = new AudioWorkletNode(offlineContext, 'bungee-processor', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        channelCount: inputBuffer.numberOfChannels,
        channelCountMode: 'explicit',
        channelInterpretation: 'speakers',
        processorOptions: {
          wasmPath: config.wasmPath || '/bungee-wasm.js',
          wasmBinaryPath: config.wasmBinaryPath || '/bungee-wasm.wasm',
        },
      });
  
      // Wait for the processor to initialize
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Timeout waiting for processor initialization'));
        }, 10000);
  
        pitchShiftNode.port.onmessage = (event) => {
          if (event.data.type === 'initialized') {
            clearTimeout(timeout);
            resolve();
          } else if (event.data.type === 'error') {
            clearTimeout(timeout);
            reject(new Error(event.data.message));
          }
        };
      });
  
      sendProgress(id, 0.4, 'Configuring parameters');
  
      // Set parameters
      pitchShiftNode.port.postMessage({ type: 'setPitch', value: params.pitch });
      pitchShiftNode.port.postMessage({ type: 'setSpeed', value: params.speed });
      pitchShiftNode.port.postMessage({ type: 'setMix', value: params.mix ?? 1.0 });
  
      sendProgress(id, 0.5, 'Setting up audio graph');
  
      // Create source node
      const source = offlineContext.createBufferSource();
      source.buffer = inputBuffer;
  
      // Connect: source → pitch shift → destination
      source.connect(pitchShiftNode);
      pitchShiftNode.connect(offlineContext.destination);
  
      sendProgress(id, 0.6, 'Starting offline rendering');
  
      // Start processing
      source.start(0);
  
      // Render the audio
      const renderedBuffer = await offlineContext.startRendering();
  
      sendProgress(id, 0.9, 'Serializing output');
  
      // Serialize the result
      const outputData = serializeAudioBuffer(renderedBuffer);
      const transferables = getTransferables(outputData);
  
      sendProgress(id, 1.0, 'Complete');
  
      // Send success response
      sendResponse(
        {
          type: 'success',
          id,
          operation: 'process',
          audioData: outputData,
        },
        transferables
      );
    } catch (error) {
      sendError(request.id, error as Error);
    }
    */
}
/**
 * Load and decode an audio file from a URL
 */
async function loadAudio(request) {
    try {
        const { id, url } = request;
        sendProgress(id, 0.1, 'Fetching audio file');
        // Fetch the audio file
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch audio: ${response.status} ${response.statusText}`);
        }
        const contentLength = response.headers.get('content-length');
        const total = contentLength ? parseInt(contentLength, 10) : 0;
        sendProgress(id, 0.2, 'Downloading audio data');
        // Read the response body with progress tracking
        const reader = response.body?.getReader();
        if (!reader) {
            throw new Error('Response body is not readable');
        }
        const chunks = [];
        let receivedLength = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done)
                break;
            chunks.push(value);
            receivedLength += value.length;
            if (total > 0) {
                const progress = 0.2 + (receivedLength / total) * 0.3; // 20% to 50%
                sendProgress(id, progress, `Downloaded ${receivedLength} / ${total} bytes`);
            }
        }
        // Combine chunks into a single ArrayBuffer
        const arrayBuffer = new Uint8Array(receivedLength);
        let position = 0;
        for (const chunk of chunks) {
            arrayBuffer.set(chunk, position);
            position += chunk.length;
        }
        sendProgress(id, 0.6, 'Decoding audio data');
        // Decode the audio data
        const audioBuffer = await decodeAudioData(arrayBuffer.buffer);
        sendProgress(id, 0.9, 'Serializing audio buffer');
        // Serialize and send
        const outputData = serializeAudioBuffer(audioBuffer);
        const transferables = getTransferables(outputData);
        sendProgress(id, 1.0, 'Complete');
        sendResponse({
            type: 'success',
            id,
            operation: 'load',
            audioData: outputData,
        }, transferables);
    }
    catch (error) {
        sendError(request.id, error);
    }
}
/**
 * Decode raw audio data (ArrayBuffer) to AudioBuffer
 */
async function decodeAudio(request) {
    try {
        const { id, audioData } = request;
        sendProgress(id, 0.2, 'Decoding audio data');
        const audioBuffer = await decodeAudioData(audioData);
        sendProgress(id, 0.8, 'Serializing audio buffer');
        const outputData = serializeAudioBuffer(audioBuffer);
        const transferables = getTransferables(outputData);
        sendProgress(id, 1.0, 'Complete');
        sendResponse({
            type: 'success',
            id,
            operation: 'decode',
            audioData: outputData,
        }, transferables);
    }
    catch (error) {
        sendError(request.id, error);
    }
}
/**
 * Helper function to decode audio data
 *
 * NOTE: OfflineAudioContext is NOT available in Web Workers.
 * This function will throw an error. Audio decoding must be done in the main thread.
 *
 * Use AudioFileLoader or AudioContext.decodeAudioData() in the main thread instead.
 */
async function decodeAudioData(arrayBuffer) {
    throw new Error('OfflineAudioContext is not available in Web Workers. ' +
        'Audio decoding must be done in the main thread using AudioContext.decodeAudioData(). ' +
        'Consider using AudioFileLoader with decodeWithContext() instead.');
}
/**
 * Generate waveform visualization data
 */
async function generateWaveform(request) {
    try {
        const { id, audioData, options } = request;
        sendProgress(id, 0.2, 'Deserializing audio buffer');
        const audioBuffer = deserializeAudioBuffer(audioData);
        validateAudioBuffer(audioBuffer);
        sendProgress(id, 0.4, 'Generating waveform');
        const samples = options?.samples ?? 1000;
        const channel = options?.channel ?? 0;
        const useRMS = options?.useRMS ?? false;
        const waveformData = downsampleAudioBuffer(audioBuffer, samples, channel, useRMS);
        sendProgress(id, 1.0, 'Complete');
        // Transfer the waveform data
        sendResponse({
            type: 'success',
            id,
            operation: 'waveform',
            waveformData,
            sampleRate: audioBuffer.sampleRate,
            duration: audioBuffer.duration,
        }, [waveformData.buffer]);
    }
    catch (error) {
        sendError(request.id, error);
    }
}
/**
 * Analyze audio buffer (frequency/spectral analysis)
 *
 * NOTE: This function requires OfflineAudioContext which is NOT available in Web Workers.
 * Perform audio analysis in the main thread instead.
 */
async function analyzeAudio(request) {
    const { id } = request;
    // OfflineAudioContext is not available in Web Workers
    sendError(id, new Error('OfflineAudioContext is not available in Web Workers. ' +
        'Audio analysis must be done in the main thread using AudioContext and AnalyserNode.'));
    return;
    /* Original implementation commented out - requires OfflineAudioContext
    try {
      const { id, audioData, options } = request;
  
      sendProgress(id, 0.2, 'Deserializing audio buffer');
  
      const audioBuffer = deserializeAudioBuffer(audioData);
      validateAudioBuffer(audioBuffer);
  
      sendProgress(id, 0.4, 'Performing FFT analysis');
  
      const fftSize = options?.fftSize ?? 2048;
  
      // Create offline context for analysis
      const offlineContext = new OfflineAudioContext(
        1,
        audioBuffer.length,
        audioBuffer.sampleRate
      );
  
      // Create analyser node
      const analyser = offlineContext.createAnalyser();
      analyser.fftSize = fftSize;
  
      // Create source
      const source = offlineContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(analyser);
      analyser.connect(offlineContext.destination);
  
      // Get frequency and time domain data
      const frequencyData = new Float32Array(analyser.frequencyBinCount);
      const waveformData = new Float32Array(analyser.fftSize);
  
      analyser.getFloatFrequencyData(frequencyData);
      analyser.getFloatTimeDomainData(waveformData);
  
      sendProgress(id, 1.0, 'Complete');
  
      sendResponse(
        {
          type: 'success',
          id,
          operation: 'analyze',
          frequencyData,
          waveformData,
        },
        [frequencyData.buffer, waveformData.buffer]
      );
    } catch (error) {
      sendError(request.id, error as Error);
    }
    */
}
/**
 * Handle incoming messages from the main thread
 */
self.onmessage = async (event) => {
    const request = event.data;
    if (isTerminated) {
        sendError(request.id, 'Worker has been terminated');
        return;
    }
    try {
        switch (request.type) {
            case 'process':
                await processAudio(request);
                break;
            case 'load':
                await loadAudio(request);
                break;
            case 'decode':
                await decodeAudio(request);
                break;
            case 'waveform':
                await generateWaveform(request);
                break;
            case 'analyze':
                await analyzeAudio(request);
                break;
            case 'terminate':
                isTerminated = true;
                self.close();
                break;
            default:
                // TypeScript exhaustiveness check - this should never happen
                const unknownRequest = request;
                sendError(unknownRequest.id || 'unknown', `Unknown request type: ${unknownRequest.type}`);
        }
    }
    catch (error) {
        sendError(request.id, error);
    }
};
// Send ready message when worker loads
sendResponse({ type: 'ready' });
