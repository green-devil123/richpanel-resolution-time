import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Agent } from './Agent';
import { Schedule } from './Schedule';

// Join entity that models the 1:1 "an agent has at most one active schedule" relationship —
// the unique constraint on `agentId` is what actually enforces the one-schedule-per-agent
// business rule at the database level.
@Entity({ name: 'agent_schedules' })
export class AgentSchedule {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int', unique: true })
  agentId!: number;

  @Index('agent_schedules_scheduleId_idx')
  @Column({ type: 'int' })
  scheduleId!: number;

  @CreateDateColumn({ type: 'datetime', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' })
  createdAt!: Date;

  @UpdateDateColumn({
    type: 'datetime',
    precision: 3,
    default: () => 'CURRENT_TIMESTAMP(3)',
    onUpdate: 'CURRENT_TIMESTAMP(3)',
  })
  updatedAt!: Date;

  @OneToOne(() => Agent, (agent) => agent.agentSchedule, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'agentId' })
  agent!: Agent;

  @ManyToOne(() => Schedule, (schedule) => schedule.agentSchedules, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'scheduleId' })
  schedule!: Schedule;
}
