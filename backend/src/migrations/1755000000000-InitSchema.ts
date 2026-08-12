import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates the full schema for a fresh database. Table/column names, types, and constraints are
 * copied 1:1 from the original Prisma-generated migration (`agents_email_key`,
 * `schedule_days_scheduleId_dayOfWeek_key`, etc.), with exactly one intentional addition: every
 * `updatedAt` column gets `DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)`.
 *
 * Prisma always sent an explicit `updatedAt` value with every write from the client, so the
 * column never needed a DB-level default. TypeORM's `@UpdateDateColumn` takes the opposite
 * approach — it relies on MySQL itself to stamp the column via `DEFAULT`/`ON UPDATE`, so the
 * default has to be added here. If you're upgrading a database that was created by the old
 * Prisma migration (which has all the same tables but not this default), run the equivalent
 * `ALTER TABLE ... MODIFY updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE
 * CURRENT_TIMESTAMP(3)` for each of the 4 tables instead of this migration (which assumes the
 * tables don't exist yet).
 *
 * Only run this migration (`npm run migration:run`) against a brand-new, empty database — running
 * it against a database that already has these tables will fail with "table already exists".
 */
export class InitSchema1755000000000 implements MigrationInterface {
  name = 'InitSchema1755000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`agents\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(120) NOT NULL,
        \`email\` VARCHAR(255) NOT NULL,
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        UNIQUE INDEX \`agents_email_key\` (\`email\`),
        PRIMARY KEY (\`id\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`schedules\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`name\` VARCHAR(120) NOT NULL,
        \`timezone\` VARCHAR(64) NOT NULL,
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`schedule_days\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`scheduleId\` INT NOT NULL,
        \`dayOfWeek\` TINYINT NOT NULL,
        \`startTime\` VARCHAR(5) NOT NULL,
        \`endTime\` VARCHAR(5) NOT NULL,
        \`isWorkingDay\` TINYINT(1) NOT NULL DEFAULT 1,
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        INDEX \`schedule_days_scheduleId_idx\` (\`scheduleId\`),
        UNIQUE INDEX \`schedule_days_scheduleId_dayOfWeek_key\` (\`scheduleId\`, \`dayOfWeek\`),
        PRIMARY KEY (\`id\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`agent_schedules\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`agentId\` INT NOT NULL,
        \`scheduleId\` INT NOT NULL,
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        UNIQUE INDEX \`agent_schedules_agentId_key\` (\`agentId\`),
        INDEX \`agent_schedules_scheduleId_idx\` (\`scheduleId\`),
        PRIMARY KEY (\`id\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      ALTER TABLE \`schedule_days\`
        ADD CONSTRAINT \`schedule_days_scheduleId_fkey\`
        FOREIGN KEY (\`scheduleId\`) REFERENCES \`schedules\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE;
    `);

    await queryRunner.query(`
      ALTER TABLE \`agent_schedules\`
        ADD CONSTRAINT \`agent_schedules_agentId_fkey\`
        FOREIGN KEY (\`agentId\`) REFERENCES \`agents\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE;
    `);

    await queryRunner.query(`
      ALTER TABLE \`agent_schedules\`
        ADD CONSTRAINT \`agent_schedules_scheduleId_fkey\`
        FOREIGN KEY (\`scheduleId\`) REFERENCES \`schedules\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS `agent_schedules`;');
    await queryRunner.query('DROP TABLE IF EXISTS `schedule_days`;');
    await queryRunner.query('DROP TABLE IF EXISTS `schedules`;');
    await queryRunner.query('DROP TABLE IF EXISTS `agents`;');
  }
}
