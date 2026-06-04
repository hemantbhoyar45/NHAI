import axios from 'axios';

// Defaults to standard Vite proxy configured in vite.config.ts
const API = axios.create({
  baseURL: '',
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
  try {
    const res = await API.get<DashboardMetrics>('/api/v1/dashboard');
    return res.data;
  } catch (err) {
    console.warn('Backend overview fetch failed, utilizing dashboard fallback data.', err);
    // Dynamic mock fallback for offline dashboard preview
    return {
      attendance_count: 142,
      trust_statistics: {
        median_trust_score: 94,
        verified_low_risk: 135,
        detected_high_risk: 7,
      },
    };
  }
};

export const fetchAttendanceRecords = async (): Promise<AttendanceRecord[]> => {
  try {
    const res = await API.get<AttendanceRecord[]>('/api/v1/attendance');
    return res.data;
  } catch (err) {
    console.warn('Backend attendance fetch failed, utilizing fallback records.', err);
    // Dynamic mock fallback for offline attendance preview
    return [
      {
        record_id: 'a0b1c2d3-e4f5-6789-0123-456789abcdef',
        employee_id: 'EMP-9021',
        device_id: 'dev-992-x81',
        timestamp: new Date().toISOString(),
        geo: { lat: 28.5355, lng: 77.3910, accuracy_m: 4.8 },
        trust_score: 95,
        face_match_score: 0.92,
        liveness_score: 0.98,
        liveness_mode: 'passive',
        prev_hash: 'genesis_hash_0000000000',
        record_hash: '8f7d6a5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e',
        sync_status: 'verified',
      },
      {
        record_id: 'b1c2d3e4-f5a6-7890-1234-567890abcdef',
        employee_id: 'EMP-4481',
        device_id: 'dev-103-a22',
        timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
        geo: { lat: 28.5354, lng: 77.3912, accuracy_m: 6.2 },
        trust_score: 54, // Escalated
        face_match_score: 0.52,
        liveness_score: 0.44,
        liveness_mode: 'passive',
        prev_hash: '8f7d6a5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e',
        record_hash: 'c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e8f7d6a5c4b3a2f1e0d9',
        sync_status: 'verified',
      },
      {
        record_id: 'c2d3e4f5-a6b7-8901-2345-678901abcdef',
        employee_id: 'EMP-7711',
        device_id: 'dev-544-p09',
        timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
        geo: { lat: 28.7041, lng: 77.1025, accuracy_m: 12.0 },
        trust_score: 87,
        face_match_score: 0.88,
        liveness_score: 0.91,
        liveness_mode: 'passive',
        prev_hash: 'c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e8f7d6a5c4b3a2f1e0d9',
        record_hash: 'a0b1c2d3e4f567890123456789abcdefa0b1c2d3e4f567890123456789abcdef',
        sync_status: 'verified',
      }
    ];
  }
};

export const fetchAuditLogs = async (): Promise<AuditLog[]> => {
  try {
    const res = await API.get<AuditLog[]>('/api/v1/audit');
    return res.data;
  } catch (err) {
    console.warn('Backend audit fetch failed, utilizing fallback audit logs.', err);
    // Dynamic mock fallback for offline audit logs
    return [
      {
        audit_id: 'ad123456-7890-abcd-ef01-23456789abcd',
        actor_role: 'system',
        actor_id: 'SYNC_DAEMON',
        action: 'sync_attendance_batch',
        target: 'device-id-dev-992-x81',
        before: null,
        after: { records_count: 3, status: 'success' },
        at: new Date().toISOString(),
      },
      {
        audit_id: 'ad777777-8888-9999-0000-111122223333',
        actor_role: 'admin',
        actor_id: 'SUPER_ADMIN_01',
        action: 'system_threshold_update',
        target: 'TrustScoreEngineConfig',
        before: { reject_threshold: 50, escalate_threshold: 75 },
        after: { reject_threshold: 60, escalate_threshold: 80 },
        at: new Date(Date.now() - 1200000).toISOString(),
      }
    ];
  }
};
