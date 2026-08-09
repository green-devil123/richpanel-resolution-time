export interface AgentScheduleSummaryDto {
  id: number;
  name: string;
  timezone: string;
}

export interface AgentDto {
  id: number;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
  schedule: AgentScheduleSummaryDto | null;
}

export interface ScheduleDayDto {
  id: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isWorkingDay: boolean;
}

export interface ScheduleAgentSummaryDto {
  id: number;
  name: string;
  email: string;
}

export interface ScheduleDto {
  id: number;
  name: string;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
  days: ScheduleDayDto[];
  agents: ScheduleAgentSummaryDto[];
}

export interface ResolutionReportResultDto {
  agentId: number;
  agentName: string;
  scheduleName: string;
  businessMinutes: number;
  businessHours: number;
}

export interface ResolutionReportDto {
  startTime: string;
  endTime: string;
  results: ResolutionReportResultDto[];
}
