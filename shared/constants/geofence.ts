/**
 * shared/constants/geofence.ts
 * Geofence defaults (§7.8, ADR #5).
 * G4: GPS capture is offline — never gated on network.
 * G13: Radii live here, not inline.
 *
 * Final values depend on ADR #5 (geofence radius per worksite type).
 * Override per-worksite via the Settings page (Phase 2).
 */

/** Default geofence radii in metres by worksite type */
export const GEOFENCE_RADIUS_M = {
  HIGHWAY_SITE: 500,          // large linear corridor
  BRIDGE_CONSTRUCTION: 200,
  URBAN_ROAD: 100,
  TOLL_PLAZA: 50,
  DEFAULT: 300,
} as const;

/** GPS accuracy floor — records below this are flagged (not rejected) */
export const GPS_ACCURACY_FLAG_THRESHOLD_M = 100;

/** Genesis hash used for the very first attendance record on a new device */
export const LEDGER_GENESIS_HASH = 'NETRA_GENESIS_0000000000000000000000000000000000000000000000000000000000000000' as const;
