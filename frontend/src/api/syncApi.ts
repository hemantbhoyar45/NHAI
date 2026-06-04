import { apiClient } from './apiClient';
import { SyncRequest, SyncResponse } from '../types/Attendance';

export const syncApi = {
  pushBatch: async (data: SyncRequest): Promise<SyncResponse> => {
    const response = await apiClient.post<SyncResponse>('/api/v1/sync', data);
    return response.data;
  },
};
