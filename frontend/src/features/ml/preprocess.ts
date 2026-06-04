/**
 * Tensor preprocessing helpers shared by the enrollment and verification
 * pipelines. All functions are worklets so they can run inside the VisionCamera
 * frame processor.
 *
 * The vision-camera-resize-plugin emits interleaved HWC data (R,G,B,R,G,B,...),
 * but EdgeFace ([1,3,112,112]) and SilentFace ([1,3,80,80]) are channels-first
 * (NCHW). These helpers transpose HWC -> CHW and apply the per-model
 * normalization, returning a flat Float32Array ready for `runSync`.
 */

/**
 * Transpose an interleaved HWC RGB float buffer (values in [0,1]) to a flat
 * CHW Float32Array. When `signed` is true the values are rescaled from [0,1]
 * to [-1,1] (mean=0.5, std=0.5) — EdgeFace's expected input normalization.
 */
export function hwcToChw(
  src: Float32Array | number[],
  size: number,
  signed: boolean
): Float32Array {
  'worklet';
  const area = size * size;
  const out = new Float32Array(3 * area);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const srcIdx = (y * size + x) * 3;
      const planeIdx = y * size + x;
      let r = src[srcIdx];
      let g = src[srcIdx + 1];
      let b = src[srcIdx + 2];
      if (signed) {
        r = r * 2 - 1;
        g = g * 2 - 1;
        b = b * 2 - 1;
      }
      out[planeIdx] = r;
      out[area + planeIdx] = g;
      out[2 * area + planeIdx] = b;
    }
  }
  return out;
}

/**
 * Rotate a square HWC buffer 90° clockwise, keeping HWC layout. Optionally
 * rescales [0,1] -> [-1,1]. Used to make landscape camera frames upright for
 * BlazeFace (which takes NHWC input). The camera frame buffer is landscape
 * even when the device is portrait, and the resize plugin's `rotation` option
 * is a no-op on this platform, so we rotate the pixels ourselves.
 */
export function rotateSquareCwHwc(
  src: Float32Array | number[],
  size: number,
  signed: boolean
): Float32Array {
  'worklet';
  const out = new Float32Array(size * size * 3);
  for (let yo = 0; yo < size; yo++) {
    for (let xo = 0; xo < size; xo++) {
      const xi = yo;
      const yi = size - 1 - xo;
      const s = (yi * size + xi) * 3;
      const d = (yo * size + xo) * 3;
      let a = src[s], b = src[s + 1], c = src[s + 2];
      if (signed) { a = a * 2 - 1; b = b * 2 - 1; c = c * 2 - 1; }
      out[d] = a; out[d + 1] = b; out[d + 2] = c;
    }
  }
  return out;
}

/**
 * Rotate a square HWC buffer 90° clockwise AND transpose to CHW (channels-first)
 * in one pass. Optionally rescales [0,1] -> [-1,1]. Used for EdgeFace and
 * SilentFace, which take NCHW input and need upright faces.
 */
export function rotateSquareCwChw(
  src: Float32Array | number[],
  size: number,
  signed: boolean
): Float32Array {
  'worklet';
  const area = size * size;
  const out = new Float32Array(3 * area);
  for (let yo = 0; yo < size; yo++) {
    for (let xo = 0; xo < size; xo++) {
      const xi = yo;
      const yi = size - 1 - xo;
      const s = (yi * size + xi) * 3;
      const plane = yo * size + xo;
      let a = src[s], b = src[s + 1], c = src[s + 2];
      if (signed) { a = a * 2 - 1; b = b * 2 - 1; c = c * 2 - 1; }
      out[plane] = a;
      out[area + plane] = b;
      out[2 * area + plane] = c;
    }
  }
  return out;
}

/**
 * Numerically stable 3-class softmax. SilentFace outputs raw logits [fake_a,
 * real, fake_b]; index 1 is the "real / live" class.
 */
export function softmax3(logits: Float32Array | number[]): number[] {
  'worklet';
  const a = logits[0];
  const b = logits[1];
  const c = logits[2];
  const m = Math.max(a, b, c);
  const ea = Math.exp(a - m);
  const eb = Math.exp(b - m);
  const ec = Math.exp(c - m);
  const sum = ea + eb + ec;
  return [ea / sum, eb / sum, ec / sum];
}
