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

// Canonical ArcFace 5-point template (112x112). We align using the two eyes,
// which yields a robust similarity transform (scale + roll + translation).
const ARC_LEFT_EYE = { x: 38.2946, y: 51.6963 };
const ARC_RIGHT_EYE = { x: 73.5318, y: 51.5014 };

/**
 * Warps an upright face image so the eyes land on the canonical ArcFace
 * positions, producing a `outSize`x`outSize` CHW BGR tensor normalized to
 * [-1,1] — the input EdgeFace expects.
 *
 * EdgeFace (ArcFace family) is trained on faces aligned by a 5-point similarity
 * transform; feeding it a raw bounding-box crop makes embeddings dominated by
 * pose/lighting/background, so different identities score high cosine. This
 * alignment restores discriminability.
 *
 * @param srcUp   upright HWC BGR image in [0,1], srcSize x srcSize
 * @param leftEye/rightEye  eye coords in srcUp pixel space
 */
export function alignFaceChw(
  srcUp: Float32Array | number[],
  srcSize: number,
  outSize: number,
  leftEye: { x: number; y: number },
  rightEye: { x: number; y: number },
): Float32Array {
  'worklet';
  const scaleOut = outSize / 112;
  const ldX = ARC_LEFT_EYE.x * scaleOut, ldY = ARC_LEFT_EYE.y * scaleOut;
  const rdX = ARC_RIGHT_EYE.x * scaleOut, rdY = ARC_RIGHT_EYE.y * scaleOut;

  // Similarity transform src -> dst from the two eye correspondences.
  const dxs = rightEye.x - leftEye.x, dys = rightEye.y - leftEye.y;
  const dxd = rdX - ldX, dyd = rdY - ldY;
  const srcDist = Math.sqrt(dxs * dxs + dys * dys) || 1e-6;
  const dstDist = Math.sqrt(dxd * dxd + dyd * dyd);
  const s = dstDist / srcDist;
  const ang = Math.atan2(dyd, dxd) - Math.atan2(dys, dxs);
  const cosT = Math.cos(ang), sinT = Math.sin(ang);
  // t = Ld - s*R*Ls
  const tX = ldX - s * (cosT * leftEye.x - sinT * leftEye.y);
  const tY = ldY - s * (sinT * leftEye.x + cosT * leftEye.y);
  const invS = 1 / s;

  const area = outSize * outSize;
  const out = new Float32Array(3 * area);
  const maxIdx = srcSize - 1;

  for (let yo = 0; yo < outSize; yo++) {
    for (let xo = 0; xo < outSize; xo++) {
      // Inverse-map output pixel to source: src = (1/s) * R^T * (dst - t).
      const ex = xo - tX, ey = yo - tY;
      const sx = invS * (cosT * ex + sinT * ey);
      const sy = invS * (-sinT * ex + cosT * ey);

      let b = 0, g = 0, r = 0;
      if (sx >= 0 && sy >= 0 && sx <= maxIdx && sy <= maxIdx) {
        const x0 = Math.floor(sx), y0 = Math.floor(sy);
        const x1 = Math.min(x0 + 1, maxIdx), y1 = Math.min(y0 + 1, maxIdx);
        const fx = sx - x0, fy = sy - y0;
        const i00 = (y0 * srcSize + x0) * 3, i10 = (y0 * srcSize + x1) * 3;
        const i01 = (y1 * srcSize + x0) * 3, i11 = (y1 * srcSize + x1) * 3;
        const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy, w11 = fx * fy;
        b = srcUp[i00] * w00 + srcUp[i10] * w10 + srcUp[i01] * w01 + srcUp[i11] * w11;
        g = srcUp[i00 + 1] * w00 + srcUp[i10 + 1] * w10 + srcUp[i01 + 1] * w01 + srcUp[i11 + 1] * w11;
        r = srcUp[i00 + 2] * w00 + srcUp[i10 + 2] * w10 + srcUp[i01 + 2] * w01 + srcUp[i11 + 2] * w11;
      }
      // CHW layout, signed [-1,1] to match EdgeFace's expected input.
      const plane = yo * outSize + xo;
      out[plane] = b * 2 - 1;
      out[area + plane] = g * 2 - 1;
      out[2 * area + plane] = r * 2 - 1;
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
