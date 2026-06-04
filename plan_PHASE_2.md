# NETRA AI — Phase 2 Implementation Plan

## Objective
Implement Phase 2 features as defined in `context.md`, which include server-side fraud forensics, behavioral anomaly modeling (Workforce Identity Profile), report generation, and wiring the Phase 2 pages in the admin dashboard.

## 1. Backend: Fraud Forensics & Identity Profiles

### 1.1 Repositories
*   **`fraud_repo.py`**: CRUD operations for `FraudFlag` (put_flag, scan_open_flags, update_flag_status).
*   **`identity_profile_repo.py`**: Store and retrieve employee identity profiles.

### 1.2 Services
*   **`identity_profile_service.py`**: `upsert_profile()` to track devices seen, sites seen, and typical hours.
*   **`anomaly_service.py`**: `detect_anomaly()` to compare a new record against the baseline in the identity profile.
*   **`fraud_service.py`**: 
    *   `duplicate_check()`: Same employee in a short window.
    *   `multi_device_check()`: Same employee using multiple devices.
    *   `cross_site_check()`: Impossible travel between geo-locations.
    *   `suspicious_pattern_check()`: Relies on `anomaly_service`.
*   **`analytics_service.py`** & **`s3_service.py`**: For generating and storing reports.

### 1.3 API Routes
*   **`fraud.py`**: `GET /fraud/flags`, `PATCH /fraud/flags/{flag_id}`.
*   **`reports.py`**: `POST /reports` (generates CSV, uploads to mock S3, returns URL).

## 2. Frontend (Mobile): Behavior & Anomaly Tracking

### 2.1 Identity Profile Module
*   Create `frontend/src/features/identityProfile/AnomalyDetector.ts` to compute a local `behaviorScore` (0 to 1).
*   Update `TrustScoreEngine.ts`: Enable `w_behavior = 0.15` and renormalize other weights (`w_face=0.40, w_liveness=0.30, w_device=0.15`).

## 3. Admin Dashboard: Phase 2 Pages

### 3.1 Fraud Alerts Page
*   Implement `FraudAlertsPage.tsx` to list flags and provide review/dismiss actions.

### 3.2 Workforce Insights Page
*   Implement `WorkforceInsightsPage.tsx` to view per-employee trust sparklines and identity profile data.

### 3.3 Reports & Settings Pages
*   Implement `ReportsPage.tsx` to trigger the backend `/reports` endpoint.
*   Implement `SettingsPage.tsx` for trust threshold configuration.

## Execution Order
1. Backend Models, Schemas, and Repositories for Fraud & Identity Profile.
2. Backend Services for Fraud Detection & Anomaly Detection.
3. Backend API Routes for Fraud & Reports.
4. Mobile App Trust Score adjustments for Behavior.
5. Admin Dashboard wiring for Phase 2 pages.
