# DPDP Compliance

NETRA AI is designed to comply with India's Digital Personal Data Protection (DPDP) Act.

## 1. Explicit Consent
*   **Requirement:** Personal data must only be processed for a lawful purpose with explicit consent.
*   **Implementation:** The `/enroll` API endpoint strictly validates the presence of a `consent_at` timestamp. If missing, the biometric payload is rejected at the network edge. The mobile app forces a mandatory DPDP Consent screen before the camera is engaged.

## 2. Data Minimization & Purpose Limitation
*   **Requirement:** Collect only what is necessary.
*   **Implementation:** We do not capture, store, or transmit raw facial images. The system strictly extracts a 512-dimensional mathematical vector (embedding) that is useless outside the context of our specific EdgeFace-XS model space.

## 3. Right to Erasure
*   **Requirement:** Users must be able to withdraw consent and have their data deleted.
*   **Implementation:** The backend supports hard deletes of the employee record. When the device syncs, if the employee is marked as deleted/suspended, the mobile client purges the local Keystore and SQLite vault containing that embedding.

## 4. Secure Storage
*   **Requirement:** Data must be protected against breaches.
*   **Implementation:** All locally stored embeddings are encrypted using AES-256-GCM, tied to the hardware Keystore. Sync payloads are transmitted exclusively over TLS 1.3.
