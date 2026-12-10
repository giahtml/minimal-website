/**
 * Web Worker utilities for bungee-pitch-shift
 *
 * This module provides Web Worker-based utilities for CPU-intensive audio
 * operations that would otherwise block the main thread:
 *
 * - **OfflineProcessor**: Process entire audio files with pitch shifting offline
 * - **AudioFileLoader**: Load and decode audio files in a worker
 * - **WaveformGenerator**: Generate waveform visualization data
 *
 * All operations use Transferable objects for efficient data transfer between
 * threads, preventing unnecessary memory copying.
 *
 * @module worker
 *
 * @example
 * ```typescript
 * import { OfflineProcessor, AudioFileLoader, WaveformGenerator } from 'bungee-pitch-shift/worker';
 *
 * // Process audio offline
 * const processor = new OfflineProcessor();
 * const processed = await processor.process(audioBuffer, {
 *   pitch: 5,
 *   speed: 1.2
 * });
 *
 * // Load audio files
 * const loader = new AudioFileLoader();
 * const audioBuffer = await loader.load('audio.mp3');
 *
 * // Generate waveforms
 * const generator = new WaveformGenerator();
 * const waveform = await generator.generate(audioBuffer, {
 *   samples: 1000
 * });
 * ```
 */
// ============================================================================
// Main Classes
// ============================================================================
export { OfflineProcessor } from './OfflineProcessor';
export { AudioFileLoader } from './AudioFileLoader';
export { WaveformGenerator } from './WaveformGenerator';
// ============================================================================
// Type Guards
// ============================================================================
export { isSuccessResponse, isErrorResponse, isProgressResponse, isReadyResponse, } from './types';
// ============================================================================
// Utilities
// ============================================================================
export { serializeAudioBuffer, deserializeAudioBuffer, getTransferables, generateId, downsampleAudioBuffer, validateAudioBuffer, validatePitch, validateSpeed, validateMix, calculateOutputLength, formatBytes, formatDuration, delay, timeout, withTimeout, } from './utils';
