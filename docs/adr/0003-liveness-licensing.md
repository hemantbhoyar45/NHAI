# ADR 0003: Liveness Licensing

## Status
Accepted

## Context
Presentation Attack Detection (PAD / Liveness) is critical to prevent spoofing. Commercial SDKs (like iProov, Facetec) charge per transaction, which is financially unviable for an offline-first system that processes thousands of daily attendance events.

## Decision
We will use an open-source, lightweight passive PAD model (e.g., MiniFASNet / Silent-Face-Anti-Spoofing) running via TFLite on the edge device, supplemented by our own Active Liveness (Blink) fallback.

## Rationale
1.  **Cost:** Eliminates per-transaction API costs.
2.  **Offline Capability:** Commercial SDKs often require a network call to a proprietary server to validate the 3D depth map or challenge-response. This violates our core offline-first requirement.
3.  **Tiered Risk:** By implementing a Trust Score engine, we can accept the slightly lower accuracy of an open-source passive model by aggressively escalating borderline cases (60-79 score) to an Active Challenge (Blink/Head-turn).

## Consequences
*   We own the liability for spoofing accuracy.
*   We must continually benchmark the open-source model against new attack vectors (e.g., high-res tablets).
