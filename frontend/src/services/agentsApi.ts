import type { Agent, CreateAgentPayload, UpdateAgentPayload } from '../types/agent';
import type { ApiSuccess } from '../types/api';
import { apiClient } from './apiClient';

export async function fetchAgents(): Promise<Agent[]> {
  const { data } = await apiClient.get<ApiSuccess<Agent[]>>('/agents');
  return data.data;
}

export async function fetchAgent(id: number): Promise<Agent> {
  const { data } = await apiClient.get<ApiSuccess<Agent>>(`/agents/${id}`);
  return data.data;
}

export async function createAgent(payload: CreateAgentPayload): Promise<Agent> {
  const { data } = await apiClient.post<ApiSuccess<Agent>>('/agents', payload);
  return data.data;
}

export async function updateAgent(id: number, payload: UpdateAgentPayload): Promise<Agent> {
  const { data } = await apiClient.put<ApiSuccess<Agent>>(`/agents/${id}`, payload);
  return data.data;
}

export async function deleteAgent(id: number): Promise<void> {
  await apiClient.delete(`/agents/${id}`);
}

export async function assignAgentSchedule(agentId: number, scheduleId: number | null): Promise<Agent> {
  const { data } = await apiClient.put<ApiSuccess<Agent>>(`/agents/${agentId}/schedule`, {
    scheduleId,
  });
  return data.data;
}
