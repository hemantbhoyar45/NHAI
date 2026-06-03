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
