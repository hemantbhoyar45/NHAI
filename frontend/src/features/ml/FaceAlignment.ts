import { FaceLandmarks, BoundingBox } from '../../types/auth-pipeline';

/**
 * Estimates if the face is centered, stable, and well-aligned based on
 * 6-point landmarks.
 *
 * Declared as a worklet so it can be called from the VisionCamera frame
 * processor (which runs on a separate worklet runtime).
 */
export function checkAlignment(
  landmarks: FaceLandmarks,
  bbox: BoundingBox,
  frameWidth: number,
  frameHeight: number
) {
  'worklet';
  // 1. Check if centered
  const faceCenterX = bbox.x + bbox.width / 2;
  const faceCenterY = bbox.y + bbox.height / 2;
  const frameCenterX = frameWidth / 2;
  const frameCenterY = frameHeight / 2;

  // Allow 22% tolerance from center.
  const xTolerance = frameWidth * 0.22;
  const yTolerance = frameHeight * 0.22;

  const isCentered = Math.abs(faceCenterX - frameCenterX) < xTolerance &&
                     Math.abs(faceCenterY - frameCenterY) < yTolerance;

  // 2. Estimate Roll (in-plane tilt) from the eye line. The front camera mirror
  // and BlazeFace's right/left-eye convention can put "rightEye" on either side,
  // so measure deviation from horizontal independent of eye ordering: a near-
  // horizontal eye line means low roll regardless of which way it points.
  const dx = landmarks.rightEye.x - landmarks.leftEye.x;
  const dy = landmarks.rightEye.y - landmarks.leftEye.y;
  let rollAngle = Math.atan2(dy, dx) * (180 / Math.PI);
  if (rollAngle > 90) rollAngle -= 180;
  if (rollAngle < -90) rollAngle += 180;
  const isRollOk = Math.abs(rollAngle) < 15;

  // 3. Estimate Yaw (turning left/right): nose should sit roughly midway between
  // the eyes. Use absolute distances so eye ordering doesn't matter.
  const distLeft = Math.abs(landmarks.noseBase.x - landmarks.leftEye.x);
  const distRight = Math.abs(landmarks.rightEye.x - landmarks.noseBase.x);
  const yawRatio = distLeft / (distRight + 0.0001);
  const isYawOk = yawRatio > 0.5 && yawRatio < 2.0;

  return {
    isCentered,
    isRollOk,
    isYawOk,
    isStable: true, // In real scenario, compare with previous frame to check velocity
    isAligned: isCentered && isRollOk && isYawOk
  };
}
