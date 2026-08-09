import { agentRepository } from '../repositories/agent.repository';
import { scheduleRepository } from '../repositories/schedule.repository';
import type { AgentDto } from '../types/dto';
import { AppError } from '../utils/AppError';
import {
  validateAssignScheduleInput,
  validateCreateAgentInput,
  validateUpdateAgentInput,
} from '../validation/agentValidation';

type AgentWithSchedule = NonNullable<Awaited<ReturnType<typeof agentRepository.findById>>>;

function toAgentDto(agent: AgentWithSchedule): AgentDto {
  return {
    id: agent.id,
    name: agent.name,
    email: agent.email,
    createdAt: agent.createdAt,
    updatedAt: agent.updatedAt,
    schedule: agent.agentSchedule
      ? {
          id: agent.agentSchedule.schedule.id,
          name: agent.agentSchedule.schedule.name,
          timezone: agent.agentSchedule.schedule.timezone,
        }
      : null,
  };
}

async function requireAgent(id: number): Promise<AgentWithSchedule> {
  const agent = await agentRepository.findById(id);
  if (!agent) {
    throw new AppError('AGENT_NOT_FOUND', `Agent with id ${id} was not found`, 404);
  }
  return agent;
}

export const agentService = {
  async listAgents(): Promise<AgentDto[]> {
    const agents = await agentRepository.findAll();
    return agents.map(toAgentDto);
  },

  async getAgent(id: number): Promise<AgentDto> {
    return toAgentDto(await requireAgent(id));
  },

  async createAgent(body: unknown): Promise<AgentDto> {
    const input = validateCreateAgentInput(body);

    const existing = await agentRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError(
        'DUPLICATE_EMAIL',
        `An agent with email "${input.email}" already exists`,
        409
      );
    }

    const created = await agentRepository.create(input);
    return toAgentDto(await requireAgent(created.id));
  },

  async updateAgent(id: number, body: unknown): Promise<AgentDto> {
    await requireAgent(id);
    const input = validateUpdateAgentInput(body);

    if (input.email) {
      const existing = await agentRepository.findByEmail(input.email);
      if (existing && existing.id !== id) {
        throw new AppError(
          'DUPLICATE_EMAIL',
          `An agent with email "${input.email}" already exists`,
          409
        );
      }
    }

    await agentRepository.update(id, input);
    return toAgentDto(await requireAgent(id));
  },

  async deleteAgent(id: number): Promise<void> {
    await requireAgent(id);
    await agentRepository.remove(id);
  },

  async assignSchedule(agentId: number, body: unknown): Promise<AgentDto> {
    await requireAgent(agentId);
    const { scheduleId } = validateAssignScheduleInput(body);

    if (scheduleId === null) {
      await agentRepository.removeScheduleAssignment(agentId);
    } else {
      const schedule = await scheduleRepository.findById(scheduleId);
      if (!schedule) {
        throw new AppError('SCHEDULE_NOT_FOUND', `Schedule with id ${scheduleId} was not found`, 404);
      }
      await agentRepository.upsertScheduleAssignment(agentId, scheduleId);
    }

    return toAgentDto(await requireAgent(agentId));
  },
};
