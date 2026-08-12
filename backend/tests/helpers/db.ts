import { AppDataSource, getDataSource } from '../../src/config/dataSource';
import { Agent } from '../../src/entities/Agent';
import { AgentSchedule } from '../../src/entities/AgentSchedule';
import { Schedule } from '../../src/entities/Schedule';
import { ScheduleDay } from '../../src/entities/ScheduleDay';

/** Wipes all application tables, in FK-safe order. Used between integration test suites. */
export async function resetDatabase(): Promise<void> {
  const dataSource = await getDataSource();
  // Uses the query builder rather than `repository.delete({})` because TypeORM rejects empty
  // delete criteria.
  await dataSource.createQueryBuilder().delete().from(AgentSchedule).execute();
  await dataSource.createQueryBuilder().delete().from(ScheduleDay).execute();
  await dataSource.createQueryBuilder().delete().from(Agent).execute();
  await dataSource.createQueryBuilder().delete().from(Schedule).execute();
}

/** Closes the shared DataSource connection pool. Call once after all tests in a suite finish. */
export async function closeDataSource(): Promise<void> {
  const dataSource = await getDataSource();
  if (dataSource.isInitialized) {
    await dataSource.destroy();
  }
}

export { AppDataSource };
