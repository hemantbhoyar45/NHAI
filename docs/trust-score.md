# Trust Score Architecture

## Overview
NETRA AI utilizes a deterministic Trust Score engine (0-100) to evaluate the integrity of each offline biometric attendance event. Instead of a binary pass/fail, the trust score allows for nuanced escalation and delayed auditing.

## Formula
The score is calculated locally on the device using the following formula (weights version `v1_mvp`):

`Trust = 100 * (w_face * normalizedFace + w_liveness * livenessScore + w_device * deviceTrust)`

### Weights
*   **`w_face` (0.45):** The heaviest weight. Represents the 1:1 Cosine Similarity match against the stored EdgeFace-XS embedding.
*   **`w_liveness` (0.35):** Derived from the Silent-Face-PAD model to prevent printed photo or screen replay attacks.
*   **`w_device` (0.20):** Represents the cryptographic integrity of the device binding. A newly bound device starts lower and gains trust over time.

## Normalization and Thresholds
The raw Cosine Similarity score from EdgeFace-XS is calibrated around a threshold (e.g., `0.36`). 
`normalizedFace` applies a steep penalty curve for raw scores below `0.36` and a linear reward for scores above it.

## Decision Bands
*   **ACCEPT (>= 80):** High confidence. Record is written to the ledger immediately.
*   **ESCALATE (60-79):** Borderline confidence (e.g., poor lighting, borderline liveness). Triggers the **Active Liveness Challenge** (Blink Detection). If passed, the score is bumped to 80.
*   **REJECT (< 60):** Failed authentication. Access denied; no record written.
