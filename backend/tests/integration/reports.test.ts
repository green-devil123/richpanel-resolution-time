import request from 'supertest';
import { createApp } from '../../src/app';
import { closeDataSource, resetDatabase } from '../helpers/db';

const app = createApp();

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await resetDatabase();
  await closeDataSource();
});

function standardDays() {
  return [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    return {
      dayOfWeek,
      startTime: isWeekday ? '09:00' : '00:00',
      endTime: isWeekday ? '18:00' : '00:00',
      isWorkingDay: isWeekday,
    };
  });
}

async function createScheduleWithAgent(scheduleName: string, timezone: string, agentEmail: string) {
  const schedule = await request(app)
    .post('/api/schedules')
    .send({ name: scheduleName, timezone, days: standardDays() });
  const agent = await request(app)
    .post('/api/agents')
    .send({ name: agentEmail.split('@')[0], email: agentEmail });
  await request(app)
    .put(`/api/agents/${agent.body.data.id}/schedule`)
    .send({ scheduleId: schedule.body.data.id });
  return { schedule: schedule.body.data, agent: agent.body.data };
}

describe('POST /api/reports/resolution-time', () => {
  it('calculates business time for every assigned agent using their own schedule', async () => {
    // 2024-01-01 is a Monday.
    const india = await createScheduleWithAgent('India Support', 'Asia/Kolkata', 'alice@example.com');
    const us = await createScheduleWithAgent('US Support', 'America/New_York', 'david@example.com');

    const res = await request(app).post('/api/reports/resolution-time').send({
      startTime: '2024-01-01T10:00:00.000Z',
      endTime: '2024-01-01T14:00:00.000Z',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.startTime).toBe('2024-01-01T10:00:00.000Z');
    expect(res.body.data.endTime).toBe('2024-01-01T14:00:00.000Z');
    expect(res.body.data.results).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          agentId: india.agent.id,
          agentName: 'alice',
          scheduleName: 'India Support',
        }),
        expect.objectContaining({
          agentId: us.agent.id,
          agentName: 'david',
          scheduleName: 'US Support',
        }),
      ])
    );
    expect(res.body.data.results).toHaveLength(2);
  });

  it('excludes agents with no assigned schedule', async () => {
    await request(app).post('/api/agents').send({ name: 'Unassigned', email: 'un@example.com' });

    const res = await request(app).post('/api/reports/resolution-time').send({
      startTime: '2024-01-01T10:00:00.000Z',
      endTime: '2024-01-01T14:00:00.000Z',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.results).toEqual([]);
  });

  it('rejects when endTime <= startTime', async () => {
    const res = await request(app).post('/api/reports/resolution-time').send({
      startTime: '2024-01-01T14:00:00.000Z',
      endTime: '2024-01-01T10:00:00.000Z',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_DATE_RANGE');
  });

  it('rejects a missing startTime', async () => {
    const res = await request(app)
      .post('/api/reports/resolution-time')
      .send({ endTime: '2024-01-01T14:00:00.000Z' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a malformed timestamp', async () => {
    const res = await request(app).post('/api/reports/resolution-time').send({
      startTime: 'yesterday',
      endTime: '2024-01-01T14:00:00.000Z',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('correctly computes an overnight-shift result end to end', async () => {
    const schedule = await request(app).post('/api/schedules').send({
      name: 'Night Support',
      timezone: 'Asia/Kolkata',
      days: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
        const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
        return {
          dayOfWeek,
          startTime: isWeekday ? '18:00' : '00:00',
          endTime: isWeekday ? '02:00' : '00:00',
          isWorkingDay: isWeekday,
        };
      }),
    });
    const agent = await request(app)
      .post('/api/agents')
      .send({ name: 'Charlie', email: 'charlie@example.com' });
    await request(app)
      .put(`/api/agents/${agent.body.data.id}/schedule`)
      .send({ scheduleId: schedule.body.data.id });

    // Local Asia/Kolkata (UTC+5:30) Monday 20:00 -> Tuesday 01:00 = 5 hours of business time.
    // In UTC that is Monday 14:30Z -> Monday 19:30Z (same UTC calendar day).
    const res = await request(app).post('/api/reports/resolution-time').send({
      startTime: '2024-01-01T14:30:00.000Z',
      endTime: '2024-01-01T19:30:00.000Z',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.results).toEqual([
      expect.objectContaining({
        agentId: agent.body.data.id,
        scheduleName: 'Night Support',
        businessMinutes: 300,
        businessHours: 5,
      }),
    ]);
  });
});
