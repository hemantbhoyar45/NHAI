# NETRA AI — Advanced ML Pipeline & UI Component Plan (V2)

This document outlines the detailed, production-grade strategy for the on-device ML authentication pipeline, strictly adhering to the architectural constraints in §7 and §11 of the project context.

---

## 1. Objective
Enable real-time (<1s), offline-first face authentication using hardware-accelerated TFLite models. The UI must run at 60fps without JS thread lag, and biometric data must remain DPDP-compliant (no raw frames stored).

---

## 2. Model Architecture & Assets (Footprint < 20MB)

| Model | Purpose | Input | Output |
|---|---|---|---|
| **BlazeFace** | Face Detection | 128x128 RGB | Bbox + 6 keypoints |
| **EdgeFace-XS** | 1:1 Matching | 112x112 RGB (aligned) | 512-d vector |
| **Silent-Face-PAD** | Passive Liveness | 256x256 RGB | Spoof prob (0..1) |

**Action Items:**
1. Pre-load models into memory using `react-native-fast-tflite`.
2. Wrap initialization in an Error Boundary (fallback if ML fails to load).

---

## 3. Technical Implementation (The Core Engine)

### Phase A: Frame Processing (The Worklet)
*   Use `useFrameProcessor` (`react-native-vision-camera`).
*   **Performance Mandate:** Do NOT use React `useState` for bounding boxes. Use `react-native-reanimated` Shared Values (`useSharedValue`). This ensures the UI thread draws the tracking box at 60fps while the JS thread remains free.
*   **Throttling:** Run BlazeFace every 3rd frame. If a face is aligned, pause BlazeFace and trigger EdgeFace/Silent-Face.

### Phase B: Finite State Machine (Zustand)
To prevent race conditions, the pipeline must be governed by a strict state machine:
`IDLE` → `DETECTING` (BlazeFace) → `ALIGNING` (Wait for face to center) → `PROCESSING_LIVENESS` (Silent-Face) → `EXTRACTING_FEATURES` (EdgeFace) → `MATCHING` → `CALCULATING_TRUST` → `DECISION`.
*   *Fail-safe:* If the face leaves the frame during `EXTRACTING_FEATURES`, the state immediately resets to `DETECTING`.

### Phase C: Trust Score Engine (§11)
```typescript
// features/auth-pipeline/TrustScoreEngine.ts
export const calculateTrust = (faceSim: number, livenessScore: number, deviceTrust: number) => {
  // EdgeFace default threshold ≈ 0.36
  const normalizedFace = mapToScore(faceSim, 0.36); 
  
  return Math.round(100 * (
    0.45 * normalizedFace +
    0.35 * livenessScore +
    0.20 * deviceTrust // 1.0 if trusted device, 0.5 if recently rebound
  ));
};
```

---

## 4. Component Blueprint (UI)

### 1. `VisionCameraView`
*   **Role:** Base camera layer. Passes the `Reanimated` shared values up to the overlays.

### 2. `MLOverlay` (Reanimated SVG)
*   **FaceBoundingBox:** Driven by `useAnimatedStyle`. Interpolates BlazeFace coordinates to screen coordinates.
    *   *Color logic:* Indigo (Scanning) → Green (Verified) → Red (Spoof).
*   **AlignmentGuide:** Static dashed oval.

### 3. `PipelineHUD` (Heads-Up Display)
*   **Status Banner:** Absolute positioned at the top. High contrast (`#0f172a` bg, `#ffffff` text).
*   **Progress Steps:** Visual indicators mapped to the State Machine (e.g., Checkmarks appearing as Liveness and Match pass).
*   **Haptic Engine:** Triggers `Haptics.notificationAsync('success')` upon final Trust Score calculation so the worker knows they can look away.

---

## 5. Security & DPDP Compliance
- **Ephemeral Buffers:** Frame buffers provided by Vision Camera are dropped immediately after inference.
- **In-Memory Operations:** The 512-d array from EdgeFace exists only in RAM.
- **Secure Storage:** The embedding is instantly encrypted using AES-256-GCM before being handed off to `SQLCipher` for storage.

---

## 6. Build Order & Milestones

*   **Milestone 1 (Engine):** Vision Camera + Frame Processor + Reanimated bounding box drawing.
*   **Milestone 2 (Pipeline):** State Machine + ML Model chaining (Detect -> Align -> Embed).
*   **Milestone 3 (Trust & Store):** Math formula implementation + Encrypted SQLite write.
*   **Milestone 4 (UI Polish):** HUD, Haptics, and Active Liveness escalation screen (Blink/Head turn).

---
**Plan Owner:** Gemini Pro (Netra AI Architect)
**Status:** Approved for Implementation (V2 - High Performance)
