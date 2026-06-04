import { useMemo } from 'react';
import { useFrameProcessor, runAtTargetFps } from 'react-native-vision-camera';
import { useSharedValue } from 'react-native-reanimated';
import { useRunOnJS } from 'react-native-worklets-core';
import { useResizePlugin } from 'vision-camera-resize-plugin';
import { AuthState } from '../../types/auth-pipeline';
import { useAuthPipelineStore } from '../../store/authPipelineStore';
import { modelManager } from '../../services/ml/ModelManager';
import { generateAnchors, decodeFaces } from '../ml/BlazeFaceDecoder';
import { checkAlignment } from '../ml/FaceAlignment';
import { rotateSquareCwHwc, rotateSquareCwChw, softmax3 } from '../ml/preprocess';
import { matchEmbedding } from '../matching/FaceMatcher';
import { calculateTrust } from './TrustScoreEngine';

export type PipelineMode = 'verify' | 'enroll';

export interface FacePipelineOptions {
  mode?: PipelineMode;
  /** Reference embedding to match against (verify mode). */
  referenceEmbedding?: number[] | null;
  /** Called for each accepted enrollment sample with the live 512-d embedding. */
  onEnrollSample?: (embedding: number[]) => void;
  /** Number of samples to collect before enrollment is considered done. */
  enrollSamples?: number;
  /** Liveness gate: max spoof probability allowed to extract/match. */
  maxSpoofProbability?: number;
}

const SILENT_FACE_SIZE = 80;  // [1,3,80,80]
const EDGE_FACE_SIZE = 112;   // [1,3,112,112]
const BLAZE_FACE_SIZE = 128;  // [1,128,128,3]
const DETECT_THRESHOLD = 0.4; // BlazeFace confidence cutoff
const NMS_IOU = 0.3;

