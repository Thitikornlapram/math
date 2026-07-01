/**
 * Minimal ambient type declarations for the MediaPipe Hands / Camera Utils
 * libraries, which are loaded from CDN <script> tags in `index.html` (NOT
 * via npm — see project rules). These cover only the subset of the API
 * surface this app actually consumes; they are hand-written (no official
 * types are installed) and attach to the corresponding CDN global objects
 * (`window.Hands`, `window.Camera`, etc.) via narrow casts at the call site.
 *
 * This file is a normal (non-ambient-global) module — types are imported
 * explicitly wherever needed, e.g. `import type { HandsConstructor } from
 * '@/types/mediapipe'`.
 */

/** A single normalized hand landmark, in the 0..1 range relative to the
 * image the model was fed (NOT screen pixels — callers must scale). */
export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

/** The 21 landmarks of one detected hand, in MediaPipe's fixed index order
 * (index 8 = index-finger tip). */
export type NormalizedLandmarkList = NormalizedLandmark[];

export interface HandsResults {
  image: CanvasImageSource;
  multiHandLandmarks?: NormalizedLandmarkList[];
  multiHandedness?: { index: number; score: number; label: string }[];
}

export interface HandsOptions {
  maxNumHands?: number;
  modelComplexity?: 0 | 1;
  minDetectionConfidence?: number;
  minTrackingConfidence?: number;
  selfieMode?: boolean;
}

export interface HandsConfig {
  /** Resolves the URL MediaPipe should fetch a given internal asset from
   * (wasm/model files) — must point at the same CDN version as the
   * `<script>` tag in `index.html`. */
  locateFile: (file: string) => string;
}

/** Instance API surface of `new Hands(...)` (from `hands.js`). */
export interface HandsInstance {
  setOptions(options: HandsOptions): void;
  onResults(callback: (results: HandsResults) => void): void;
  send(input: { image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement }): Promise<void>;
  close(): void;
}

export interface HandsConstructor {
  new (config: HandsConfig): HandsInstance;
}

/** Options accepted by `camera_utils`' `Camera` helper class. Declared for
 * completeness even though this app drives frames via a manual
 * requestAnimationFrame loop instead (see useHandDetection.ts) to avoid
 * a second `getUserMedia` acquisition. */
export interface CameraUtilsOptions {
  onFrame: () => Promise<void>;
  width?: number;
  height?: number;
  facingMode?: string;
}

export interface CameraUtilsInstance {
  start(): Promise<void>;
  stop(): void;
}

export interface CameraUtilsConstructor {
  new (videoElement: HTMLVideoElement, options: CameraUtilsOptions): CameraUtilsInstance;
}
