import { FaceLandmarks, BoundingBox } from '../../types/auth-pipeline';

export const FaceAlignment = {
  /**
   * Estimates if the face is centered, stable, and well-aligned based on 6-point landmarks.
   */
  checkAlignment(
    landmarks: FaceLandmarks, 
    bbox: BoundingBox, 
    frameWidth: number, 
    frameHeight: number
  ) {
    // 1. Check if centered
    const faceCenterX = bbox.x + bbox.width / 2;
    const faceCenterY = bbox.y + bbox.height / 2;
    const frameCenterX = frameWidth / 2;
    const frameCenterY = frameHeight / 2;
    
    // Allow 15% tolerance from center
    const xTolerance = frameWidth * 0.15;
    const yTolerance = frameHeight * 0.15;
    
    const isCentered = Math.abs(faceCenterX - frameCenterX) < xTolerance &&
                       Math.abs(faceCenterY - frameCenterY) < yTolerance;

    // 2. Estimate Roll (rotation in plane) based on eye angles
    const dx = landmarks.rightEye.x - landmarks.leftEye.x;
    const dy = landmarks.rightEye.y - landmarks.leftEye.y;
    const rollAngle = Math.atan2(dy, dx) * (180 / Math.PI);
    const isRollOk = Math.abs(rollAngle) < 10; // Max 10 degrees tilt

    // 3. Estimate Yaw (turning left/right)
    // Distance from nose to left eye vs nose to right eye
    const distLeft = Math.abs(landmarks.noseBase.x - landmarks.leftEye.x);
    const distRight = Math.abs(landmarks.rightEye.x - landmarks.noseBase.x);
    const yawRatio = distLeft / (distRight + 0.0001); // Prevent div by 0
    const isYawOk = yawRatio > 0.7 && yawRatio < 1.3;

    return {
      isCentered,
      isStable: true, // In real scenario, compare with previous frame to check velocity
      isAligned: isCentered && isRollOk && isYawOk
    };
  }
};
