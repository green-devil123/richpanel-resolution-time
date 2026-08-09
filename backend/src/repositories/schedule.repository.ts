import { prisma } from '../config/prisma';

const SCHEDULE_INCLUDE = {
  days: { orderBy: { dayOfWeek: 'asc' } },
  agentSchedules: { include: { agent: true } },
} as const;

export interface ScheduleDayWriteInput {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isWorkingDay: boolean;
}

export const scheduleRepository = {
  findAll() {
    return prisma.schedule.findMany({ include: SCHEDULE_INCLUDE, orderBy: { id: 'asc' } });
  },

  findById(id: number) {
    return prisma.schedule.findUnique({ where: { id }, include: SCHEDULE_INCLUDE });
  },

  async create(data: { name: string; timezone: string; days: ScheduleDayWriteInput[] }) {
    const created = await prisma.schedule.create({
      data: {
        name: data.name,
        timezone: data.timezone,
        days: { create: data.days },
      },
    });
    return this.findById(created.id);
  },

  async update(
    id: number,
    data: Partial<{ name: string; timezone: string; days: ScheduleDayWriteInput[] }>
  ) {
    await prisma.$transaction(async (tx) => {
      if (data.days) {
        await tx.scheduleDay.deleteMany({ where: { scheduleId: id } });
      }
      await tx.schedule.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.timezone !== undefined ? { timezone: data.timezone } : {}),
          ...(data.days ? { days: { create: data.days } } : {}),
        },
      });
    });
    return this.findById(id);
  },

  remove(id: number) {
    // Cascades to schedule_days and agent_schedules (agents themselves are not deleted).
    return prisma.schedule.delete({ where: { id } });
  },
};
