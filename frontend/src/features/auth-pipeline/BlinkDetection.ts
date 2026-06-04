export interface Point {
  x: number;
  y: number;
}

export class BlinkDetection {
  private static EAR_THRESHOLD = 0.2;
  private static EAR_CONSEC_FRAMES = 2; // Frames eye must be below threshold to be a blink
  
  private blinkFrameCount = 0;
  private blinkDetected = false;

  /**
   * Euclidean distance between two points
   */
  private euclideanDistance(p1: Point, p2: Point): number {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  }

  /**
   * Calculates Eye Aspect Ratio (EAR)
   * Formula: (||p2-p6|| + ||p3-p5||) / (2 * ||p1-p4||)
   * 
   * Expects 6 contour points per eye (standard dlib / MediaPipe Face Mesh)
   */
  public calculateEAR(eye: Point[]): number {
    if (eye.length !== 6) return 0;

    const A = this.euclideanDistance(eye[1], eye[5]);
    const B = this.euclideanDistance(eye[2], eye[4]);
    const C = this.euclideanDistance(eye[0], eye[3]);

    if (C === 0) return 0; // Prevent divide by zero
    
    return (A + B) / (2.0 * C);
  }

  /**
   * Feed frame-by-frame EAR values into the state machine.
   * Returns true if a complete blink (closed then open) is registered.
   */
  public processFrame(leftEar: number, rightEar: number): boolean {
    const avgEAR = (leftEar + rightEar) / 2.0;

    if (avgEAR < BlinkDetection.EAR_THRESHOLD) {
      this.blinkFrameCount++;
    } else {
      if (this.blinkFrameCount >= BlinkDetection.EAR_CONSEC_FRAMES) {
        this.blinkDetected = true;
      }
      this.blinkFrameCount = 0;
    }

    return this.blinkDetected;
  }

  public reset() {
    this.blinkFrameCount = 0;
    this.blinkDetected = false;
  }
}
