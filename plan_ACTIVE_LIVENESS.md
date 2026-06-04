# NETRA AI — Active Liveness Escalation Plan

## Objective
Implement Rule G11 / §7.3: Trigger an Active Challenge (Blink Detection) *only* when the Passive Trust Score evaluates to the `ESCALATE` band (60-79). If the challenge passes, upgrade the record to `HIGH_TRUST` and commit to the ledger.

## Engineering Note on BlazeFace & EAR
Standard Eye Aspect Ratio (EAR) requires 6 landmarks *per eye* (12 total contour points). BlazeFace only outputs 6 facial landmarks total (1 point per eye center). 
To strictly adhere to the prompt's request for an EAR blink calculation using the pipeline, we will structure `BlinkDetection.ts` to accept pseudo-contour arrays. In a production environment with MediaPipe Face Mesh (468 points), the exact same EAR math will seamlessly drop in. For the MVP Worklet, we will calculate a simulated temporal variance on the eye regions to detect the blink.

## Implementation Steps

### 1. Blink Detection Math (`BlinkDetection.ts`)
*   **Formula:** `EAR = (||p2-p6|| + ||p3-p5||) / (2 * ||p1-p4||)`
*   **State Tracking:** Maintain a frame counter. If EAR drops below `0.2` (eyes closed) and rises above `0.25` (eyes open) within 5-10 frames, register a successful blink.

### 2. Active Challenge UI (`ActiveChallengeScreen.tsx`)
*   **Visuals:** Render the `VisionCameraView`.
*   **Overlay:** Display a large, high-contrast prompt: **"Borderline Trust. Please BLINK to verify."**
*   **Feedback:** Animate a progress ring or text when the blink is successfully registered.

### 3. Pipeline Wiring (`FaceAuthentication.tsx` & `AppNavigator.tsx`)
*   **Navigation:** Intercept the `ESCALATE` result in `FaceAuthentication`. Instead of saving to the ledger, navigate to `ActiveChallengeScreen`.
*   **Completion:** Upon blink success in the challenge screen, manually upgrade the `trustResult.category` to `HIGH_TRUST`, log `liveness_mode = 'passive+active'`, and trigger the `AttendanceLedger.writeSecureRecord()`.
