# Threat Model

This document outlines the primary threat vectors against the NETRA AI offline authentication pipeline and our mitigations.

## 1. Biometric Spoofing (Presentation Attacks)
*   **Threat:** An attacker holds a high-resolution photo or an iPad playing a video of the employee in front of the camera.
*   **Mitigation:** The pipeline enforces a `Silent-Face-PAD` (Passive Anti-Spoofing) model. If the passive score drops below a threshold, an active challenge (Blink Detection via EAR calculation) is mandated.

## 2. Ledger Tampering (Offline Modification)
*   **Threat:** A rooted device allows a malicious user to open the local SQLite database and insert fake attendance records before the device regains internet access.
*   **Mitigation:** We employ a cryptographic hash-chain. Each record contains a `record_hash` calculated as `SHA256(prev_hash + canonical_json(record))`. During sync, the backend (`ledger_verifier.py`) recalculates the chain. Any manual DB insertion breaks the chain, causing the entire batch to be rejected.

## 3. Embedding Inversion & Theft
*   **Threat:** An attacker extracts the 512-d EdgeFace vector from the local device to reconstruct a synthetic face or map the user's identity.
*   **Mitigation:** 
    1.  Raw camera frames are ephemeral (dropped immediately from RAM).
    2.  The 512-d float array is never stored in plaintext. It is encrypted using `AES-256-GCM` immediately upon generation.
    3.  The encryption key is stored securely in the hardware-backed Android Keystore/Apple Keychain.

## 4. Replay Attacks on Sync
*   **Threat:** An attacker intercepts the sync payload and replays it later to register phantom attendance.
*   **Mitigation:** The sync payload is signed by the device's private key. The backend validates the signature and enforces idempotency (duplicate `record_id`s are ignored).
