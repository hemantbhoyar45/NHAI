import { apiClient } from './apiClient';
import { EnrollRequest, EnrollResponse, Employee } from '../types/Employee';

export const employeeApi = {
  enroll: async (data: EnrollRequest): Promise<EnrollResponse> => {
    const response = await apiClient.post<EnrollResponse>('/api/v1/employee/enroll', data);
    return response.data;
  },
  
  getEmployee: async (employeeId: string): Promise<Employee> => {
    const response = await apiClient.get<Employee>(`/api/v1/employee/${employeeId}`);
    return response.data;
  },
};
