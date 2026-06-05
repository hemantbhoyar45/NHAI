# NETRA AI

### Secure, Offline-First Facial Recognition & Liveness Detection for Remote Worksites

> A fully on-device biometric attendance system for field workers in low- or no-connectivity environments — every face match, liveness check, and trust decision runs **offline on the phone**, then syncs to the cloud through a tamper-evident, hash-chained ledger when a network is available.

<p>
  <img alt="Platform" src="https://img.shields.io/badge/Platform-Android-3DDC84?logo=android&logoColor=white">
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-0.81%20(Expo%2054)-61DAFB?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Backend" src="https://img.shields.io/badge/Backend-FastAPI%20%2B%20DynamoDB-009688?logo=fastapi&logoColor=white">
  <img alt="On-device ML" src="https://img.shields.io/badge/On--device%20ML-TFLite%20(~9.2MB)-FF6F00?logo=tensorflow&logoColor=white">
  <img alt="Offline" src="https://img.shields.io/badge/Mode-Offline--First-blue">
</p>

---

## 1. Introduction

**NETRA AI** marks worker attendance using a phone's front camera — no fingerprint scanners, no internet dependency, no cloud round-trip to verify identity. The entire intelligence pipeline (face detection → alignment → anti-spoof liveness → face recognition → trust scoring) executes **locally on the device** using quantized TensorFlow Lite models, so it works in the field where connectivity is unreliable or absent.

When the device regains connectivity, attendance records — written offline to a **tamper-evident SQLite hash-chain ledger** — are synced in batches to a cloud backend, **verified server-side**, and then **safely purged** from the device. A web **admin dashboard** gives supervisors live visibility into attendance, sync status, and fraud signals.

The system is privacy-first by design: only **mathematical face embeddings** (not photos) are stored, encrypted on-device, in line with **DPDP** principles.

---

## 2. Problem Statement

Attendance for field staff at remote infrastructure sites (highways, construction, rural projects) is hard to do reliably and honestly:

| Challenge | Why it matters |
|---|---|
| 📵 **No / weak connectivity** | Cloud-based face auth fails where there's no network — exactly where field workers are. |
| 🧑‍🤝‍🧑 **Proxy / buddy punching** | Manual or card-based attendance is trivially faked by a colleague. |
| 🎭 **Spoofing** | Photos or video replays can fool naïve camera "face" checks. |
| 📱 **Low-end hardware** | Field devices are mid-range (Android 8+, ~3 GB RAM, no high-end GPU). |
| 🔐 **Privacy & compliance** | Storing raw facial images of workers raises serious DPDP/consent concerns. |
| 🧾 **Trust & auditability** | Records must be tamper-evident and provably un-altered between capture and the server. |

**Goal:** a cross-platform, offline-capable mobile app that verifies a worker's identity *on the device* with liveness detection, records attendance to a tamper-proof local ledger, and reliably syncs-and-purges to the cloud once online — all within a **< 20 MB model footprint** and **sub-second** verification budget, using only **open-source** models.

---

## 3. Key Capabilities

- 🧠 **Real 3-model on-device pipeline** — detection, passive anti-spoof liveness, and 512-d face embedding, all offline.
- 🛡️ **Trust Score engine** — blends face match, liveness, device binding, and behavior signals into a tiered **Accept / Escalate / Reject** decision.
- 🔗 **Tamper-evident ledger** — SHA-256 hash-chained SQLite attendance log (each record cryptographically linked to the previous).
- 🔄 **Offline → online sync & safe purge** — batched upload, **server-side hash-chain verification**, then durable delete from device.
- 🕵️ **Backend fraud detection, immutable audit logs & identity profiles.**
- 📊 **Admin dashboard** (React + Vite) reading live synced data.
- 🔒 **Privacy-first** — encrypted embeddings only, no raw images stored; DPDP-aware.

---

## 4. Tech Stack

### Mobile App (`frontend/`)
| Layer | Technology |
|---|---|
| Framework | **React Native 0.81** via **Expo 54**, TypeScript (strict) |
| Camera & ML runtime | `react-native-vision-camera` (frame processors) + `react-native-fast-tflite` |
| Worklets | `react-native-worklets-core` / `react-native-reanimated` (ML runs off the JS thread) |
| Local storage | SQLite (hash-chain attendance ledger) + encrypted biometric vault |
| State | Zustand |

### On-Device ML Models (`frontend/assets/models/` — open-source, TFLite)
| Model | Role | Size |
|---|---|---|
| **BlazeFace** | Face detection + 6 landmarks | ~229 KB |
| **Silent-Face PAD** | Passive anti-spoof (liveness) | ~1.84 MB |
| **EdgeFace-XS** | 512-d face embedding (1:1 verification) | ~7.49 MB |
| | **Total payload** | **≈ 9.2 MB** ✅ *(well under the 20 MB target)* |

