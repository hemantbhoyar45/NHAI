export interface Employee {
  employee_id: string;
  name: string;
  face_embedding?: number[];
  embedding_version: string;
  enrolled_at: string;
  consent_at: string;
  status: 'active' | 'suspended';
}
