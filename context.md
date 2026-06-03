# NETRA AI — Project Context & System Architecture

> **Read this file in full before generating any code.** It is the single source of truth for NETRA AI. If anything elsewhere conflicts with this document, **this document wins**. Build strictly in the order defined in §16. **Do not implement Phase 2 features until the Phase 1 MVP runs end-to-end.**

---

## Project Identity

| Field | Value |
|---|---|
| **Project** | NETRA AI — **N**eural **E**dge **T**rust **R**ecognition & **A**uthentication |
| **Tagline** | *Trust Beyond Connectivity* |
| **Type** | Offline-first workforce authentication & attendance platform |
| **Primary user** | NHAI field personnel in zero / low-network zones (highways, remote roads, rural construction, mountain regions) |
| **Generalizes to** | Railways, mining, oil & gas, defence |

---

## Table of Contents

1. [Mission](#1-mission)
2. [Truth-in-labelling rules (non-negotiable)](#2-truth-in-labelling-rules-non-negotiable)
3. [Problem statement](#3-problem-statement)
4. [Solution overview (5 layers)](#4-solution-overview-5-layers)
5. [Unique selling points (USPs)](#5-unique-selling-points-usps)
6. [Core authentication pipeline](#6-core-authentication-pipeline)
7. [Feature specifications](#7-feature-specifications)
8. [Complete technology stack](#8-complete-technology-stack)
9. [System architecture & data flow](#9-system-architecture--data-flow)
10. [Data models](#10-data-models)
11. [Trust Score specification](#11-trust-score-specification)
12. [API contracts](#12-api-contracts)
13. [Security & compliance model](#13-security--compliance-model)
14. [Demo mode (hackathon — auth removed)](#14-demo-mode-hackathon--auth-removed)
15. [Complete file structure](#15-complete-file-structure)
16. [Build order & milestones](#16-build-order--milestones)
17. [Coding conventions](#17-coding-conventions)
18. [Deployment & AWS cost reality](#18-deployment--aws-cost-reality)
19. [Open decisions (ADRs)](#19-open-decisions-adrs-to-resolve)
20. [Glossary](#20-glossary)

---

## 1. Mission

Authenticate field workers and record attendance **entirely on-device**, with sub-second face verification + presentation-attack detection, in places with **no internet**. Attendance is written to a **tamper-evident local ledger**, then synced to the cloud when connectivity returns. The cloud performs **post-sync fraud forensics** and feeds a **web admin dashboard**.

**The hard guarantee we make:** *real-time prevention happens on the device; detection of cross-device/cross-site fraud happens server-side after sync.* We never overstate this (see §2).

---

## 2. Truth-in-labelling rules (non-negotiable)

These rules exist because the original concept contained claims that do not survive technical scrutiny. **They must hold in code, comments, UI copy, and documentation.**

1. **GPS works offline.** GPS is satellite-based and does **not** require internet. We capture geolocation offline for geofencing and cross-site signals. Never couple location capture to network availability.
2. **Fraud detection across sites/devices is post-sync, server-side.** It is **not** "offline fraud detection." On-device we do *prevention* (liveness + face match + local anomaly flag). The server does *forensic detection* (duplicate, multi-device, cross-site) after records arrive.
3. **Face matching is 1:1, not 1:N.** The worker provides/scans an employee ID, then the face confirms that identity. We do **not** run on-device 1:N identification across the full workforce (accuracy and latency degrade at scale).
4. **"Workforce Identity Profile", never "Digital Twin".** What we build is a per-worker behavioral baseline + history + anomaly flags. It is not a live simulation, so it is not a digital twin.
5. **Trust Score is a documented, deterministic function** with explicit weights and calibrated thresholds (§11). It is **never** a hand-wavy number.

---

## 3. Problem statement

- **Connectivity:** Field sites frequently have no reliable internet. Cloud-dependent auth fails there.
- **Authentication:** Existing workforce auth relies on connectivity, cloud processing, and online verification — unsuitable for zero-network zones.
- **Fraud:** Attendance fraud via printed photos, screen/video replay, and proxy attendance corrupts workforce records.
- **Operational:** Auth must be offline, fast (**<1s on the happy path**), secure, lightweight (**<20 MB model footprint target**), and run on **standard mid-range Android/iOS**.

**Why existing solutions fall short:** cloud face AI has latency and needs internet; GPS-only attendance can be spoofed and gives no identity; consumer face-unlock is single-user; naive liveness (blink/smile only) is beaten by video replay.

---

## 4. Solution overview (5 layers)

- **Layer 1 — Face Recognition:** detect (BlazeFace) → align → embed & match (EdgeFace, 1:1).
- **Layer 2 — Adaptive Liveness:** passive presentation-attack detection first; escalate to active challenge **only when the passive score is borderline**.
- **Layer 3 — Trust Score Engine:** combines face, liveness, device, and behavior signals into a calibrated 0–100 score with accept/escalate/reject bands.
- **Layer 4 — Fraud Intelligence (server-side, post-sync):** duplicate / multi-device / cross-site / suspicious-pattern detection after records arrive.
- **Layer 5 — Workforce Identity Profile:** per-worker history (auth, device, location), behavioral baseline, trust evolution, anomaly flags.

---

## 5. Unique selling points (USPs)

1. **Offline-first, sub-second authentication** in zero-network zones — no cloud round-trip on the critical path.
2. **Quality-adaptive recognition tuned for Indian field conditions** (dust, glare, low light) — backed by a measured benchmark on a real field capture set, not adjectives.
3. **Risk-adaptive liveness** — passive PAD by default (fast, no friction); active challenge only on borderline risk. Keeps the <1s promise for the common case while resisting replay/deepfake attacks.
4. **Tamper-evident offline attendance ledger** — each record is hash-chained (SHA-256 over the previous record + current fields), so local edits before sync are detectable. This is real offline integrity.
5. **Behavioral anomaly detection that fires even when the face matches** — "right face, wrong pattern" catches device/credential sharing that pure face match misses.
6. **Dynamic Trust Score** — risk-aware authentication (0–100 with bands) instead of binary match/no-match.

---

## 6. Core authentication pipeline

```
Camera frame
   |
   ▼
BlazeFace           → detect face bbox + keypoints; reject if no/low-quality face
   |
   ▼
Face alignment      → 5-point align → 112×112 RGB crop
   |
   ▼
Adaptive Liveness   → passive PAD score
   |      └─ if borderline → escalate to active (blink / head-turn)
   ▼
EdgeFace-XS         → 512-d L2-normalized embedding → 1:1 cosine match vs enrolled employee_id
   |
   ▼
Trust Score Engine  → combine face + liveness + device + behavior → 0..100 (on-device)
   |
   ▼
Decision            → accept / escalate / reject (banded thresholds)
   |
   ▼
Ledger write        → hash-chain record → encrypted SQLite (offline)
   |
   ▼ (when online)
Sync                → signed batch → backend verifies chain → DynamoDB → dashboard + fraud forensics
```

---

## 7. Feature specifications

### 7.1 Employee enrollment
- **DPDP consent captured first** (purpose, retention, withdrawal). **No biometric capture before consent.**
- Capture multiple frames → best-quality crop → EdgeFace embedding (512-d).
- Bind employee to a **device** (generate `device_id`, store device public key for batch signing).
- Store `employee_id`, name, encrypted embedding, `embedding_version`, enrollment timestamp on device.
- **Raw face images are never persisted and never leave the device.** Only the encrypted embedding is stored.

### 7.2 Face detection (BlazeFace)
- Lightweight mobile detector; outputs bounding box + keypoints (eyes/nose) used for alignment.
- Known constraint: optimized for close-range, face-fills-frame selfies; weak on small/distant faces. Attendance selfies satisfy this. (If distant capture is ever needed, evaluate SCRFD.)

### 7.3 Adaptive liveness (PAD)
- **Passive first:** single/dual-frame texture/reflection/moiré analysis → `liveness_score` (0–1). No user action; sub-second.
- **Active escalation only** when `liveness_score` is in the borderline band: one challenge (blink or head-turn) via MediaPipe landmarks.
- Methodology stated as **ISO/IEC 30107-3 aligned**. Benchmark on **OULU-NPU** protocols; record APCER/BPCER in the model card.
- **Never chain multiple gestures on the happy path** — it breaks the <1s UX and adds no security over a good passive model + single escalation.

### 7.4 Face recognition (EdgeFace, 1:1)
- EdgeFace embedding compared by cosine similarity to the **single** enrolled embedding for the entered `employee_id`.
- Calibrated decision threshold (**default cosine ≈ 0.36**; **must** be re-tuned on a held-out genuine/impostor set and recorded in the model card).
- `face_match_score` (0–1) feeds the Trust Score.

### 7.5 Trust Score Engine (on-device)
- Deterministic weighted combination of face / liveness / device / behavior signals → 0–100. Full spec in §11.
- **Authoritative on-device.** The server **stores** it; it **never recomputes a different value.**

### 7.6 Offline storage + tamper-evident ledger
- Encrypted local store (SQLCipher-backed SQLite). DB key in Android Keystore / iOS Keychain — **never hardcoded.**
- Each `AttendanceRecord` computes `record_hash = SHA256(prev_hash + canonical_json(record_fields))`. First record uses a per-device genesis hash.
- Result: any silent local edit breaks the chain and is detected at sync.

### 7.7 Sync & purge engine
1. Background job batches `pending` records, signs the batch with the device key, POSTs to `/sync`.
2. Server validates **hash-chain continuity + signature**, writes to DynamoDB, returns `verified` record IDs.
3. Mobile marks records `verified`, then — **and only then** — purges local copies. **Never purge on unconfirmed sync.**
4. Conflict policy: server is authoritative; duplicate `record_id` is an idempotent no-op.

### 7.8 Location & geofencing (offline GPS)
- Capture `{lat, lng, accuracy_m}` at attendance time using on-device GPS (**works without internet**).
- Geofence per worksite; flag out-of-fence attendance locally and provide location to server-side cross-site detection.

### 7.9 Workforce Identity Profile + anomaly detection
- Per-worker: authentication history, device history, location/worksite patterns, trust evolution.
- On-device `AnomalyDetector` flags deviation from the worker's baseline **even when the face matches** (e.g., new device + unusual site + odd time).

### 7.10 Fraud Intelligence (server-side, Phase 2)
- After sync: duplicate attendance, multi-device usage, cross-site presence (uses geo), suspicious patterns.
- Produces `FraudFlag`s surfaced in the dashboard for review/dismissal.

### 7.11 Admin dashboard (web)
Pages:
- **Overview** — KPIs, attendance trend, trust histogram.
- **Attendance Analytics** — filterable table, CSV/XLSX export, per-site/shift breakdown.
- **Trust Monitoring** — time-series, low-trust drill-down.
- **Fraud Alerts** — flag list, severity, evidence + location map, review/dismiss.
- **Workforce Insights** — per-employee profile, trust sparkline, anomaly flags.
- **Reports & Export** — date-range reports → S3 → download.
- **Audit Logs** — immutable, read-only.
- **Settings** — roles, trust thresholds (audited), geofences.

### 7.12 Security & DPDP
See §13. Encrypted embeddings, on-device processing, role-based views, audit logs, DPDP consent/retention/deletion, model-inversion mitigation.

---

## 8. Complete technology stack

### Mobile (`frontend/`)

| Concern | Choice | Rationale |
|---|---|---|
| Framework | React Native + TypeScript (RN CLI) | Cross-platform; native module access for camera/ML |
| Camera | react-native-vision-camera (frame processors) | Real-time frame access |
| On-device inference | TensorFlow Lite via react-native-fast-tflite | Run EdgeFace + PAD on device |
| Face detection | BlazeFace (MediaPipe / TFLite) | Sub-ms mobile detection + keypoints |
| Face recognition | **EdgeFace-XS** (Idiap, 2023) TFLite INT8 | SOTA among <2M-param models; hybrid CNN+Transformer |
| Liveness (passive) | Silent-Face-Anti-Spoofing class model (TFLite) | On-device PAD, no prompts |
| Liveness (active) | MediaPipe Face Mesh landmarks | Escalation only |
| Local DB | op-sqlite / react-native-quick-sqlite + SQLCipher | Encrypted offline storage |
| Key storage | react-native-keychain + Android Keystore / iOS Keychain | Secure key custody |
| State | Zustand (light) | Simple stores |
| Background sync | react-native-background-fetch / WorkManager | Sync when online |

### ML models (`ml-models/`)
- **EdgeFace** — PyTorch → ONNX → TFLite INT8; weights: HuggingFace `Idiap/EdgeFace-*`. Variant **XS vs S decided by on-device benchmark (§19).**
- **Passive PAD** — Silent-Face class; benchmark on OULU-NPU.
- Keep **MobileFaceNet** only as a baseline for comparison, **not as the shipped model.**

### Backend (`backend/`)

| Concern | Choice |
|---|---|
| API framework | FastAPI (Python 3.11+), Pydantic v2 |
| Serverless adapter | Mangum (run FastAPI on AWS Lambda) |
| Gateway | AWS API Gateway (**HTTP API**, not REST — cheaper) |
| Datastore | Amazon DynamoDB (single-table design) |
| File storage | Amazon S3 (exported reports) |
| AuthZ (demo) | role toggle via `rbac.py`; **real JWT removed for hackathon (§14)** |

### Admin dashboard (`admin-dashboard/`)
React + Vite + TypeScript · Tailwind CSS · shadcn/ui · Recharts · TanStack Query · TanStack Table.

### Shared (`shared/`)
zod schemas (TS) kept in sync with backend Pydantic schemas — **one contract, two languages.**

### Infra (`infra/`)
AWS SAM (`template.yaml`) for Lambda + API Gateway + DynamoDB + S3. Local dev: DynamoDB Local + FastAPI on localhost.

---

## 9. System architecture & data flow

### Components
- **Mobile app** — capture, detect, liveness, recognize, score, ledger, encrypted store, sync client. **Fully functional offline.**
- **Backend (FastAPI on Lambda)** — sync ingestion, ledger verification, trust recording, analytics, fraud forensics (Phase 2), reports, audit.
- **DynamoDB** — employees, devices, attendance, trust logs, fraud flags, audit logs.
- **S3** — generated report files.
- **Admin dashboard** — reads **only** through the backend API.

### Offline path (no internet — the critical path)
```
Camera → BlazeFace → align → passive PAD (→active if borderline)
       → EdgeFace 1:1 match → Trust Score → decision
       → hash-chain ledger → encrypted SQLite (sync_status = pending)
```

### Online path (connectivity returns)
```
SyncManager batches pending → signs with device key → POST /sync
   → backend: verify hash-chain + signature → write DynamoDB → return verified IDs
   → mobile marks verified → purges local copies
   → backend: fraud forensics + analytics → dashboard surfaces data
```

### Deployment
- **Local-first** for development and demo: DynamoDB Local + FastAPI on localhost; mobile points at LAN IP.
- **Cloud (optional):** SAM deploy to Lambda + API Gateway (HTTP) + DynamoDB + S3.

---

## 10. Data models

> Generate zod (`shared/types`) and Pydantic (`backend/schemas`) from these. **Keep them in sync.**

### Employee
```
employee_id        string  (PK)        # org-issued
name               string
face_embedding     float[512]          # EdgeFace output; ENCRYPTED, device-only
embedding_version  string              # model version that produced it
enrolled_at        ISO8601
consent_at         ISO8601             # DPDP
status             enum: active | suspended
```

### Device
```
device_id          string (PK, UUID)   # generated at enrollment
employee_id        string (FK)
platform           enum: android | ios
public_key         string              # batch signing
registered_at      ISO8601
```

### AttendanceRecord (the unit that syncs)
```
record_id          string (UUID, PK)
employee_id        string
device_id          string
timestamp          ISO8601             # device clock + monotonic guard
geo                { lat, lng, accuracy_m }   # captured OFFLINE via GPS
trust_score        int 0..100
face_match_score   float 0..1
liveness_score     float 0..1
liveness_mode      enum: passive | passive+active
prev_hash          string              # hash-chain link
record_hash        string              # SHA256(prev_hash + canonical(fields))
sync_status        enum: pending | synced | verified
```

### TrustLog
```
log_id, record_id, employee_id, components { face, liveness, device, behavior },
weights_version, computed_at
```

### FraudFlag (server-side, Phase 2)
```
flag_id, employee_id, type (duplicate | multi_device | cross_site | anomaly),
severity, related_record_ids[], detected_at, status (open | reviewed | dismissed)
```

### IdentityProfile
```
employee_id, devices_seen[], sites_seen[], typical_hours, trust_history[],
baseline_features
```

### AuditLog
```
audit_id, actor_role, action, target, before, after, at    # immutable
```

---

## 11. Trust Score specification

Computed deterministically **on-device**:

```
trust = round(100 * (
    w_face     * face_match_norm     +   # cosine sim mapped to 0..1 above threshold
    w_liveness * liveness_score      +
    w_device   * device_trust        +   # 1.0 bound device; lower if recently re-bound
    w_behavior * behavior_consistency    # Phase 2; 1.0 default in MVP
))
```

**MVP weights** (record + justify in `docs/trust-score.md`, then tune on labeled data):

| Weight | MVP value | Phase 2 |
|---|---|---|
| `w_face` | **0.45** | 0.45 |
| `w_liveness` | **0.35** | 0.35 |
| `w_device` | **0.20** | 0.20 |
| `w_behavior` | **0.0** (MVP) | **0.15** (renormalize others) |

- `face_match_norm`: map cosine similarity through the calibrated threshold (default ≈ 0.36 for EdgeFace; **re-tune and record**).
- **Decision bands:**
  - `>= 80` → **accept**
  - `60–79` → **accept with active-liveness escalation**
  - `< 60` → **reject**
- Log every decision (scores + components + `weights_version`) so bands can be tuned against real data. **Bands above are defaults, not final.**

---

## 12. API contracts

HTTP API (JSON). **Demo mode: endpoints open;** `rbac.py` provides a role for view scoping (§14).

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | liveness probe |
| POST | `/enroll` | register employee + device + embedding metadata |
| POST | `/sync` | ingest signed attendance batch; verify chain; return verified IDs |
| GET | `/employees` | list/search employees |
| GET | `/employees/{id}` | profile + identity profile |
| GET | `/attendance` | filterable attendance records |
| GET | `/dashboard/overview` | KPI aggregates |
| GET | `/fraud/flags` | fraud flags (Phase 2) |
| POST | `/reports` | generate report → S3 → return URL |
| GET | `/audit` | audit log entries |

---

## 13. Security & compliance model

- **On-device processing** — no face images to cloud; only encrypted embeddings stored, device-only.
- **Encryption at rest** — embeddings AES-256-GCM; DB via SQLCipher; keys in Keystore/Keychain.
- **Model-inversion risk** — embeddings can be inverted to approximate a face. Mitigate with template protection / non-reversible storage; **document the chosen approach in `docs/threat-model.md`.**
- **Integrity** — hash-chained ledger + device-signed sync batches; server verifies both.
- **Access** — role-based dashboard views (admin / supervisor / auditor); all admin actions audited (immutable log).
- **DPDP Act 2023 (India)** — treat face embeddings as sensitive personal data: explicit consent at enrollment, purpose limitation, retention policy, deletion-on-exit. **Documented in `docs/dpdp-compliance.md`.**

---

## 14. Demo mode (hackathon — auth removed)

App login / JWT is **intentionally removed** for the hackathon. **Do not** confuse this with face authentication (the product) — **that stays.**

**Removed:**
- mobile `LoginScreen`
- dashboard `LoginPage`
- `backend/api/auth.py`
- `backend/security/jwt_handler.py`
- `authStore` (both apps)

**Replaced with:** a single `demoSession.ts` (both apps) holding a hardcoded user; apps open straight into Enrollment / Overview; backend endpoints open.

**Kept on purpose (these are NOT login auth):**
- device binding (fraud story)
- employee enrollment (identity)
- `rbac.py` as a role **toggle** for the demo
- `security/auth.py` as a **stub** returning the hardcoded user

**Labeled shortcut:** re-adding real auth later is a contained change — `security/auth.py` is the single seam. **Keep the shortcut in one place.**

---

## 15. Complete file structure

```
NETRA-AI/
├── shared/                                  # single source of truth for data contracts
│   ├── types/ (employee, attendance, device, trust, fraud, identityProfile).ts
│   ├── constants/ (trustBands, geofence).ts
│   └── index.ts
│
├── frontend/                                # React Native + TypeScript (mobile)
│   └── src/
│       ├── assets/
│       │   ├── images/  icons/
│       │   └── models/
│       │       ├── blazeface.tflite          # detector
│       │       ├── edgeface_xs.tflite         # recognizer (replaces mobilefacenet)
│       │       └── silent_face_pad.tflite     # passive anti-spoof
│       ├── screens/
│       │   ├── SplashScreen.tsx               # → opens straight into Dashboard/Enrollment (no login)
│       │   ├── DashboardScreen.tsx
│       │   ├── Enrollment/
│       │   │   ├── ConsentScreen.tsx          # DPDP consent before biometrics
│       │   │   ├── EmployeeEnrollment.tsx
│       │   │   └── CaptureFace.tsx
│       │   ├── Authentication/
│       │   │   ├── FaceAuthentication.tsx
│       │   │   ├── LivenessScreen.tsx
│       │   │   └── TrustScoreScreen.tsx
│       │   └── Attendance/
│       │       ├── AttendanceScreen.tsx
│       │       └── AttendanceHistory.tsx
│       ├── components/ (CameraPreview, FaceFrame, Loader, Button, Card).tsx
│       ├── navigation/ (AppNavigator).tsx     # AuthNavigator removed (no login)
│       ├── features/
│       │   ├── faceDetection/
│       │   │   ├── BlazeFaceService.ts
│       │   │   └── FaceAlignmentService.ts
│       │   ├── faceRecognition/
│       │   │   ├── EdgeFaceService.ts
│       │   │   ├── FaceEmbeddingService.ts
│       │   │   └── FaceMatchingService.ts     # strictly 1:1
│       │   ├── liveness/
│       │   │   ├── LivenessOrchestrator.ts    # passive→active routing
│       │   │   ├── PassiveLivenessService.ts
│       │   │   ├── BlinkDetection.ts          # escalation only
│       │   │   └── HeadPoseDetection.ts       # escalation only
│       │   ├── location/
│       │   │   ├── GeoCaptureService.ts
│       │   │   └── GeofenceService.ts
│       │   ├── trustEngine/
│       │   │   ├── TrustScoreEngine.ts
│       │   │   └── RiskCalculator.ts
│       │   ├── identityProfile/               # renamed from digitalTwin
│       │   │   ├── DeviceTracker.ts
│       │   │   ├── BehaviorTracker.ts
│       │   │   └── AnomalyDetector.ts
│       │   ├── attendance/
│       │   │   ├── AttendanceService.ts       # logic only
│       │   │   └── LedgerService.ts           # hash-chain
│       │   └── sync/
│       │       ├── SyncManager.ts
│       │       ├── QueueManager.ts
│       │       ├── BackgroundSync.ts
│       │       └── ConflictResolver.ts
│       ├── security/
│       │   ├── KeystoreService.ts
│       │   ├── EncryptionService.ts           # AES-256-GCM
│       │   └── EmbeddingProtection.ts
│       ├── database/                          # ONLY owner of persistence
│       │   ├── SQLiteProvider.ts
│       │   ├── EmployeeRepository.ts
│       │   ├── AttendanceRepository.ts
│       │   ├── TrustRepository.ts
│       │   └── SyncRepository.ts
│       ├── api/ (apiClient, attendanceApi, employeeApi, syncApi).ts
│       ├── store/
│       │   ├── demoSession.ts                 # hardcoded demo user (replaces authStore)
│       │   ├── attendanceStore.ts  trustStore.ts  syncStore.ts
│       ├── hooks/ (useCamera, useNetwork, usePermissions, useLocation).ts
│       ├── utils/ (constants, helpers, hashChain, validators).ts
│       ├── App.tsx
│       └── index.js
│   └── __tests__/ (ledger, encryption, trustScore).test.ts
│
├── admin-dashboard/                          # React + Vite + TS web
│   └── src/
│       ├── pages/
│       │   ├── OverviewPage.tsx               # default landing (no login)
│       │   ├── AttendanceAnalyticsPage.tsx
│       │   ├── TrustMonitoringPage.tsx
│       │   ├── FraudAlertsPage.tsx            # Phase 2
│       │   ├── WorkforceInsightsPage.tsx
│       │   ├── ReportsPage.tsx
│       │   ├── AuditLogsPage.tsx
│       │   └── SettingsPage.tsx
│       ├── components/ (KpiCard, DataTable, charts/, ui/)
│       ├── api/ (client, queries).ts          # typed from /shared
│       ├── store/ demoSession.ts              # demo user + role toggle
│       ├── hooks/
│       ├── App.tsx  main.tsx
│   ├── index.html  tailwind.config.ts  vite.config.ts
│
├── backend/                                  # FastAPI (Python 3.11+)
│   ├── api/ (attendance, employee, sync, fraud, dashboard, reports, audit).py
│   │   # auth.py removed (demo)
│   ├── services/
│   │   ├── attendance_service.py  sync_service.py
│   │   ├── ledger_verifier.py                 # verify hash-chain on sync
│   │   ├── fraud_service.py  anomaly_service.py  analytics_service.py
│   │   ├── trust_recorder.py                  # STORES trust; never recomputes
│   │   └── audit_service.py
│   ├── models/ (employee, device, attendance, trust_log, fraud_alert, identity_profile, audit_log).py
│   ├── schemas/ (employee, attendance, trust, fraud, audit)_schema.py
│   ├── repositories/ (employee, attendance, fraud, audit, analytics)_repository.py
│   ├── database/ (dynamodb, connection).py
│   ├── aws/ (dynamodb_service, s3_service).py # adapters only; no hand-rolled routing
│   ├── security/
│   │   ├── encryption.py
│   │   ├── auth.py                            # demo stub: returns hardcoded user
│   │   ├── rbac.py                            # role toggle for demo
│   │   └── dpdp.py
│   │   # jwt_handler.py removed (demo)
│   ├── utils/ (constants, logger, helpers).py
│   ├── tests/ (test_ledger_verifier, test_sync_idempotency, test_fraud_service).py
│   ├── main.py                                # FastAPI app + Mangum handler
│   ├── requirements.txt
│   └── .env
│
├── ml-models/
│   ├── edgeface/ (convert_to_tflite.py, MODEL_CARD.md)
│   ├── liveness/ (silent_face_pad/, MODEL_CARD.md)
│   └── benchmarks/ (oulu_npu/, field_set/)    # 50-100 real dust/glare/low-light captures
│
├── docs/
│   ├── adr/ (0001-lambda-vs-container, 0002-edgeface-variant, 0003-liveness-licensing).md
│   ├── trust-score.md  threat-model.md  dpdp-compliance.md  benchmarks.md
│
└── infra/ (template.yaml [SAM], deploy.sh)
```

---

## 16. Build order & milestones

### Phase 1 — MVP (make this bulletproof first)
1. Scaffold monorepo + `shared/` zod schemas + lint/format/test config.
2. **`backend`:** FastAPI with `/health`, `/enroll`, `/sync`, `/employees`, `/attendance`, `/audit` against DynamoDB Local.
3. **`frontend`:** camera → BlazeFace detect/align → EdgeFace embed → 1:1 match → passive liveness → trust score → hash-chain ledger → encrypted SQLite. **Offline only first.**
4. Sync engine + durable-write-then-purge + conflict resolution.
5. **`admin-dashboard`:** layout/nav → Overview (mock → wired) → Attendance Analytics + export → Trust Monitoring → Audit Logs.
6. Integration test: enroll → mark attendance offline → reconnect → sync → see it on dashboard.

### Phase 2 (only after MVP is solid)
Fraud forensics (cross-site/multi-device/duplicate), anomaly model, Fraud Alerts page, Reports, iOS hardening.

### Explicitly out for now
1:N identification, multi-sector config, anything not above.

---

## 17. Coding conventions

- TypeScript strict; Python type hints + mypy. zod ↔ Pydantic kept in sync via `shared/`.
- **No secrets in code** (`.env` + secrets manager). **All thresholds/weights/model versions live in config, never inline literals.**
- One ADR per non-trivial decision in `docs/adr/`.
- **Required tests:** hash-chain integrity, sync idempotency, trust-score banding, embedding encryption round-trip.
- Single seam for demo auth (`security/auth.py`) so production auth is a contained re-add.

---

## 18. Deployment & AWS cost reality

- **For the hackathon, prefer local-first:** DynamoDB Local + FastAPI on localhost. AWS is the "it scales" story, not a demo requirement.
- **If deploying to AWS:**
  - **Always-Free (perpetual):** Lambda 1M req + 400k GB-s/mo; DynamoDB 25 GB + 25 RCU/WCU + 200M req/mo; S3 5 GB. Demo usage is a rounding error of these.
  - **API Gateway is NOT always-free** — use **HTTP API** (cheaper than REST); it draws on the 12-month legacy trial or the post-2025-07-15 $200 credit plan depending on account age.
  - **Real billing risks** are not the services: CloudWatch log accumulation, data egress, and leaving resources running. **Set a $1 budget alert before launch; set log retention; tear everything down after the event.**

---

## 19. Open decisions (ADRs to resolve)

1. **EdgeFace-XS vs -S** — pick by on-device benchmark (accuracy on field set vs latency on target mid-range Androids).
2. **Lambda vs containerized FastAPI** — default Lambda+Mangum for cost; container if local/CI simplicity wins. One ADR.
3. **Passive PAD licensing** — open-source vs commercial SDK if an ISO/iBeta certification path is later required.
4. **Trust thresholds** — defaults in §11 must be tuned on labeled genuine/impostor + spoof data.
5. **Geofence radius** per worksite type.

---

## 20. Glossary

- **PAD** — Presentation Attack Detection (anti-spoofing).
- **Passive liveness** — liveness inferred without user action (texture/reflection).
- **Active liveness** — challenge-response (blink, head-turn).
- **1:1 verification** — confirm a claimed identity (ID + face).
- **1:N identification** — find identity among many (**not used here**).
- **Hash-chain ledger** — records linked by `SHA256(prev_hash + fields)` for tamper evidence.
- **Embedding** — fixed-length vector representing a face for matching.
- **Model inversion** — reconstructing input (a face) from a model output (an embedding).
- **DPDP Act 2023** — India's Digital Personal Data Protection Act.

---

## Build Guardrails (quick reference for AI tools)

These are the **hard constraints** any code generator (Kiro, Claude, Copilot, etc.) must respect:

| # | Rule |
|---|---|
| G1 | Build in §16 order. **No Phase 2 code until Phase 1 runs end-to-end.** |
| G2 | Face matching is **1:1 only**. Never implement 1:N. |
| G3 | Fraud detection (cross-site/multi-device/duplicate) is **server-side, post-sync**. Never label it "offline fraud detection". |
| G4 | GPS capture must work **offline** — never gate location on network. |
| G5 | Use the term **"Workforce Identity Profile"** — never "Digital Twin". |
| G6 | Trust Score is the **deterministic §11 formula**. Server **stores**, never recomputes. |
| G7 | Raw face images **never persisted, never leave device**. Only encrypted 512-d embedding stored. |
| G8 | DPDP consent captured **before** any biometric capture. |
| G9 | Ledger is hash-chained `SHA256(prev_hash + canonical_json(fields))`. **Never purge local records on unconfirmed sync.** |
| G10 | DB key in Keystore/Keychain — **never hardcoded**. Embeddings AES-256-GCM. |
| G11 | Passive liveness first; active escalation **only on borderline**. Never chain gestures on happy path. |
| G12 | Happy-path auth **<1s**; model footprint target **<20 MB**. |
| G13 | All thresholds/weights/model versions in **config**, never inline literals. |
| G14 | `shared/` zod ↔ backend Pydantic are **one contract** — keep in sync. |
| G15 | Demo auth removed; `security/auth.py` is the **single seam** for re-adding it. Face auth (the product) stays. |
| G16 | Backend gateway = **HTTP API** (not REST). DynamoDB single-table. |
| G17 | Required tests: hash-chain integrity, sync idempotency, trust-score banding, embedding encryption round-trip. |
| G18 | EdgeFace-XS is the shipped recognizer; MobileFaceNet is **baseline-only**. |

---

*Source of truth: `nhai system archi doc.pdf` (NETRA AI — Project Context & System Architecture). This `context.md` is a faithful, complete transcription intended to drive code generation. If this file and the PDF ever diverge, reconcile to the PDF.*
