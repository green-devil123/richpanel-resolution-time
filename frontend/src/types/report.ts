export interface ResolutionReportRequest {
  startTime: string;
  endTime: string;
}

export interface ResolutionReportResult {
  agentId: number;
  agentName: string;
  scheduleName: string;
  businessMinutes: number;
  businessHours: number;
}

export interface ResolutionReport {
  startTime: string;
  endTime: string;
  results: ResolutionReportResult[];
}
