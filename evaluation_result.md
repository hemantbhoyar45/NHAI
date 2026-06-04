# Hackathon 7.0 — Project Evaluation Result

**Project:** NETRA AI — Secure Offline Facial Recognition & Liveness Detection for Remote Locations
**Evaluated against:** `hackathon_doc7.pdf` (Hackathon 7.0 problem statement, constraints, deliverables, rubric)
**Evaluation date:** 2026-06-04
**Submission window:** 2026-05-22 → **2026-06-05** ⚠️ *(≈1 day remaining at time of evaluation)*

> This is an evidence-based assessment using the committee's stated rubric. Scores separate **implemented & verified** capability from **claimed / target / unproven** capability. File references point to actual source.

---

## Overall Score: **71 / 100**

| # | Criterion | Weight | Score |
|---|-----------|:------:|:-----:|
| 1 | Innovation Level | 30 | **23** |
| 2 | Feasibility | 30 | **20** |
| 3 | Scalability & Sustainability | 20 | **14** |
| 4 | Presentation & Documentation | 20 | **14** |
| | **Total** | **100** | **71** |

**Verdict:** A genuinely strong, well-architected edge-AI + offline-ledger system with a real 3-model on-device pipeline and a working sync/purge backend. It loses marks against the rubric mainly on **unproven claims** (no measured latency/accuracy benchmarks, no Indian-demographic/lighting validation), an **incomplete cross-platform story** (no iOS build), a **mocked active-liveness challenge**, and **documentation that overstates model compression**.

---

## 1. Innovation Level — 23 / 30
*Rubric: efficiency of the edge AI model, compression techniques to keep size < 20 MB, effectiveness of offline liveness detection.*

**Strengths (verified):**
- Real **3-model on-device pipeline**, all running offline via `react-native-fast-tflite` + `react-native-vision-camera` worklets:
  - **BlazeFace** (detection) — `229 KB`
  - **EdgeFace-XS** (512-d embedding, 1:1 verification) — `7.49 MB`
  - **Silent-Face PAD** (passive anti-spoof) — `1.84 MB`
- **Total model payload ≈ 9.2 MB** — comfortably **under the 20 MB target** ✅ (`frontend/assets/models/`).
- Sound architectural choices documented in ADRs (`docs/adr/0002`, `0003`): EdgeFace-XS for 1:1 verification, open-source PAD to stay offline and license-free.
- Tiered **Trust Score engine** (face/liveness/device/behavior weights) escalating borderline scores — a thoughtful risk design (`frontend/src/features/auth-pipeline/TrustScoreEngine.ts`).

**Gaps (cost marks):**
- **Compression overstated.** ADR 0002 and `docs/benchmarks.md` claim EdgeFace-XS is "~300 KB INT8" and total payload "~2.34 MB." The actual `edgeface_xs.tflite` is **7.49 MB** — i.e. it is **not** INT8-quantized as documented. The footprint constraint is still met, but the *compression technique* (a scored sub-item) is not actually demonstrated.
- **Active liveness is mocked.** ADR 0003 specifies a blink/active-challenge fallback, but the frame processor in `frontend/src/screens/Authentication/ActiveChallengeScreen.tsx` is an **empty stub** with a **manual override button** — blink detection is not implemented. Only **passive** PAD (Silent-Face) is real.
- **Anti-spoof effectiveness unproven** — no APCER/BPCER measurements (benchmarks are targets only).

---

## 2. Feasibility — 20 / 30
*Rubric: ease of integration into the existing Datalake 3.0 React Native architecture; performance on mid-range devices (< 1 sec).*

**Strengths (verified):**
- Built in **React Native (Expo 54 / RN 0.81)** — the required framework. Clean, modular, TypeScript throughout with shared contracts (`shared/types/`).
- **Android build present and running** (`frontend/android/`), confirmed live this session (models load, enrollment + sync work end-to-end).
- Lightweight models make the **< 1 s budget plausible by design** (documented per-stage targets sum to ≈300–450 ms).

