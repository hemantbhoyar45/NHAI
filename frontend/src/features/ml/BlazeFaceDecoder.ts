/**
 * BlazeFace (front, 128x128) output decoder.
 *
 * The model emits:
 *   - regressors:     [1, 896, 16]  raw box + 6 keypoints, in 128px units
 *   - classificators: [1, 896, 1]   raw logits (apply sigmoid for confidence)
 *
 * Decoding follows MediaPipe's SSD anchor scheme for the 128px front model
 * (896 anchors, strides [8,16,16,16], fixed anchor size). Anchors are generated
 * once on the JS thread; `decodeFaces` runs inside the camera worklet.
 */

export interface Anchor {
  xCenter: number; // normalized 0..1
  yCenter: number;
}

export interface Detection {
  score: number;
  // Bounding box, normalized 0..1 relative to the 128x128 input.
  xMin: number;
  yMin: number;
  width: number;
  height: number;
  // 6 keypoints (right eye, left eye, nose, mouth, right ear, left ear),
  // normalized 0..1.
  keypoints: { x: number; y: number }[];
}

const INPUT_SIZE = 128;
const NUM_ANCHORS = 896;
const NUM_COORDS = 16;
const X_SCALE = 128;
const Y_SCALE = 128;
const W_SCALE = 128;
const H_SCALE = 128;

/**
 * Generate the 896 SSD anchors for the 128px BlazeFace front model.
 * Call once (JS thread) and pass the result into the worklet.
 */
export function generateAnchors(): Anchor[] {
  const strides = [8, 16, 16, 16];
  const numLayers = 4;
  const anchorOffsetX = 0.5;
  const anchorOffsetY = 0.5;

  const anchors: Anchor[] = [];
  let layerId = 0;
  while (layerId < numLayers) {
    let lastSameStride = layerId;
    let anchorsPerLocation = 0;
    while (lastSameStride < numLayers && strides[lastSameStride] === strides[layerId]) {
      // Each same-stride layer contributes 2 anchors (scale + interpolated scale).
      anchorsPerLocation += 2;
      lastSameStride++;
    }

    const stride = strides[layerId];
    const featureMapSize = Math.ceil(INPUT_SIZE / stride);

    for (let y = 0; y < featureMapSize; y++) {
      for (let x = 0; x < featureMapSize; x++) {
        for (let a = 0; a < anchorsPerLocation; a++) {
          anchors.push({
            xCenter: (x + anchorOffsetX) / featureMapSize,
            yCenter: (y + anchorOffsetY) / featureMapSize,
          });
        }
      }
    }
    layerId = lastSameStride;
  }
  return anchors; // length === 896
}

function sigmoid(x: number): number {
  'worklet';
  return 1 / (1 + Math.exp(-x));
}

function iou(a: Detection, b: Detection): number {
  'worklet';
  const ax2 = a.xMin + a.width;
  const ay2 = a.yMin + a.height;
  const bx2 = b.xMin + b.width;
  const by2 = b.yMin + b.height;
  const ix1 = Math.max(a.xMin, b.xMin);
  const iy1 = Math.max(a.yMin, b.yMin);
  const ix2 = Math.min(ax2, bx2);
  const iy2 = Math.min(ay2, by2);
  const iw = Math.max(0, ix2 - ix1);
  const ih = Math.max(0, iy2 - iy1);
  const inter = iw * ih;
  const union = a.width * a.height + b.width * b.height - inter;
  return union <= 0 ? 0 : inter / union;
}

/**
 * Decode raw BlazeFace tensors into detections, thresholded and NMS-suppressed.
 * Returns detections sorted by descending score (best first), normalized 0..1.
 *
 * @param regressors    Float32Array length 896*16
 * @param classificators Float32Array length 896
 * @param anchors       output of generateAnchors()
 * @param scoreThreshold minimum confidence (0..1), e.g. 0.5
 * @param iouThreshold   NMS IoU cutoff, e.g. 0.3
 */
export function decodeFaces(
  regressors: Float32Array | number[],
  classificators: Float32Array | number[],
  anchors: Anchor[],
  scoreThreshold: number,
  iouThreshold: number
): Detection[] {
  'worklet';
  const candidates: Detection[] = [];

  for (let i = 0; i < NUM_ANCHORS; i++) {
    const score = sigmoid(classificators[i] as number);
    if (score < scoreThreshold) continue;

    const anchor = anchors[i];
    const base = i * NUM_COORDS;

    // reverse_output_order = true for BlazeFace: [x, y, w, h, kp...]
    let cx = (regressors[base] as number) / X_SCALE + anchor.xCenter;
    let cy = (regressors[base + 1] as number) / Y_SCALE + anchor.yCenter;
    const w = (regressors[base + 2] as number) / W_SCALE;
    const h = (regressors[base + 3] as number) / H_SCALE;

    const keypoints: { x: number; y: number }[] = [];
    for (let k = 0; k < 6; k++) {
      const kx = (regressors[base + 4 + k * 2] as number) / X_SCALE + anchor.xCenter;
      const ky = (regressors[base + 5 + k * 2] as number) / Y_SCALE + anchor.yCenter;
      keypoints.push({ x: kx, y: ky });
    }

    candidates.push({
      score,
      xMin: cx - w / 2,
      yMin: cy - h / 2,
      width: w,
      height: h,
      keypoints,
    });
  }

  // Sort by score desc.
  candidates.sort((p, q) => q.score - p.score);

  // Hard NMS.
  const kept: Detection[] = [];
  for (let i = 0; i < candidates.length; i++) {
    let suppressed = false;
    for (let j = 0; j < kept.length; j++) {
      if (iou(candidates[i], kept[j]) > iouThreshold) {
        suppressed = true;
        break;
      }
    }
    if (!suppressed) kept.push(candidates[i]);
  }
  return kept;
}
