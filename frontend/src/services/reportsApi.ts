import type { ApiSuccess } from '../types/api';
import type { ResolutionReport, ResolutionReportRequest } from '../types/report';
import { apiClient } from './apiClient';

export async function calculateResolutionTime(
  payload: ResolutionReportRequest
): Promise<ResolutionReport> {
  const { data } = await apiClient.post<ApiSuccess<ResolutionReport>>(
    '/reports/resolution-time',
    payload
  );
  return data.data;
}
