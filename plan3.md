Now let me also check the current state of the codebase to understand what's actually been done vs what's pending:

Now let me check what's missing in the backend and shared folder:

Now I have a thorough understanding of the entire codebase. Here's the complete audit:

---

## NETRA AI — Complete Remaining Work Audit

---

### WHAT IS DONE (do not re-do)

**shared/**
- All 7 zod type files exist and are complete (attendance, employee, device, trust, fraud, audit, identityProfile)
- constants/ (trustBands.ts, geofence.ts) done
- index.ts barrel export done

**backend/**
- All schemas complete: attendance_schema.py, employee_schema.py, trust_schema.py, audit_schema.py, fraud_schema.py
- All repositories complete: employee_repo.py, sync_repo.py, audit_repo.py, attendance_repo.py
- All services complete: sync_service.py, ledger_verifier.py, audit_service.py, attendance_service.py
- All API routes wired: employee.py, sync.py, audit.py, attendance.py, dashboard.py, health.py
- DI wiring in dependencies.py done
- main.py with CORS and router setup done
- config.py with all DynamoDB table names done
- Tests written: test_ledger_verifier.py and test_sync_idempotency.py are comprehensive

**admin-dashboard/**
- OverviewPage.tsx — KPI cards, area chart, bar chart, recent escalations panel — DONE
- AttendancePage.tsx — filterable table, CSV export, detail modal with hash audit — DONE
- TrustPage.tsx — histogram, band breakdown, flagged cases table — DONE
- AuditPage.tsx — searchable immutable log table, detail modal — DONE
- PlaceholderPage.tsx — Phase 2 stubs for fraud/workforce/reports/settings — DONE
- Sidebar.tsx — full nav with Phase 2 preview section — DONE
- Header.tsx — DONE
- App.tsx — routing wired — DONE
- api.ts — typed axios wrapper with graceful fallback mock data — DONE

---

### REMAINING WORK — PHASE 1

---

**BACKEND BUGS TO FIX (blocking runtime)**

1. employee_service.py enroll() — references `data.device_public_key` but EnrollRequest schema field is `public_key`. Will throw AttributeError at runtime. Fix: change `data.device_public_key` → `data.public_key`.

2. employee_service.py — EmployeeResponse constructor called with `device_id` field but EmployeeResponse (which extends EmployeeBase) has no `device_id` field. Fix: either remove `device_id` from the EmployeeResponse call, or add a `device_id: Optional[str]` field to EmployeeResponse in employee_schema.py.

3. employee_service.py list_employees() — same EmployeeResponse constructor issue; `device_id="unknown"` will fail validation.

4. employee.py router — `@router.get("s", ...)` is a bug. The route is `/employee` + `s` = `/employees`. Should be `@router.get("/employees", ...)` with the full prefix. Currently the employee router is prefixed `/employee` so the list route is `/employees` only if the path is `"/s"` — this is fragile and was clearly unintentional. Fix by restructuring to match the `/api/v1/employees` contract from §12.

5. The backend has no `DYNAMODB_FRAUD_TABLE` in config.py or DynamoDBClient. Not needed for Phase 1 (fraud is Phase 2) but the fraud_schema is imported in __init__.py — this is fine as-is.

6. backend/__init__.py api router does NOT include a fraud router — correct for Phase 1.

---

**BACKEND — MISSING: trust_recorder.py service**

The context.md requires `backend/app/services/trust_recorder.py` — a service that STORES the trust score from the sync batch. Currently sync_service.py writes attendance records but does NOT write a TrustLog entry to DynamoDB. Per G6: "Server STORES trust; never recomputes a different value."

Missing work:
- Create `backend/app/repositories/trust_repo.py` — put_item to trust table
- Create `backend/app/services/trust_recorder.py` — receives the ingested attendance records, writes TrustLog entries
- Wire trust_recorder into sync_service.ingest_batch() — after successful batch_write, call trust_recorder for each verified record
- Add `get_trust_repo` and `get_trust_recorder` to dependencies.py
- SyncService constructor needs trust_recorder injected OR call it directly

---

**BACKEND — MISSING: GET /employees/{id} returns device_id**

Currently get_employee() returns `device_id="unknown"`. The employee_repo needs a method to also fetch the device for that employee (by scanning device table by employee_id), and return it in the response. Low priority but it's a real data gap.

---

**BACKEND — TESTS: conftest.py must be verified runnable**

The tests reference `from tests.conftest import GENESIS_HASH, build_chain, make_record, _compute_hash` and fixtures like `single_valid_record`, `valid_chain_3`, `valid_chain_10`, `mock_sync_repo`. The conftest.py needs to export all of these. Check it is complete and matches the hash algorithm in ledger_verifier.py (pipe-separated canonical string). Run `pytest backend/tests/` to confirm.

---

**FRONTEND — ENTIRE SECTION NOT YET BUILT**

The frontend React Native app is referenced in plan2.md as having a working ML pipeline (useFacePipeline.ts, AttendanceLedger with hash chain, TrustScoreEngine), but the following frontend work from plan2.md Step 3 and 4 is not yet reflected in the codebase visible here:

**3a. Security layer** — `frontend/src/security/`:
- EncryptionService.ts — AES-256-GCM for embedding storage (expo-crypto)
- KeystoreService.ts — expo-secure-store for DB key and device key
- EmbeddingProtection.ts — encrypt/decrypt 512-d float array before writing to BiometricVault

**3b. BiometricVault** — migrate from plain AsyncStorage to encrypted storage via KeystoreService + EncryptionService

**3c. API layer** — `frontend/src/api/`:
- apiClient.ts — axios instance pointing at EXPO_PUBLIC_API_URL
- employeeApi.ts — enroll(), getEmployee()
- attendanceApi.ts — getHistory()
- syncApi.ts — pushBatch(records) → POST /sync

**3d. Sync engine** — `frontend/src/features/sync/`:
- SyncManager.ts — fetch pending from ledger → sign batch → call syncApi.pushBatch() → mark verified → purge only on confirmed response (G9)
- QueueManager.ts — SQLite queue CRUD (pending → synced → verified)
- BackgroundSync.ts — hooks into useNetwork to trigger SyncManager when connectivity returns
- ConflictResolver.ts — idempotent, server-authoritative, duplicate record_id = no-op

**3e. Location** — `frontend/src/features/location/`:
- GeoCaptureService.ts — expo-location GPS capture (offline GPS, G4)
- GeofenceService.ts — compare coords against worksite radius, set local flag
- Replace hardcoded `{ lat: 28.7041, lng: 77.1025 }` in FaceAuthentication.tsx

**3f. Hooks** — `frontend/src/hooks/`:
- useNetwork.ts — NetInfo subscription
- useLocation.ts — GPS permission + capture
- usePermissions.ts — camera + location permissions

**3g. Wire enrollment to backend** — CaptureFace.tsx currently stores to BiometricVault only; needs to also call employeeApi.enroll() when online (or queue for later sync)

**4a. AttendanceScreen.tsx** — missing from Attendance/ folder. Simple "Mark Attendance" trigger screen that routes to FaceAuth

**4b. SyncStatusScreen.tsx** — wire to real AttendanceLedger.getSyncStats() and SyncManager.syncPending() instead of mock

**4c. DashboardScreen.tsx** — wire to attendanceApi.getHistory() and GET /dashboard/overview when online; show local ledger stats when offline

**4d. Fix geo** — replace hardcoded coords in FaceAuthentication.tsx with useLocation hook

**4e. Device binding** — generate UUID on first launch, store in KeystoreService; replace 'pending_device_binding' placeholder in AttendanceLedger.writeSecureRecord()

**Frontend unit tests still needed:**
- frontend/__tests__/encryption.test.ts — AES-256-GCM round-trip: encrypt → decrypt → identical embedding

(hash-chain and trust-score tests may already exist — verify against the actual frontend test files)

---

**INTEGRATION TEST — NOT YET DONE**

End-to-end smoke test (from plan2.md Step 6a):
1. Launch backend: `uvicorn main:app --reload`
2. Open app on emulator → Consent → Enrollment → CaptureFace
3. FaceAuth → verify → trust score → ledger write confirmed
4. Tap sync → SyncManager fires → POST /sync → backend verifies chain → records marked verified
5. Open admin dashboard → see record appear in Attendance Analytics

---

### PHASE 2 WORK (do not start until Phase 1 runs end-to-end per G1)

---

**Backend — fraud_service.py and anomaly_service.py**

Create `backend/app/services/fraud_service.py`:
- duplicate_check(employee_id, timestamp_window) — detects same employee attending twice in a short window
- multi_device_check(employee_id) — detects same employee syncing from multiple device_ids
- cross_site_check(records) — detects geographically impossible attendance (two locations that can't be reached in the elapsed time)
- suspicious_pattern_check(employee_id) — detects attendance at unusual hours or unusual sites

Create `backend/app/services/anomaly_service.py`:
- build_baseline(employee_id) — compute typical_hours, sites_seen, trust_history from history
- detect_anomaly(record, baseline) — flag "right face, wrong pattern" cases

Create `backend/app/repositories/fraud_repo.py`:
- put_flag(item)
- scan_open_flags()
- update_flag_status(flag_id, status)

Create `backend/app/api/fraud.py`:
- GET /fraud/flags — list fraud flags with severity, evidence, status
- PATCH /fraud/flags/{flag_id} — review/dismiss a flag

Wire fraud router into `backend/app/api/__init__.py`.

Add `DYNAMODB_FRAUD_TABLE` to config.py and DynamoDBClient.

---

**Backend — analytics_service.py and reports**

Create `backend/app/services/analytics_service.py`:
- per_site_breakdown(date_range) — attendance counts per worksite
- per_shift_breakdown(date_range) — attendance per shift window
- trust_timeseries(employee_id) — trust score over time

Create `backend/app/api/reports.py`:
- POST /reports — generate date-range report → upload to S3 → return presigned download URL

Create `backend/aws/s3_service.py`:
- upload_report(content, key) → S3
- generate_presigned_url(key) → URL

---

**Backend — IdentityProfile**

Create `backend/app/services/identity_profile_service.py`:
- upsert_profile(employee_id, record) — update devices_seen, sites_seen, trust_history, typical_hours, baseline_features
- get_profile(employee_id) → IdentityProfile

Create corresponding repository and wire into sync ingestion (called after successful batch_write).

---

**Frontend — behavior and anomaly layer**

`frontend/src/features/identityProfile/`:
- DeviceTracker.ts — track devices seen per employee
- BehaviorTracker.ts — record auth time patterns, site patterns
- AnomalyDetector.ts — flag deviation from baseline even when face matches

Wire w_behavior = 0.15 into TrustScoreEngine (renormalize w_face, w_liveness, w_device) and update weights_version.

---

**Admin Dashboard — Phase 2 pages (replace PlaceholderPage stubs)**

FraudAlertsPage.tsx:
- Flag list table with type, severity, related records, detected_at, current status
- Evidence panel (location map if cross_site, record diff if duplicate)
- Review / Dismiss action buttons
- Wire to GET /fraud/flags and PATCH /fraud/flags/{id}

WorkforceInsightsPage.tsx:
- Per-employee profile view: trust sparkline over time, anomaly flags, devices seen, sites seen
- Wire to GET /employees/{id} with identity profile

ReportsPage.tsx:
- Date-range picker
- Report type selector (attendance summary, trust report, fraud summary)
- Generate button → POST /reports → polling or immediate presigned URL
- Download link

SettingsPage.tsx:
- Trust threshold editor (reject threshold, escalate threshold) — changes are audited
- Geofence radius per worksite
- Role management display (admin / supervisor / auditor)

---

**ML models — out of scope for Phase 1 but required before shipping**

`ml-models/edgeface/convert_to_tflite.py` — convert EdgeFace-XS PyTorch → ONNX → TFLite INT8
`ml-models/edgeface/MODEL_CARD.md` — calibrated decision threshold (cosine ≈ 0.36, must be re-tuned on genuine/impostor set)
`ml-models/liveness/silent_face_pad/` — PAD model
`ml-models/liveness/MODEL_CARD.md` — OULU-NPU APCER/BPCER benchmarks
`ml-models/benchmarks/` — 50-100 real dust/glare/low-light field captures for accuracy benchmark

---

**Docs — required by context.md**

- docs/trust-score.md — document weights, thresholds, calibration rationale
- docs/threat-model.md — embedding inversion mitigation approach
- docs/dpdp-compliance.md — consent flow, retention policy, deletion-on-exit
- docs/benchmarks.md — accuracy numbers from field benchmark set
- docs/adr/0001-lambda-vs-container.md
- docs/adr/0002-edgeface-variant.md (XS vs S decision)
- docs/adr/0003-liveness-licensing.md

---

**infra/ — not yet built**

- infra/template.yaml — AWS SAM template for Lambda + API Gateway (HTTP API, not REST per G16) + DynamoDB tables + S3 bucket
- infra/deploy.sh — deploy script

---

### PRIORITY ORDER FOR IMMEDIATE NEXT STEPS

1. Fix the two runtime bugs in employee_service.py (device_public_key field name, EmployeeResponse constructor)
2. Fix employee.py router path bug ("/s" → "/employees" or restructure prefix)
3. Create trust_recorder.py and trust_repo.py, wire into sync_service
4. Run backend tests: `cd backend && pytest tests/` — confirm all pass
5. Build frontend security layer (EncryptionService, KeystoreService, EmbeddingProtection)
6. Build frontend API layer and SyncManager
7. Build GeoCaptureService, fix hardcoded geo in FaceAuthentication.tsx
8. Add AttendanceScreen.tsx
9. Run full integration smoke test end-to-end
10. Only after smoke test passes → start Phase 2