**Gaps (cost marks):**
- **No iOS build.** There is **no `frontend/ios/` project** — the prototype has only been built/run on Android. The doc explicitly requires a **cross-platform Android + iOS** prototype. The stack is iOS-capable, but iOS is **not demonstrated** (native deps — vision-camera frame processors, fast-tflite, worklets — require config that isn't in place).
- **< 1 s speed is unverified.** `docs/benchmarks.md` is explicitly labelled *"target benchmarks … actual field data will be populated post-deployment."* No measured latency on a real mid-range device.
- **Not integrated into Datalake 3.0.** The rubric asks for integration *into the existing Datalake 3.0 app*. This is a **standalone** app ("NETRA AI"), architecturally compatible but not actually embedded into Datalake 3.0.

---

## 3. Scalability & Sustainability — 14 / 20
*Rubric: reliability of the offline-to-online sync/purge mechanism; adaptability to diverse lighting/demographics.*

**Strengths (verified — this is the project's strongest engineering area):**
- **Offline-to-online sync + purge is implemented and working** (`frontend/src/features/sync/SyncManager.ts`, `SyncRepository.ts`):
  - Records written offline to a **tamper-evident SQLite hash-chain ledger** (G9), synced in batches to a **FastAPI + DynamoDB** backend, server-side **hash-chain verification**, then a **safe durable purge** (mark verified → purge) — exactly the deliverable.
- Backend includes durable persistence, **fraud detection**, **immutable audit logging**, **identity profiles**, and an **admin dashboard** (React/Vite) reading the synced data.
- Sync reliability was hardened during review (cross-language hash agreement, full-record persistence, numeric typing) and now round-trips correctly end-to-end.

**Gaps (cost marks):**
- **Adaptability to diverse lighting / Indian demographics is unaddressed.** No evidence of testing or tuning across harsh sunlight / low light / shadows, and no demographic validation set. EdgeFace-XS is used pre-trained; the cosine threshold calibration noted in ADR 0002 is not shown.
- Fraud/profile persistence relies on DynamoDB tables that must be provisioned (`scripts/create_tables.py`); durable but operationally dependent.

---

## 4. Presentation & Documentation — 14 / 20
*Rubric: clarity of source code, integration guides, final presentation.*

**Strengths (verified):**
- **Well-organized, readable source** — clear separation (frontend/backend/admin-dashboard/shared), typed contracts, meaningful naming.
- **Solid design docs:** ADRs (`docs/adr/`), `threat-model.md`, `dpdp-compliance.md`, `trust-score.md`, `benchmarks.md` — strong evidence of deliberate engineering and DPDP/security awareness.

**Gaps (cost marks):**
- **No top-level README / setup / integration guide.** A reviewer cloning the repo has no single entry point or "how to build & integrate" walkthrough (the rubric explicitly scores *integration guides*).
- **Benchmarks are targets, not measured**, and contain **inaccurate footprint numbers** (2.34 MB claimed vs 9.2 MB actual; 300 KB vs 7.49 MB for EdgeFace-XS). Inaccurate docs are a credibility risk in front of a committee.
- **No presentation deck found** (`.pptx`/`.pdf`) — a **mandatory deliverable**. Only the hackathon brief itself is present.

---

## Technical Constraints — Compliance Checklist

| # | Constraint | Status | Notes |
|---|-----------|:------:|-------|
| 1 | RN, Android **and** iOS | ⚠️ Partial | Android built & working; **no iOS build** |
| 2 | Model footprint ~20 MB | ✅ Pass | 9.2 MB total (well under) |
| 3 | Processing speed < 1 s | ❓ Unverified | Target only; no measured benchmark |
| 4 | Android 8.0+ / iOS 12+ / 3 GB RAM, no high-end GPU | ❓ Unverified | Plausible (lightweight TFLite); not benchmarked on a mid-range device |
| 5 | Accuracy > 95% + Indian demographics + varied lighting | ❌ Unproven | No accuracy benchmark, demographic set, or lighting tests |
| 6 | Open-source only + share source | ✅ Pass | BlazeFace, EdgeFace-XS, Silent-Face all open-source; full source in repo; no paid SDK |

## Mandatory Deliverables — Checklist

| Deliverable | Status | Notes |
|-------------|:------:|-------|
| Working prototype + source (Android + iOS, offline) | ⚠️ Partial | Android offline prototype works; iOS missing |
| 1a. Offline liveness (blink/smile/head-turn) | ⚠️ Partial | **Passive** PAD real; **active blink is a mock stub + manual button** |
| 1b. Sync & purge with AWS after connectivity | ✅ Done | Implemented, verified, hash-chain + safe purge |
| 2. Presentation + technical documentation | ⚠️ Partial | Good technical docs; **no `.pptx`/`.pdf` deck**, no integration guide |

---

## Top Risks / Discrepancies for the Committee
1. **Active liveness is not implemented** (mock + manual button) — directly contradicts deliverable 1a and ADR 0003. Highest-impact gap.
2. **No iOS build** — fails the explicit Android **+** iOS requirement.
3. **Documentation overstates compression** (model 24× larger than claimed) — risks credibility if a judge inspects the assets.
4. **No measured benchmarks** for the headline claims (< 1 s, > 95% accuracy).
5. **No presentation deck** — a mandatory deliverable.

## Prioritized Recommendations (≈1 day to deadline — quick wins first)
1. **Create the presentation deck** (mandatory, fastest 20-mark lever).
2. **Add a top-level `README.md`** with build/run/integration steps for both platforms (scores directly under "integration guides").
3. **Fix `docs/benchmarks.md` + ADR 0002** to reflect the **actual** 9.2 MB / 7.49 MB figures — accurate-but-modest beats impressive-but-false in front of judges.
4. **Record one real measurement** of end-to-end latency on a physical Android device (even a single number with a screen-recording makes "< 1 s" defensible).
5. **Implement a minimal real blink check** (EAR from existing landmarks) OR clearly relabel the active challenge as "demo/manual" so it isn't presented as automated.
6. If at all possible, **run an iOS prebuild** (`npx expo prebuild -p ios`) and demonstrate launch, even without full device testing, to claim cross-platform.

---

*Scores reflect what is demonstrably built versus claimed, per the rubric. The core engineering (edge pipeline + offline hash-chain ledger + verified sync/purge) is strong; the deductions are concentrated in unproven claims, platform completeness, and submission packaging — most of which are recoverable before the deadline.*
