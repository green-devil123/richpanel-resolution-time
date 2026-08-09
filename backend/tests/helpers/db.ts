import { prisma } from '../../src/config/prisma';

/** Wipes all application tables, in FK-safe order. Used between integration test suites. */
export async function resetDatabase(): Promise<void> {
  await prisma.agentSchedule.deleteMany();
  await prisma.scheduleDay.deleteMany();
  await prisma.agent.deleteMany();
  await prisma.schedule.deleteMany();
}

export { prisma };
