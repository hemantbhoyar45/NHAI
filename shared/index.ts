/**
 * shared/index.ts
 * Single barrel export for all shared contracts.
 *
 * Import in frontend:  import { AttendanceRecord, ... } from '../../shared'
 * Import in backend:   generated Pydantic schemas mirror these shapes.
 */

// Types
export * from './types/employee';
export * from './types/attendance';
export * from './types/trust';
export * from './types/device';
export * from './types/fraud';
export * from './types/identityProfile';
export * from './types/audit';

// Constants
export * from './constants/trustBands';
export * from './constants/geofence';