### Backend (`backend/`)
| Layer | Technology |
|---|---|
| API | **FastAPI** (Python) |
| Database | **AWS DynamoDB** (DynamoDB Local for offline dev) |
| Responsibilities | Batch sync ingest, server-side hash-chain verification, fraud detection, immutable audit logging, identity profiles |

### Admin Dashboard (`admin-dashboard/`)
| Layer | Technology |
|---|---|
| Framework | **React + Vite**, TypeScript |
| Styling | Tailwind CSS |
| Role | Live attendance, sync status, and fraud/anomaly visibility |

---

## 5. Architecture

### 5.1 System Overview

```mermaid
flowchart LR
    subgraph Device["📱 Mobile Device (Offline-Capable)"]
        CAM["Front Camera<br/>(Vision Camera)"]
        ML["On-Device ML Pipeline<br/>(TFLite Worklets)"]
        TRUST["Trust Score Engine"]
        LEDGER["SQLite Hash-Chain<br/>Attendance Ledger"]
        VAULT["Encrypted<br/>Biometric Vault"]
        SYNC["Sync Manager"]
        CAM --> ML --> TRUST --> LEDGER
        ML <--> VAULT
        LEDGER --> SYNC
    end

    subgraph Cloud["☁️ Backend (When Online)"]
        API["FastAPI"]
        VERIFY["Hash-Chain<br/>Verification"]
        DB[("DynamoDB")]
        FRAUD["Fraud Detection<br/>+ Audit Logs"]
        API --> VERIFY --> DB
        API --> FRAUD --> DB
    end

    subgraph Admin["🖥️ Admin Dashboard"]
        UI["React + Vite UI"]
    end

    SYNC -- "batched sync<br/>(then safe purge)" --> API
    DB --> UI
```

### 5.2 On-Device Verification Pipeline

Each camera frame flows through four offline stages before a decision is made:

```mermaid
flowchart TD
    A["📷 Camera Frame<br/>(landscape, rotated upright)"] --> B["1️⃣ BlazeFace<br/>Detect face + landmarks"]
    B -->|face + eyes| C["2️⃣ Silent-Face PAD<br/>Passive liveness / anti-spoof"]
    C --> D["3️⃣ EdgeFace-XS<br/>5-point align → 512-d embedding"]
    D --> E["4️⃣ Cosine Match<br/>vs enrolled template"]
    E --> F{"Trust Score Engine<br/>face · liveness · device · behavior"}
    F -->|≥ 80| G["✅ HIGH_TRUST<br/>Record attendance"]
    F -->|60–79| H["⚠️ ESCALATE<br/>Active challenge"]
    F -->|&lt; 60 or face gate fail| I["❌ REJECT"]
```

> **Identity gate:** a face whose cosine similarity falls below the calibrated `FACE_SIMILARITY_THRESHOLD` is rejected outright, regardless of the blended score — identity always gates the decision so a live impostor cannot be waved through.

### 5.3 Offline → Online Sync & Purge

```mermaid
sequenceDiagram
    participant App as 📱 App (offline)
    participant Ledger as SQLite Ledger
    participant API as ☁️ FastAPI
    participant DB as DynamoDB

    App->>Ledger: Write attendance record<br/>(SHA-256 chained to previous)
    Note over App,Ledger: Works fully offline
    App->>API: On connectivity → batch sync
    API->>API: Re-verify hash chain<br/>(tamper detection)
    API->>DB: Persist verified records
    API-->>App: Ack verified IDs
    App->>Ledger: Mark verified → safe durable purge
```

### 5.4 Repository Layout

```
NHAI/
├── frontend/          # React Native (Expo) mobile app + TFLite models
│   ├── src/
│   │   ├── features/      # auth-pipeline, ml, matching, ledger, sync, storage
│   │   ├── screens/       # Enrollment, Authentication, dashboards
│   │   └── services/ml/   # ModelManager (TFLite loading)
│   └── assets/models/     # BlazeFace · EdgeFace-XS · Silent-Face (.tflite)
├── backend/           # FastAPI + DynamoDB sync/verify/fraud/audit
│   ├── app/               # api, services, repositories, database
│   └── scripts/           # create_tables.py (provision DynamoDB)
├── admin-dashboard/   # React + Vite supervisor dashboard
├── shared/            # Cross-cutting TypeScript contracts & constants
└── docs/              # ADRs, threat model, DPDP compliance, trust score
```

---

## 6. Privacy & Security

- **No raw images stored** — only 512-d face embeddings, encrypted at rest in the on-device vault.
- **Tamper-evident** — SHA-256 hash-chained ledger; any record alteration breaks the chain and is caught at server-side verification.
- **On-device decisioning** — biometric matching never leaves the phone; the backend stores results, it does not re-identify.
- **DPDP-aware** — explicit consent capture flow and data-minimization by design (see [`docs/dpdp-compliance.md`](docs/dpdp-compliance.md)).

---

<sub>Built for Hackathon 7.0 · Open-source models only · See [`docs/`](docs/) for ADRs, threat model, and trust-score design.</sub>
