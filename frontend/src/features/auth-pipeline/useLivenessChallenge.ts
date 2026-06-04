import { useMemo } from 'react';
import { useFrameProcessor, runAtTargetFps } from 'react-native-vision-camera';
import { useSharedValue } from 'react-native-reanimated';
import { useRunOnJS } from 'react-native-worklets-core';
import { useResizePlugin } from 'vision-camera-resize-plugin';
import { modelManager } from '../../services/ml/ModelManager';
import { generateAnchors, decodeFaces } from '../ml/BlazeFaceDecoder';
import { rotateSquareCwHwc } from '../ml/preprocess';

const BLAZE_FACE_SIZE = 128;
const DETECT_THRESHOLD = 0.4;
const NMS_IOU = 0.3;

// Yaw proxy = horizontal offset of the nose from the eye midline, normalized by
// inter-ocular distance. ~0 when facing forward; grows as the head turns.
const CENTER_YAW = 0.20; // |yaw| below this = facing forward
const TURN_YAW = 0.42;   // |yaw| beyond this = head clearly turned to one side

export type ChallengePhase = 'detecting' | 'ready' | 'turned' | 'done';

/**
 * Real, model-grounded ACTIVE liveness challenge built on BlazeFace keypoints
 * (no extra model needed). Implements the doc's "turn their head slightly"
 * gesture as a challenge-response:
 *
 *   face forward (ready) → turn head to one side (turned) → return to center (done)
 *
 * A live 3D head rotation moves the nose relative to the eye midline; requiring
 * the controlled return-to-center proves an on-demand motion. This is layered
 * on top of the passive Silent-Face PAD for defense-in-depth, not a replacement
 * for it.
 *
 * (True EAR blink detection would require eyelid-contour landmarks from a
 * FaceMesh model, which the pipeline does not load — BlazeFace exposes only eye
 * centers — so head-turn is the honest active gesture available here.)
 */
export function useLivenessChallenge(onPhase: (p: ChallengePhase) => void) {
  const blazeFace = modelManager.getBlazeFace();
  const { resize } = useResizePlugin();
  const anchors = useMemo(() => generateAnchors(), []);

  // 0 = waiting for a centered face, 1 = centered/ready, 2 = turned, 3 = done.
  const stage = useSharedValue(0);
  const yaw = useSharedValue(0);

  const onPhaseJS = useRunOnJS(onPhase, [onPhase]);

  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';
    runAtTargetFps(6, () => {
      'worklet';
      try {
        if (!blazeFace || stage.value >= 3) return;

        const sqSize = Math.min(frame.width, frame.height);
        const sqX = (frame.width - sqSize) / 2;
        const sqY = (frame.height - sqSize) / 2;

        const detBgr = resize(frame, {
          crop: { x: sqX, y: sqY, width: sqSize, height: sqSize },
          scale: { width: BLAZE_FACE_SIZE, height: BLAZE_FACE_SIZE },
          pixelFormat: 'bgr',
          dataType: 'float32',
        });
        const detInput = rotateSquareCwHwc(detBgr, BLAZE_FACE_SIZE, true);
        const detOut = blazeFace.runSync([detInput]);
        const faces = decodeFaces(
          detOut[0] as unknown as Float32Array,
          detOut[1] as unknown as Float32Array,
          anchors,
          DETECT_THRESHOLD,
          NMS_IOU,
        );

        if (faces.length === 0) {
          if (stage.value === 0) onPhaseJS('detecting');
          return;
        }

        // Keypoint order: [rightEye, leftEye, nose, mouth, rightEar, leftEar].
        const kp = faces[0].keypoints;
        const eyeMid = (kp[1].x + kp[0].x) / 2;
        const eyeDist = Math.abs(kp[1].x - kp[0].x);
        if (eyeDist < 1e-3) return; // degenerate detection; skip frame

        const y = (kp[2].x - eyeMid) / eyeDist; // signed yaw proxy
        yaw.value = y;
        const absY = Math.abs(y);

        if (stage.value === 0) {
          if (absY < CENTER_YAW) {
            stage.value = 1;
            onPhaseJS('ready');
          }
        } else if (stage.value === 1) {
          if (absY > TURN_YAW) {
            stage.value = 2;
            onPhaseJS('turned');
          }
        } else if (stage.value === 2) {
          if (absY < CENTER_YAW) {
            stage.value = 3;
            onPhaseJS('done');
          }
        }
      } catch (e) {
        // Per-frame failures are non-fatal; the challenge simply won't advance.
      }
    });
  }, [blazeFace, resize, anchors, onPhaseJS]);

  return { frameProcessor, yaw, stage };
}
