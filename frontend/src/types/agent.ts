export interface AgentScheduleSummary {
  id: number;
  name: string;
  timezone: string;
}

export interface Agent {
  id: number;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  schedule: AgentScheduleSummary | null;
}

export interface CreateAgentPayload {
  name: string;
  email: string;
}

export type UpdateAgentPayload = Partial<CreateAgentPayload>;
