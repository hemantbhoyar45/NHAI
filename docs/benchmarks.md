# Performance & Accuracy Benchmarks

*(Note: These are target benchmarks for Phase 1 MVP completion. Actual field data will be populated post-deployment.)*

## 1. Latency (Target: < 1000ms End-to-End)
The entire offline authentication pipeline must execute within 1 second to ensure high throughput at worksites.

*   **BlazeFace Detection:** ~15-30ms (INT8 quantized, running on NPU/CPU).
*   **Face Alignment (Math):** < 5ms (JS thread).
*   **Silent-Face PAD:** ~80-120ms.
*   **EdgeFace-XS Embedding:** ~150-250ms.
*   **Cosine Similarity & Trust Math:** < 10ms.
*   **SQLite Ledger Write:** ~20-50ms.

## 2. Accuracy (OULU-NPU Targets for Liveness)
*   **APCER (Attack Presentation Classification Error Rate):** Target < 2.5%
*   **BPCER (Bona Fide Presentation Classification Error Rate):** Target < 1.0%

## 3. Storage Footprint (Target: < 20MB added to APK)
*   `blazeface.tflite`: ~230 KB
*   `edgeface_xs.tflite`: ~310 KB
*   `silent_face_pad.tflite`: ~1.8 MB
*   **Total Model Payload:** ~2.34 MB (Well within the 20MB limit).
