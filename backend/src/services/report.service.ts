import { calculateBusinessTime } from '../domain/business-hours';
import type { ScheduleDefinition } from '../domain/business-hours';
import type { ScheduleDay } from '../entities/ScheduleDay';
import { agentRepository } from '../repositories/agent.repository';
import type { ResolutionReportDto, ResolutionReportResultDto } from '../types/dto';
import { AppError } from '../utils/AppError';
import { validateResolutionReportInput } from '../validation/reportValidation';

export const reportService = {
  async calculateResolutionTime(body: unknown): Promise<ResolutionReportDto> {
    const { startTime, endTime } = validateResolutionReportInput(body);

    // Single query loads every agent with its assigned schedule + working days via TypeORM
    // relations — no N+1 querying regardless of how many agents exist.
    const agents = await agentRepository.findAllWithSchedules();

    const results: ResolutionReportResultDto[] = [];

    for (const agent of agents) {
      const assignment = agent.agentSchedule;
      if (!assignment) {
        // An agent with no active schedule has no business hours to calculate against.
        continue;
      }

      const schedule = assignment.schedule;
      const scheduleDefinition: ScheduleDefinition = {
        timezone: schedule.timezone,
        days: schedule.days.map((day: ScheduleDay) => ({
          dayOfWeek: day.dayOfWeek,
          startTime: day.startTime,
          endTime: day.endTime,
          isWorkingDay: day.isWorkingDay,
        })),
      };

      let businessTime;
      try {
        businessTime = calculateBusinessTime(startTime, endTime, scheduleDefinition);
      } catch (error) {
        // Should not happen since validateResolutionReportInput already checked the range,
        // but guard against ever leaking a raw domain error to the client.
        throw new AppError(
          'VALIDATION_ERROR',
          error instanceof Error ? error.message : 'Failed to calculate business hours'
        );
      }

      results.push({
        agentId: agent.id,
        agentName: agent.name,
        scheduleName: schedule.name,
        businessMinutes: businessTime.businessMinutes,
        businessHours: businessTime.businessHours,
      });
    }

    return { startTime, endTime, results };
  },
};
