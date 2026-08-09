import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface DayConfig {
  dayOfWeek: number; // 0=Sunday .. 6=Saturday
  startTime: string;
  endTime: string;
  isWorkingDay: boolean;
}

const WEEKDAYS_9_TO_6: DayConfig[] = [1, 2, 3, 4, 5].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: '09:00',
  endTime: '18:00',
  isWorkingDay: true,
}));

const WEEKDAYS_9_TO_5: DayConfig[] = [1, 2, 3, 4, 5].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: '09:00',
  endTime: '17:00',
  isWorkingDay: true,
}));

const WEEKDAYS_NIGHT_SHIFT: DayConfig[] = [1, 2, 3, 4, 5].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: '18:00',
  endTime: '02:00',
  isWorkingDay: true,
}));

const WEEKEND_OFF: DayConfig[] = [0, 6].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: '00:00',
  endTime: '00:00',
  isWorkingDay: false,
}));

interface ScheduleSeed {
  name: string;
  timezone: string;
  days: DayConfig[];
}

const schedules: ScheduleSeed[] = [
  {
    name: 'India Support',
    timezone: 'Asia/Kolkata',
    days: [...WEEKDAYS_9_TO_6, ...WEEKEND_OFF],
  },
  {
    name: 'US Support',
    timezone: 'America/New_York',
    days: [...WEEKDAYS_9_TO_5, ...WEEKEND_OFF],
  },
  {
    name: 'Night Support',
    timezone: 'Asia/Kolkata',
    days: [...WEEKDAYS_NIGHT_SHIFT, ...WEEKEND_OFF],
  },
];

const agentAssignments: { name: string; email: string; scheduleName: string }[] = [
  { name: 'Alice', email: 'alice@richpanel.com', scheduleName: 'India Support' },
  { name: 'Bob', email: 'bob@richpanel.com', scheduleName: 'India Support' },
  { name: 'Charlie', email: 'charlie@richpanel.com', scheduleName: 'Night Support' },
  { name: 'David', email: 'david@richpanel.com', scheduleName: 'US Support' },
];

async function main(): Promise<void> {
  console.log('Seeding database...');

  // Clear existing data (idempotent seed — safe to re-run).
  await prisma.agentSchedule.deleteMany();
  await prisma.scheduleDay.deleteMany();
  await prisma.agent.deleteMany();
  await prisma.schedule.deleteMany();

  const scheduleIdByName = new Map<string, number>();

  for (const scheduleSeed of schedules) {
    const schedule = await prisma.schedule.create({
      data: {
        name: scheduleSeed.name,
        timezone: scheduleSeed.timezone,
        days: {
          create: scheduleSeed.days,
        },
      },
    });
    scheduleIdByName.set(schedule.name, schedule.id);
    console.log(`Created schedule "${schedule.name}" (${scheduleSeed.timezone})`);
  }

  for (const agentSeed of agentAssignments) {
    const scheduleId = scheduleIdByName.get(agentSeed.scheduleName);
    if (!scheduleId) {
      throw new Error(`Schedule "${agentSeed.scheduleName}" not found while seeding agents`);
    }

    const agent = await prisma.agent.create({
      data: {
        name: agentSeed.name,
        email: agentSeed.email,
        agentSchedule: {
          create: { scheduleId },
        },
      },
    });
    console.log(`Created agent "${agent.name}" assigned to "${agentSeed.scheduleName}"`);
  }

  console.log('Seed complete.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
