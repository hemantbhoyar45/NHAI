Let me read the existing code before planning, so the plan is grounded in what's actually there.

I'll systematically gather the full content of all the files you specified. Let me start by listing the directories to ensure I get everything, then read the files in batches.

Now let me list the auth-pipeline and ledger subdirectories:

Perfect! Now I'll read all the files you specified in batches:

Perfect! Now let me compile all the file contents into a comprehensive response. Let me call the subagentResponse to return all this information.

Now I'll provide the final response with all files:

Now I have a complete picture. Here is the full, grounded execution plan:

---

# NETRA AI — Phase 1 Completion Plan

## Current Reality (from code audit)

**Frontend strong side:** The real ML pipeline (`useFacePipeline.ts`) is production-quality — BlazeFace → SilentFace liveness → EdgeFace embeddings → TrustScoreEngine → SQLite ledger with SHA-256 hash chain. This is genuinely working.

**Gaps:** Services are stubs (`EdgeFaceService` returns random numbers — it's bypassed by `useFacePipeline`), sync is fake (just flips DB flag), security layer is empty, API layer is empty, no shared contracts, no admin dashboard.

**Backend partial:** `/attendance`, `/dashboard`, `/health` work. Missing: `/enroll`, `/sync` (with chain verification), `/employees`, `/audit`.

---

## Execution Plan — 6 Steps in Order

---

### Step 1 — Shared Contracts (1 day)
*All downstream work depends on this. Nothing else before it.*

**Create `shared/` at workspace root:**
```
shared/
  types/
    employee.ts       ← zod schema + TypeScript type
    attendance.ts     ← zod schema + TypeScript type  
    device.ts
    trust.ts
    fraud.ts          ← stub (Phase 2 shape defined now)
    identityProfile.ts
  constants/
    trustBands.ts     ← ACCEPT=80, ESCALATE=60-79, REJECT<60
    geofence.ts       ← default radius stubs
  index.ts
```

**Frontend types to migrate:** `Attendance.ts`, `Employee.ts`, `auth-pipeline.ts` types that overlap — replace with imports from `shared/`.

**Backend Pydantic schemas** (`backend/app/schemas/`) aligned to the same shapes — currently `AttendanceCreate` is incomplete (missing `record_hash`, `prev_hash`, `geo`, `trust_score`).

---

### Step 2 — Backend: Complete API Surface (1–2 days)

**2a. Fix schemas** — `backend/app/schemas/` currently only has `__init__.py`. Add:

- `attendance_schema.py` — `AttendanceRecord` (full fields from §10), `SyncBatch`, `SyncResponse`, `SyncBatchItem`
- `employee_schema.py` — `EmployeeCreate`, `EmployeeResponse`, `DeviceCreate`
- `trust_schema.py` — `TrustLog`
- `audit_schema.py` — `AuditLogEntry`

**2b. Add models** — `backend/app/models/` — Pydantic models matching DynamoDB item shapes.

**2c. New repositories:**
- `employee_repo.py` — put_item, get_item, scan by status
- `sync_repo.py` — batch write verified records
- `audit_repo.py` — append-only put

**2d. New services:**
- `employee_service.py` — enroll(), get(), list()
- `sync_service.py` — `ingest_batch(records)`: verify hash-chain continuity → write → return verified IDs
- `ledger_verifier.py` — `verify_chain(records)`: SHA-256 re-computation and chain validation
- `audit_service.py` — `log(actor, action, target)`

**2e. New API endpoints:**
- `employee.py` — `POST /enroll`, `GET /employees`, `GET /employees/{id}`
- `sync.py` — `POST /sync` (the critical endpoint — verifies chain, batch-writes, returns verified IDs)
- `audit.py` — `GET /audit`
- Update `dashboard.py` — wire `GET /dashboard/overview` to return real KPIs

**2f. Add DynamoDB table for employees** — update `config.py` and `dynamodb.py` with `DYNAMODB_EMPLOYEE_TABLE` and `DYNAMODB_DEVICE_TABLE`.

**2g. Demo security stub** — `backend/app/security/auth.py` (returns hardcoded demo user), `rbac.py` (role toggle).

---

### Step 3 — Frontend: Security + API + Sync (1–2 days)

**3a. Security layer** (`frontend/src/security/`):
- `EncryptionService.ts` — AES-256-GCM for embedding storage using `expo-crypto` (already a dep)
- `KeystoreService.ts` — wrap `expo-secure-store` for DB key + device key custody
- `EmbeddingProtection.ts` — encrypt/decrypt the 512-d float array before writing to `BiometricVault`

**3b. BiometricVault upgrade** — Currently stores embeddings in plain AsyncStorage. Migrate to encrypted storage via `KeystoreService` + `EncryptionService`.

**3c. API layer** (`frontend/src/api/`):
- `apiClient.ts` — axios instance pointing at `EXPO_PUBLIC_API_URL`
- `employeeApi.ts` — `enroll()`, `getEmployee()`
- `attendanceApi.ts` — `getHistory()`
- `syncApi.ts` — `pushBatch(records)` → POST `/sync`

**3d. Sync engine** (`frontend/src/features/sync/`):
- `SyncManager.ts` — orchestrates: fetch pending from ledger → sign batch → call `syncApi.pushBatch()` → mark verified → purge only on confirmed response (G9)
- `QueueManager.ts` — SQLite queue CRUD (pending → synced → verified)
- `BackgroundSync.ts` — hooks into `useNetwork` to trigger `SyncManager` when connectivity returns
- `ConflictResolver.ts` — idempotent: server-authoritative, duplicate `record_id` = no-op

**3e. Location** (`frontend/src/features/location/`):
- `GeoCaptureService.ts` — `expo-location` GPS capture (offline GPS, G4). Replace hardcoded `{ lat: 28.7041, lng: 77.1025 }` in `FaceAuthentication.tsx`
- `GeofenceService.ts` — compare captured coords against worksite radius, set a local flag

**3f. Hooks** (`frontend/src/hooks/`):
- `useNetwork.ts` — NetInfo subscription
- `useLocation.ts` — GPS permission + capture
- `usePermissions.ts` — camera + location permissions
- `useCamera.ts` — thin wrapper already handled by VisionCamera

**3g. Wire enrollment to backend** — `CaptureFace.tsx` currently just stores to `BiometricVault`. After average-pooling the captured embeddings, also call `employeeApi.enroll()` when online (or queue for later sync).

---

### Step 4 — Frontend: Complete Remaining Screens (0.5 day)

**4a. `AttendanceScreen.tsx`** — currently missing from `Attendance/`. Add a simple "Mark Attendance" trigger screen that routes to `FaceAuth`.

**4b. `SyncStatusScreen.tsx`** — already exists. Wire it to real `AttendanceLedger.getSyncStats()` and `SyncManager.syncPending()` instead of the mock.

**4c. `DashboardScreen.tsx`** — wire to `attendanceApi.getHistory()` + `GET /dashboard/overview` when online; show local ledger stats when offline.

**4d. Fix geo** — replace hardcoded coords in `FaceAuthentication.tsx` with `useLocation` hook.

**4e. Device binding** — generate UUID on first launch, store in `KeystoreService`. Replace `'pending_device_binding'` placeholder in `AttendanceLedger.writeSecureRecord()`.

---

### Step 5 — Admin Dashboard (1–2 days)

Scaffold `admin-dashboard/` from scratch using Vite + React + TypeScript + Tailwind + shadcn/ui.

**5a. Bootstrap:**
```bash
npm create vite@latest admin-dashboard -- --template react-ts
cd admin-dashboard && npm install tailwindcss shadcn-ui recharts @tanstack/react-query @tanstack/react-table axios
```

**5b. Layout** — sidebar nav (Overview, Attendance, Trust, Audit), top bar with demo user badge.

**5c. Pages in priority order:**

| Page | What it shows | API |
|---|---|---|
| `OverviewPage.tsx` | KPI cards (total attendance, avg trust score, low-trust count, pending sync), attendance trend chart | `GET /dashboard/overview` |
| `AttendanceAnalyticsPage.tsx` | Filterable table (employee, timestamp, trust score, geo, sync status), CSV export | `GET /attendance` |
| `TrustMonitoringPage.tsx` | Trust score histogram, time-series line chart, low-trust drill-down | `GET /attendance` aggregated |
| `AuditLogsPage.tsx` | Read-only immutable log table | `GET /audit` |

**5d. API client** — typed axios wrapper pointing at backend.

**5e. `demoSession.ts`** — hardcoded demo user/role, no login screen (§14).

Phase 2 pages (`FraudAlerts`, `WorkforceInsights`, `Reports`, `Settings`) — scaffold routes with "Coming in Phase 2" placeholders so navigation is complete.

---

### Step 6 — Integration Test + Required Tests (0.5 day)

**6a. End-to-end smoke test (manual):**
1. Launch backend (`uvicorn main:app --reload`)
2. Open app on emulator — go through Consent → Enrollment → CaptureFace
3. Navigate to FaceAuth → verify → trust score → ledger write confirmed
4. Tap sync — `SyncManager` fires → `POST /sync` → backend verifies chain → records marked `verified`
5. Open admin dashboard → see record appear in Attendance Analytics

**6b. Required unit tests (§17 G17):**
- `frontend/__tests__/ledger.test.ts` — hash-chain integrity: verify `calculateRecordHash` produces deterministic output; verify chain break is detectable
- `frontend/__tests__/trustScore.test.ts` — banding: scores ≥80 → HIGH_TRUST, 60–79 → ESCALATE, <60 → REJECT
- `frontend/__tests__/encryption.test.ts` — AES-256-GCM round-trip: encrypt → decrypt → identical embedding
- `backend/tests/test_ledger_verifier.py` — server-side chain verification
- `backend/tests/test_sync_idempotency.py` — duplicate `record_id` in `/sync` is a no-op

---

## Dependency Order & Timeline

```
Day 1:   Step 1 (shared contracts)
Day 2-3: Step 2 (backend API) + Step 3a-3d (frontend security + API + sync)  
Day 4:   Step 3e-3g (location, hooks, enrollment wiring) + Step 4 (screen fixes)
Day 5-6: Step 5 (admin dashboard)
Day 7:   Step 6 (integration test + unit tests)
```

**Hard blockers in order:**
1. `shared/` schemas must exist before any API or frontend type changes
2. Backend `/sync` with chain verification before frontend sync engine
3. Frontend sync engine before `SyncStatusScreen` can be wired
4. All backend endpoints before admin dashboard can be wired

---

