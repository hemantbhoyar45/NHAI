import axios from 'axios';

// In dev, baseURL is '' so requests go through the Vite proxy (vite.config.ts -> :8002).
// In production builds (no proxy), set VITE_API_URL to the backend origin,
// e.g. VITE_API_URL=http://192.168.31.23:8002 in a .env file.
const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 10000,
});

export interface AttendanceRecord {
  record_id: string;
  employee_id: string;
  device_id: string;
  timestamp: string;
  geo: {
    lat: number;
    lng: number;
    accuracy_m: number;
  };
  trust_score: number;
  face_match_score: number;
  liveness_score: number;
  liveness_mode: 'passive' | 'passive+active';
  prev_hash: string;
  record_hash: string;
  sync_status: 'pending' | 'synced' | 'verified';
}

export interface DashboardMetrics {
  attendance_count: number;
  trust_statistics: {
    median_trust_score: number;
    verified_low_risk: number;
    detected_high_risk: number;
  };
}

export interface AuditLog {
  audit_id: string;
  actor_role: 'admin' | 'supervisor' | 'auditor' | 'system';
  actor_id: string;
  action: string;
  target: string;
  before: any;
  after: any;
  at: string;
}

export const fetchDashboardMetrics = async (): Promise<DashboardMetrics> => {
  const res = await API.get<DashboardMetrics>('/api/v1/dashboard');
  return res.data;
};

export const fetchAttendanceRecords = async (): Promise<AttendanceRecord[]> => {
  const res = await API.get<AttendanceRecord[]>('/api/v1/attendance');
  return res.data;
};

export const fetchAuditLogs = async (): Promise<AuditLog[]> => {
  const res = await API.get<AuditLog[]>('/api/v1/audit');
  return res.data;
};
