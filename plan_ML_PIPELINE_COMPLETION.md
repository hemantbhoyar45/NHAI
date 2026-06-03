# NETRA AI — ML Pipeline Completion & Integration Plan

This document provides a sequential, actionable roadmap to transition the NETRA AI offline authentication pipeline from its current **Mocked (25%) state** to a **Fully Functional (100%) production state**.

---

## Phase 1: Asset Procurement & Native Tensor Prep

**Goal:** Provide the physical ML weights and configure the native frame processor to manipulate image buffers (crop, resize, normalize) before feeding them to TFLite.

### 1.1 Download & Bundle Model Weights
*   **Action:** Source the INT8 quantized `.tflite` files.
    *   `blazeface.tflite` (MediaPipe/Google)
    *   `edgeface_xs.tflite` (Idiap Research Institute)
    *   `silent_face_pad.tflite` (OULU-NPU trained passive PAD)
*   **Placement:** Place them strictly in `frontend/assets/models/`.
*   **Update Configuration:** Ensure `expo-asset` is configured to bundle `.tflite` files via `metro.config.js` or `app.json` asset extensions.

### 1.2 Native Frame Resizing (Critical Blocker)
*   **Problem:** TFLite models require exact dimensions (e.g., 128x128), but `VisionCamera` outputs high-res frames (e.g., 1920x1080). Pure JS loops will crash the app.
*   **Action:** Install a C++ frame resizing plugin (e.g., `vision-camera-resize-plugin`).
*   **Implementation:** Create a helper in `useFacePipeline.ts` to natively resize the frame buffer to `128x128` (RGB) for BlazeFace.

---

## Phase 2: True TFLite Inference Integration

**Goal:** Replace `Math.random()` and static returns with actual tensor execution using `react-native-fast-tflite`.

### 2.1 BlazeFace Nativization
*   **Action:** In `useFacePipeline.ts`, pass the resized 128x128 tensor to `modelManager.getBlazeFace().runSync([tensor])`.
*   **Output Mapping:** Map the raw output arrays back to screen coordinates (`faceBox.value`).
*   **Keypoints:** Extract the 6 keypoints and pass them to `FaceAlignment.checkAlignment()`.

### 2.2 Face Cropping & Alignment Math
*   **Action:** If `isAligned` is true, calculate the bounding box crop coordinates.
*   **Native Crop:** Use the C++ resize plugin to crop the original frame to the face bounds and resize it strictly to `112x112`.
*   **RGB Normalization:** Normalize pixel values from `0-255` to `-1.0 to 1.0` (standard for EdgeFace) before execution.

### 2.3 EdgeFace & Silent-Face Execution
*   **Action:** Pass the `112x112` normalized tensor into `modelManager.getEdgeFace().runSync()`.
*   **Action:** Pass a `256x256` crop into `modelManager.getSilentFace().runSync()`.
*   **Update Overlays:** Push the exact Silent-Face spoof probability to `spoofProbability.value`.

---

## Phase 3: Pipeline Orchestration & State Machine Wiring

**Goal:** Connect the Frame Processor worklet to the Zustand State Machine to ensure sequential, safe execution.

### 3.1 State Transitions
*   **Action:** Use `runOnJS` from `react-native-reanimated` to trigger Zustand state changes from inside the Worklet.
*   **Flow:** 
    *   When `isAligned == true` → `runOnJS(setState)(AuthState.PROCESSING_LIVENESS)`
    *   After Liveness runs → `runOnJS(setState)(AuthState.EXTRACTING_FEATURES)`
    *   After EdgeFace runs → `runOnJS(setState)(AuthState.MATCHING)`

### 3.2 Matching & Trust Calculation Trigger
*   **Action:** Once the 512-d array is extracted, pause the Frame Processor.
*   **Action:** Fetch the stored encrypted embedding via `BiometricVault.loadEmbedding(empId)`.
*   **Action:** Run `FaceMatcher.matchEmbedding()`.
*   **Action:** Pass the similarity score and liveness score into `calculateTrust()`.
*   **Action:** Call `runOnJS(setTrustResult)(trustData)`.

---

## Phase 4: Active Liveness & Device Binding (Security)

**Goal:** Implement the fallback security paths mandated by the architecture.

### 4.1 Active Liveness Escalation (Rule G11)
*   **Action:** If `TrustScoreEngine` returns `ESCALATE` (Score 60-79), navigate to a new `ActiveChallengeScreen`.
*   **Implementation:** Ask the user to "Blink". Use the BlazeFace eye landmarks to calculate the Eye Aspect Ratio (EAR) over 5 consecutive frames. If a drop in EAR is detected (blink), upgrade the trust category to `HIGH_TRUST`.

### 4.2 Cryptographic Device Binding
*   **Action:** During `/enroll`, generate a unique UUID for the device (`SecureStore`).
*   **Implementation:** Store this UUID locally and append it to the `device_id` field in the offline ledger.

---

## Phase 5: End-to-End Ledger Integration

**Goal:** Connect the successful ML output to the hash-chained local SQLite database.

### 5.1 Attendance Trigger
*   **Action:** In `FaceAuthentication.tsx`, listen to `trustResult` changes.
*   **Implementation:** If `category === 'HIGH_TRUST'`, call `AttendanceService.check_in()`.

### 5.2 Real SHA-256 Ledger Hashing (Rule G9)
*   **Action:** Replace the mocked string hash in `frontend/src/utils/hashChain.ts` with `expo-crypto`'s `Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, payload)`.
*   **Implementation:** Fetch the previous record's hash from SQLite, append the new record's canonical JSON, hash it, and save the record with `sync_status: 'pending'`.

### 5.3 Secure Storage Update (Rule G10)
*   **Action:** Install a proper JNI bridge for AES-256-GCM encryption (e.g., `react-native-aes-crypto`) to replace the mock in `BiometricVault.ts`. This ensures the DPDP compliance mandate is strictly followed.

---

## Recommended Execution Order

1. **Sprint 1 (Models & Tensors):** Complete Phase 1 & 2. Nativize the frame processor.
2. **Sprint 2 (Wiring):** Complete Phase 3. Connect the worklet to the UI HUD via `runOnJS`.
3. **Sprint 3 (Ledger & E2E):** Complete Phase 5. Ensure successful matches write directly to SQLite with a valid SHA256 hash.
4. **Sprint 4 (Security):** Complete Phase 4. Implement Active Liveness and true AES encryption.
