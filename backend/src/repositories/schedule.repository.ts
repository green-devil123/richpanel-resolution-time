import type { FindOptionsRelations } from 'typeorm';
import { getDataSource } from '../config/dataSource';
import { Schedule } from '../entities/Schedule';
import { ScheduleDay } from '../entities/ScheduleDay';

const SCHEDULE_RELATIONS: FindOptionsRelations<Schedule> = {
  days: true,
  agentSchedules: { agent: true },
};

export interface ScheduleDayWriteInput {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isWorkingDay: boolean;
}

export const scheduleRepository = {
  async findAll() {
    const dataSource = await getDataSource();
    return dataSource.getRepository(Schedule).find({ relations: SCHEDULE_RELATIONS, order: { id: 'ASC' } });
  },

  async findById(id: number) {
    const dataSource = await getDataSource();
    return dataSource.getRepository(Schedule).findOne({ where: { id }, relations: SCHEDULE_RELATIONS });
  },

  async create(data: { name: string; timezone: string; days: ScheduleDayWriteInput[] }) {
    const dataSource = await getDataSource();
    const createdId = await dataSource.transaction(async (manager) => {
      const schedule = await manager.save(
        manager.create(Schedule, { name: data.name, timezone: data.timezone })
      );
      const days = data.days.map((day) => manager.create(ScheduleDay, { ...day, scheduleId: schedule.id }));
      await manager.save(ScheduleDay, days);
      return schedule.id;
    });
    return this.findById(createdId);
  },

  async update(
    id: number,
    data: Partial<{ name: string; timezone: string; days: ScheduleDayWriteInput[] }>
  ) {
    const dataSource = await getDataSource();
    await dataSource.transaction(async (manager) => {
      if (data.days) {
        await manager.delete(ScheduleDay, { scheduleId: id });
      }

      if (data.name !== undefined || data.timezone !== undefined) {
        await manager.update(Schedule, { id }, {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.timezone !== undefined ? { timezone: data.timezone } : {}),
        });
      }

      if (data.days) {
        const days = data.days.map((day) => manager.create(ScheduleDay, { ...day, scheduleId: id }));
        await manager.save(ScheduleDay, days);
      }
    });
    return this.findById(id);
  },

  async remove(id: number) {
    const dataSource = await getDataSource();
    // Cascades to schedule_days and agent_schedules (agents themselves are not deleted).
    await dataSource.getRepository(Schedule).delete({ id });
  },
};