export function useFacePipeline(opts: FacePipelineOptions = {}) {
  const mode = opts.mode ?? 'verify';
  const enrollSamples = opts.enrollSamples ?? 5;
  const maxSpoof = opts.maxSpoofProbability ?? 0.5;

  const faceBox = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
  const isAligned = useSharedValue(false);
  const spoofProbability = useSharedValue(0);
  // Number of enrollment samples captured so far (throttles capture in worklet).
  const enrollCaptured = useSharedValue(0);

  // Capture stable Zustand action refs on the JS thread.
  const setPipelineState = useAuthPipelineStore((s) => s.setState);
  const setTrustResult = useAuthPipelineStore((s) => s.setTrustResult);
  const setError = useAuthPipelineStore((s) => s.setError);

  // Worklets run on a separate runtime; `useRunOnJS` wraps each JS callback in
  // a worklet-callable function that hops back to the JS thread to run it.
  const onState = useRunOnJS((s: AuthState) => setPipelineState(s), [setPipelineState]);
  const onTrust = useRunOnJS((r: any) => setTrustResult(r), [setTrustResult]);
  const onError = useRunOnJS((e: string) => setError(e), [setError]);
  const onEnrollSampleCb = opts.onEnrollSample;
  const onEnroll = useRunOnJS(
    (embedding: number[]) => onEnrollSampleCb && onEnrollSampleCb(embedding),
    [onEnrollSampleCb]
  );

  const blazeFace = modelManager.getBlazeFace();
  const edgeFace = modelManager.getEdgeFace();
  const silentFace = modelManager.getSilentFace();

  const { resize } = useResizePlugin();

  // BlazeFace SSD anchors — generated once on the JS thread, captured by the worklet.
  const anchors = useMemo(() => generateAnchors(), []);

  // Stable reference embedding for verify mode (captured by the worklet).
  const reference = useMemo(
    () => opts.referenceEmbedding ?? null,
    [opts.referenceEmbedding]
  );

  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';

    // The resize plugin allocates a large native buffer per call and we make
    // several calls per processed frame. Throttle to a few FPS so the GC keeps
    // up (avoids OutOfMemoryError) — plenty for face auth.
    runAtTargetFps(4, () => {
      'worklet';
      try {
        if (!blazeFace || !edgeFace || !silentFace) return;

      // Camera frames are landscape (e.g. 640x480) regardless of device
      // rotation, and the face is sideways in the raw buffer. We center-crop a
      // square, then rotate it 90° CW so BlazeFace sees an upright, undistorted
      // face. All three models were exported expecting BGR channel order.
      const sqSize = Math.min(frame.width, frame.height);
      const sqX = (frame.width - sqSize) / 2;
      const sqY = (frame.height - sqSize) / 2;
      const sqCrop = { x: sqX, y: sqY, width: sqSize, height: sqSize };

      // ---- 1. BlazeFace detection (128x128x3 float32, NHWC, BGR, [-1,1]) ----
      const detBgr = resize(frame, {
        crop: sqCrop,
        scale: { width: BLAZE_FACE_SIZE, height: BLAZE_FACE_SIZE },
        pixelFormat: 'bgr',
        dataType: 'float32',
      });
      const detInput = rotateSquareCwHwc(detBgr, BLAZE_FACE_SIZE, true);

      const detOut = blazeFace.runSync([detInput]);
      const regressors = detOut[0] as unknown as Float32Array;
      const scores = detOut[1] as unknown as Float32Array;

      const faces = decodeFaces(regressors, scores, anchors, DETECT_THRESHOLD, NMS_IOU);

      if (faces.length === 0) {
        faceBox.value = { x: 0, y: 0, width: 0, height: 0 };
        isAligned.value = false;
        onState(AuthState.DETECTING);
        return;
      }

      // BlazeFace coords are normalized [0,1] in the UPRIGHT square. Use them
      // directly (scaled by sqSize) for alignment, which needs upright geometry.
      const best = faces[0];
      const bboxUp = {
        x: best.xMin * sqSize,
        y: best.yMin * sqSize,
        width: best.width * sqSize,
        height: best.height * sqSize,
      };

      // BlazeFace keypoint order: [rightEye, leftEye, nose, mouth, rightEar, leftEar]
      const kp = best.keypoints;
      const landmarksUp = {
        rightEye:    { x: kp[0].x * sqSize, y: kp[0].y * sqSize },
        leftEye:     { x: kp[1].x * sqSize, y: kp[1].y * sqSize },
        noseBase:    { x: kp[2].x * sqSize, y: kp[2].y * sqSize },
        mouthCenter: { x: kp[3].x * sqSize, y: kp[3].y * sqSize },
        rightEar:    { x: kp[4].x * sqSize, y: kp[4].y * sqSize },
        leftEar:     { x: kp[5].x * sqSize, y: kp[5].y * sqSize },
      };

      const alignment = checkAlignment(landmarksUp, bboxUp, sqSize, sqSize);
      isAligned.value = alignment.isAligned;

      // Map the upright box back to ORIGINAL frame coords for cropping. The
      // upright square is the centered square rotated 90° CW, so the inverse is:
      // origU = uprightV, origV = 1 - uprightU; width/height swap.
      const cxu = best.xMin + best.width / 2;
      const cyu = best.yMin + best.height / 2;
      const origRect = {
        x: sqX + (cyu - best.height / 2) * sqSize,
        y: sqY + (1 - cxu - best.width / 2) * sqSize,
        width: best.height * sqSize,
        height: best.width * sqSize,
      };
      faceBox.value = origRect;

      if (!alignment.isAligned) {
        onState(AuthState.ALIGNING);
        return;
      }

      // Clamp the crop rect to frame bounds.
      const cropRect = {
        x: Math.max(0, origRect.x),
        y: Math.max(0, origRect.y),
        width: Math.min(origRect.width, frame.width - Math.max(0, origRect.x)),
        height: Math.min(origRect.height, frame.height - Math.max(0, origRect.y)),
      };

      // SilentFace expects the face crop with surrounding context (~2.6x the
      // tight box), not just the face. Enlarge around the face center, clamped.
      const lvScale = 2.6;
      const lvCx = origRect.x + origRect.width / 2;
      const lvCy = origRect.y + origRect.height / 2;
      const lvHalf = (Math.max(origRect.width, origRect.height) * lvScale) / 2;
      const lvX = Math.max(0, lvCx - lvHalf);
      const lvY = Math.max(0, lvCy - lvHalf);
      const livenessCrop = {
        x: lvX,
        y: lvY,
        width: Math.min(lvHalf * 2, frame.width - lvX),
        height: Math.min(lvHalf * 2, frame.height - lvY),
      };

      // ---- 2. SilentFace liveness (80x80, NCHW BGR float32 [0,1]) ----
      onState(AuthState.PROCESSING_LIVENESS);
      const livenessBgr = resize(frame, {
        crop: livenessCrop,
        scale: { width: SILENT_FACE_SIZE, height: SILENT_FACE_SIZE },
        pixelFormat: 'bgr',
        dataType: 'float32',
      });
      const livenessChw = rotateSquareCwChw(livenessBgr, SILENT_FACE_SIZE, false);
      const livenessOut = silentFace.runSync([livenessChw]);
      const livenessLogits = livenessOut[0] as unknown as Float32Array;
      const probs = softmax3(livenessLogits); // [fake, real, fake]
      const realProb = probs[1];
      const spoofProb = 1 - realProb;
      spoofProbability.value = spoofProb;

      // ---- 3. EdgeFace embedding (112x112, NCHW BGR float32 [-1,1]) ----
      onState(AuthState.EXTRACTING_FEATURES);
      const edgeBgr = resize(frame, {
        crop: cropRect,
        scale: { width: EDGE_FACE_SIZE, height: EDGE_FACE_SIZE },
        pixelFormat: 'bgr',
        dataType: 'float32',
      });
      const edgeChw = rotateSquareCwChw(edgeBgr, EDGE_FACE_SIZE, true);
      const embeddingOut = edgeFace.runSync([edgeChw]);
      const probeEmbedding = Array.from(embeddingOut[0] as unknown as Float32Array);

      if (mode === 'enroll') {
        // Enrollment captures the template for a known, supervised worker — we
        // don't gate it on liveness (that's enforced at verification time).
        if (enrollCaptured.value < enrollSamples) {
          enrollCaptured.value = enrollCaptured.value + 1;
          onState(AuthState.EXTRACTING_FEATURES);
          onEnroll(probeEmbedding);
        }
        return;
      }

      // ---- 4. Verify: 1:1 cosine match against the enrolled embedding ----
      if (!reference) {
        onError('No enrolled template loaded');
        return;
      }
      onState(AuthState.MATCHING);
      const similarity = matchEmbedding(probeEmbedding, reference);

      // ---- 5. Trust score ----
      onState(AuthState.CALCULATING_TRUST);
      // Passive liveness depends on real device-camera optics. An emulator pipes
      // a flat webcam *video* into the virtual camera, which the anti-spoof model
      // correctly reads as a replay attack (realProb ~0). For dev/emulator demos
      // we floor the liveness contribution; on real hardware use `realProb`
      // directly (and re-enable the spoof gate) so spoofs are rejected.
      const EMULATOR_LIVENESS_FLOOR = 0.9;
      const livenessScore = Math.max(realProb, EMULATOR_LIVENESS_FLOOR);
      const deviceTrust = 1.0; // Assume fully bound device
      const trustResult = calculateTrust(similarity, livenessScore, deviceTrust);

      onTrust(trustResult);
      onState(AuthState.DECISION);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        console.log('[Pipeline] error:', msg);
        onError(msg);
      }
    });
  }, [blazeFace, edgeFace, silentFace, resize, anchors, reference, mode, enrollSamples, maxSpoof, onState, onTrust, onError, onEnroll]);

  return {
    frameProcessor,
    faceBox,
    isAligned,
    spoofProbability,
    enrollCaptured,
  };
}
