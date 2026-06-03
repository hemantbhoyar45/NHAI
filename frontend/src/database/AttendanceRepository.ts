import { AttendanceRecord } from '../types/Attendance';

export const AttendanceRepository = {
  saveRecord: async (record: AttendanceRecord) => {
    console.log("[DB] Logging attendance check-in locally in ledger: ", record.record_id);
    return true;
  },
  getPendingSyncRecords: async (): Promise<AttendanceRecord[]> => {
    return [];
  }
};
