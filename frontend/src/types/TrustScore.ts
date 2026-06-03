export interface TrustComponents {
  face: number;
  liveness: number;
  device: number;
  behavior: number;
}

export interface TrustLog {
  log_id: string;
  record_id: string;
  employee_id: string;
  components: TrustComponents;
  weights_version: string;
  computed_at: string;
}
