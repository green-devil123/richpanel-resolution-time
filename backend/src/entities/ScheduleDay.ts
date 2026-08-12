import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Schedule } from './Schedule';

// `dayOfWeek` uses 0=Sunday..6=Saturday (JavaScript `Date#getDay()` convention), NOT Luxon's
// ISO 1=Monday..7=Sunday. The domain layer is responsible for converting between the two at
// the single point where Luxon is used.
//
// `startTime`/`endTime` are stored as "HH:mm" strings because they represent a recurring
// wall-clock time (interpreted in the schedule's own IANA timezone every week), not a fixed
// instant in time. An overnight shift is represented naturally by `startTime >= endTime`
// (e.g. "18:00" - "02:00"); the domain layer interprets this as spanning midnight.
@Entity({ name: 'schedule_days' })
@Unique('schedule_days_scheduleId_dayOfWeek_key', ['scheduleId', 'dayOfWeek'])
export class ScheduleDay {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index('schedule_days_scheduleId_idx')
  @Column({ type: 'int' })
  scheduleId!: number;

  @Column({ type: 'tinyint' })
  dayOfWeek!: number;

  @Column({ type: 'varchar', length: 5 })
  startTime!: string;

  @Column({ type: 'varchar', length: 5 })
  endTime!: string;

  @Column({ type: 'boolean', default: true })
  isWorkingDay!: boolean;

  @CreateDateColumn({ type: 'datetime', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' })
  createdAt!: Date;

  @UpdateDateColumn({
    type: 'datetime',
    precision: 3,
    default: () => 'CURRENT_TIMESTAMP(3)',
    onUpdate: 'CURRENT_TIMESTAMP(3)',
  })
  updatedAt!: Date;

  @ManyToOne(() => Schedule, (schedule) => schedule.days, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'scheduleId' })
  schedule!: Schedule;
}
