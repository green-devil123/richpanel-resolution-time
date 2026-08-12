import 'reflect-metadata';
import { AppDataSource } from '../config/dataSource';
import { Agent } from '../entities/Agent';
import { AgentSchedule } from '../entities/AgentSchedule';
import { Schedule } from '../entities/Schedule';
import { ScheduleDay } from '../entities/ScheduleDay';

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
  await AppDataSource.initialize();

  const scheduleRepo = AppDataSource.getRepository(Schedule);
  const scheduleDayRepo = AppDataSource.getRepository(ScheduleDay);
  const agentRepo = AppDataSource.getRepository(Agent);
  const agentScheduleRepo = AppDataSource.getRepository(AgentSchedule);

  // Clear existing data (idempotent seed — safe to re-run), in FK-safe order. Uses the query
  // builder rather than `repository.delete({})` because TypeORM rejects empty delete criteria.
  await AppDataSource.createQueryBuilder().delete().from(AgentSchedule).execute();
  await AppDataSource.createQueryBuilder().delete().from(ScheduleDay).execute();
  await AppDataSource.createQueryBuilder().delete().from(Agent).execute();
  await AppDataSource.createQueryBuilder().delete().from(Schedule).execute();

  const scheduleIdByName = new Map<string, number>();

  for (const scheduleSeed of schedules) {
    const schedule = await scheduleRepo.save(
      scheduleRepo.create({ name: scheduleSeed.name, timezone: scheduleSeed.timezone })
    );
    await scheduleDayRepo.save(
      scheduleSeed.days.map((day) => scheduleDayRepo.create({ ...day, scheduleId: schedule.id }))
    );
    scheduleIdByName.set(schedule.name, schedule.id);
    console.log(`Created schedule "${schedule.name}" (${scheduleSeed.timezone})`);
  }

  for (const agentSeed of agentAssignments) {
    const scheduleId = scheduleIdByName.get(agentSeed.scheduleName);
    if (!scheduleId) {
      throw new Error(`Schedule "${agentSeed.scheduleName}" not found while seeding agents`);
    }

    const agent = await agentRepo.save(agentRepo.create({ name: agentSeed.name, email: agentSeed.email }));
    await agentScheduleRepo.save(agentScheduleRepo.create({ agentId: agent.id, scheduleId }));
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
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  });
