/** dayOfWeek follows 0=Sunday .. 6=Saturday, matching the backend convention. */
export interface ScheduleDay {
  id?: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isWorkingDay: boolean;
}

export interface ScheduleAgentSummary {
  id: number;
  name: string;
  email: string;
}

export interface Schedule {
  id: number;
  name: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
  days: ScheduleDay[];
  agents: ScheduleAgentSummary[];
}

export interface ScheduleDayPayload {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isWorkingDay: boolean;
}

export interface CreateSchedulePayload {
  name: string;
  timezone: string;
  days: ScheduleDayPayload[];
}

export type UpdateSchedulePayload = Partial<CreateSchedulePayload>;
