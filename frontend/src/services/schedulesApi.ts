import type { ApiSuccess } from '../types/api';
import type { CreateSchedulePayload, Schedule, UpdateSchedulePayload } from '../types/schedule';
import { apiClient } from './apiClient';

export async function fetchSchedules(): Promise<Schedule[]> {
  const { data } = await apiClient.get<ApiSuccess<Schedule[]>>('/schedules');
  return data.data;
}

export async function fetchSchedule(id: number): Promise<Schedule> {
  const { data } = await apiClient.get<ApiSuccess<Schedule>>(`/schedules/${id}`);
  return data.data;
}

export async function createSchedule(payload: CreateSchedulePayload): Promise<Schedule> {
  const { data } = await apiClient.post<ApiSuccess<Schedule>>('/schedules', payload);
  return data.data;
}

export async function updateSchedule(id: number, payload: UpdateSchedulePayload): Promise<Schedule> {
  const { data } = await apiClient.put<ApiSuccess<Schedule>>(`/schedules/${id}`, payload);
  return data.data;
}

export async function deleteSchedule(id: number): Promise<void> {
  await apiClient.delete(`/schedules/${id}`);
}
