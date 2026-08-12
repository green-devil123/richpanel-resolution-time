import type { FindOptionsRelations } from 'typeorm';
import { getDataSource } from '../config/dataSource';
import { Agent } from '../entities/Agent';
import { AgentSchedule } from '../entities/AgentSchedule';

const AGENT_WITH_SCHEDULE_RELATIONS: FindOptionsRelations<Agent> = {
  agentSchedule: { schedule: true },
};

const AGENT_WITH_FULL_SCHEDULE_RELATIONS: FindOptionsRelations<Agent> = {
  agentSchedule: { schedule: { days: true } },
};

export const agentRepository = {
  async findAll() {
    const dataSource = await getDataSource();
    return dataSource.getRepository(Agent).find({
      relations: AGENT_WITH_SCHEDULE_RELATIONS,
      order: { id: 'ASC' },
    });
  },

  async findById(id: number) {
    const dataSource = await getDataSource();
    return dataSource.getRepository(Agent).findOne({
      where: { id },
      relations: AGENT_WITH_SCHEDULE_RELATIONS,
    });
  },

  async findByEmail(email: string) {
    const dataSource = await getDataSource();
    return dataSource.getRepository(Agent).findOne({ where: { email } });
  },

  async create(data: { name: string; email: string }) {
    const dataSource = await getDataSource();
    const repo = dataSource.getRepository(Agent);
    return repo.save(repo.create(data));
  },

  async update(id: number, data: Partial<{ name: string; email: string }>) {
    const dataSource = await getDataSource();
    await dataSource.getRepository(Agent).update({ id }, data);
  },

  async remove(id: number) {
    const dataSource = await getDataSource();
    await dataSource.getRepository(Agent).delete({ id });
  },

  async upsertScheduleAssignment(agentId: number, scheduleId: number) {
    const dataSource = await getDataSource();
    const repo = dataSource.getRepository(AgentSchedule);
    const existing = await repo.findOne({ where: { agentId } });
    if (existing) {
      existing.scheduleId = scheduleId;
      return repo.save(existing);
    }
    return repo.save(repo.create({ agentId, scheduleId }));
  },

  async removeScheduleAssignment(agentId: number) {
    const dataSource = await getDataSource();
    await dataSource.getRepository(AgentSchedule).delete({ agentId });
  },

  /**
   * Loads every agent together with its assigned schedule and that schedule's working days
   * in a single query (via TypeORM relations), avoiding one query per agent — required for the
   * resolution-time report to stay efficient regardless of agent count.
   */
  async findAllWithSchedules() {
    const dataSource = await getDataSource();
    return dataSource.getRepository(Agent).find({
      relations: AGENT_WITH_FULL_SCHEDULE_RELATIONS,
      order: { id: 'ASC' },
    });
  },
};
