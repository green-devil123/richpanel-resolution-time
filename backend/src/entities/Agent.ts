import { Column, CreateDateColumn, Entity, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { AgentSchedule } from './AgentSchedule';

@Entity({ name: 'agents' })
export class Agent {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @CreateDateColumn({ type: 'datetime', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' })
  createdAt!: Date;

  @UpdateDateColumn({
    type: 'datetime',
    precision: 3,
    default: () => 'CURRENT_TIMESTAMP(3)',
    onUpdate: 'CURRENT_TIMESTAMP(3)',
  })
  updatedAt!: Date;

  // Inverse side of the 1:1 relation — the FK (`agentId`) lives on `agent_schedules`,
  // see `AgentSchedule.agent` for the owning side.
  @OneToOne(() => AgentSchedule, (agentSchedule: AgentSchedule) => agentSchedule.agent)
  agentSchedule?: AgentSchedule | null;
}
