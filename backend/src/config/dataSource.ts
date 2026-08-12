import 'reflect-metadata';
import path from 'node:path';
import { DataSource } from 'typeorm';
import { Agent } from '../entities/Agent';
import { AgentSchedule } from '../entities/AgentSchedule';
import { Schedule } from '../entities/Schedule';
import { ScheduleDay } from '../entities/ScheduleDay';
import { config } from './env';

// Single shared TypeORM DataSource for the whole application (the equivalent of the previous
// single shared PrismaClient instance). `synchronize` is always false — schema changes are
// applied exclusively through the version-controlled migrations in `src/migrations`, never by
// auto-sync, so what's in the database always matches a reviewed migration file.
//
// This same instance is used by the app at runtime, by the CLI (`npm run migration:*`, via the
// `-d src/config/dataSource.ts` flag), and by the seed script.
export const AppDataSource = new DataSource({
  type: 'mysql',
  url: config.databaseUrl,
  entities: [Agent, Schedule, ScheduleDay, AgentSchedule],
  migrations: [path.join(__dirname, '../migrations/*.{ts,js}')],
  synchronize: false,
  logging: config.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
});

let initPromise: Promise<DataSource> | null = null;

/**
 * Lazily initializes (connects) the shared DataSource on first use and reuses the same
 * connection pool afterwards. This mirrors Prisma Client's implicit connect-on-first-query
 * behavior, so repositories/scripts can just `await getDataSource()` without any explicit
 * startup wiring at the application entry point.
 */
export function getDataSource(): Promise<DataSource> {
  if (AppDataSource.isInitialized) {
    return Promise.resolve(AppDataSource);
  }
  if (!initPromise) {
    initPromise = AppDataSource.initialize().catch((error: unknown) => {
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}
