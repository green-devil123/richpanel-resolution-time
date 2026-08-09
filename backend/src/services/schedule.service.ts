import { scheduleRepository } from '../repositories/schedule.repository';
import type { ScheduleDto } from '../types/dto';
import { AppError } from '../utils/AppError';
import {
  validateCreateScheduleInput,
  validateUpdateScheduleInput,
} from '../validation/scheduleValidation';

type ScheduleWithRelations = NonNullable<Awaited<ReturnType<typeof scheduleRepository.findById>>>;

function toScheduleDto(schedule: ScheduleWithRelations): ScheduleDto {
  return {
    id: schedule.id,
    name: schedule.name,
    timezone: schedule.timezone,
    createdAt: schedule.createdAt,
    updatedAt: schedule.updatedAt,
    days: schedule.days
      .slice()
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
      .map((day) => ({
        id: day.id,
        dayOfWeek: day.dayOfWeek,
        startTime: day.startTime,
        endTime: day.endTime,
        isWorkingDay: day.isWorkingDay,
      })),
    agents: schedule.agentSchedules.map((assignment) => ({
      id: assignment.agent.id,
      name: assignment.agent.name,
      email: assignment.agent.email,
    })),
  };
}

async function requireSchedule(id: number): Promise<ScheduleWithRelations> {
  const schedule = await scheduleRepository.findById(id);
  if (!schedule) {
    throw new AppError('SCHEDULE_NOT_FOUND', `Schedule with id ${id} was not found`, 404);
  }
  return schedule;
}

export const scheduleService = {
  async listSchedules(): Promise<ScheduleDto[]> {
    const schedules = await scheduleRepository.findAll();
    return schedules.map(toScheduleDto);
  },

  async getSchedule(id: number): Promise<ScheduleDto> {
    return toScheduleDto(await requireSchedule(id));
  },

  async createSchedule(body: unknown): Promise<ScheduleDto> {
    const input = validateCreateScheduleInput(body);
    const created = await scheduleRepository.create(input);
    if (!created) {
      throw new AppError('INTERNAL_ERROR', 'Failed to create schedule', 500);
    }
    return toScheduleDto(created);
  },

  async updateSchedule(id: number, body: unknown): Promise<ScheduleDto> {
    await requireSchedule(id);
    const input = validateUpdateScheduleInput(body);
    const updated = await scheduleRepository.update(id, input);
    if (!updated) {
      throw new AppError('INTERNAL_ERROR', 'Failed to update schedule', 500);
    }
    return toScheduleDto(updated);
  },

  async deleteSchedule(id: number): Promise<void> {
    await requireSchedule(id);
    await scheduleRepository.remove(id);
  },
};
