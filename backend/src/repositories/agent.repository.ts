import { prisma } from '../config/prisma';

const AGENT_WITH_SCHEDULE_INCLUDE = {
  agentSchedule: { include: { schedule: true } },
} as const;

const AGENT_WITH_FULL_SCHEDULE_INCLUDE = {
  agentSchedule: { include: { schedule: { include: { days: true } } } },
} as const;

export const agentRepository = {
  findAll() {
    return prisma.agent.findMany({
      include: AGENT_WITH_SCHEDULE_INCLUDE,
      orderBy: { id: 'asc' },
    });
  },

  findById(id: number) {
    return prisma.agent.findUnique({
      where: { id },
      include: AGENT_WITH_SCHEDULE_INCLUDE,
    });
  },

  findByEmail(email: string) {
    return prisma.agent.findUnique({ where: { email } });
  },

  create(data: { name: string; email: string }) {
    return prisma.agent.create({ data });
  },

  update(id: number, data: Partial<{ name: string; email: string }>) {
    return prisma.agent.update({ where: { id }, data });
  },

  remove(id: number) {
    return prisma.agent.delete({ where: { id } });
  },

  upsertScheduleAssignment(agentId: number, scheduleId: number) {
    return prisma.agentSchedule.upsert({
      where: { agentId },
      update: { scheduleId },
      create: { agentId, scheduleId },
    });
  },

  removeScheduleAssignment(agentId: number) {
    return prisma.agentSchedule.deleteMany({ where: { agentId } });
  },

  /**
   * Loads every agent together with its assigned schedule and that schedule's working days
   * in a single query (via Prisma relations), avoiding one query per agent — required for the
   * resolution-time report to stay efficient regardless of agent count.
   */
  findAllWithSchedules() {
    return prisma.agent.findMany({
      include: AGENT_WITH_FULL_SCHEDULE_INCLUDE,
      orderBy: { id: 'asc' },
    });
  },
};
