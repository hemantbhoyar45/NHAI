import { apiClient } from './apiClient';
import { AttendanceRecord } from '../types/Attendance';

export const attendanceApi = {
  getHistory: async (employeeId?: string): Promise<AttendanceRecord[]> => {
    const params = employeeId ? { emp_id: employeeId } : {};
    const response = await apiClient.get<AttendanceRecord[]>('/api/v1/attendance', { params });
    return response.data;
  },
};
