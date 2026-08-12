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

function standardDays(overrides: Partial<Record<number, { startTime: string; endTime: string; isWorkingDay: boolean }>> = {}) {
  return [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    const override = overrides[dayOfWeek];
    return {
      dayOfWeek,
      startTime: override?.startTime ?? (isWeekday ? '09:00' : '00:00'),
      endTime: override?.endTime ?? (isWeekday ? '18:00' : '00:00'),
      isWorkingDay: override?.isWorkingDay ?? isWeekday,
    };
  });
}

describe('Schedule CRUD API', () => {
  describe('POST /api/schedules', () => {
    it('creates a schedule with 7 valid days', async () => {
      const res = await request(app).post('/api/schedules').send({
        name: 'India Support',
        timezone: 'Asia/Kolkata',
        days: standardDays(),
      });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('India Support');
      expect(res.body.data.timezone).toBe('Asia/Kolkata');
      expect(res.body.data.days).toHaveLength(7);
      expect(res.body.data.agents).toEqual([]);
    });

    it('rejects an invalid IANA timezone', async () => {
      const res = await request(app).post('/api/schedules').send({
        name: 'Bad TZ',
        timezone: 'Not/AZone',
        days: standardDays(),
      });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects a days array that does not have exactly 7 entries', async () => {
      const res = await request(app).post('/api/schedules').send({
        name: 'Incomplete',
        timezone: 'UTC',
        days: standardDays().slice(0, 5),
      });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects a malformed time string', async () => {
      const days = standardDays();
      days[1].startTime = '9:00'; // must be zero-padded "HH:mm"
      const res = await request(app)
        .post('/api/schedules')
        .send({ name: 'Bad Time', timezone: 'UTC', days });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects duplicate dayOfWeek entries', async () => {
      const days = standardDays();
      days[6] = { ...days[0] }; // duplicate Sunday instead of Saturday
      const res = await request(app)
        .post('/api/schedules')
        .send({ name: 'Dup Day', timezone: 'UTC', days });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/schedules', () => {
    it('lists schedules with their assigned agents', async () => {
      const schedule = await request(app).post('/api/schedules').send({
        name: 'India Support',
        timezone: 'Asia/Kolkata',
        days: standardDays(),
      });
      const agent = await request(app)
        .post('/api/agents')
        .send({ name: 'Alice', email: 'alice@example.com' });
      await request(app)
        .put(`/api/agents/${agent.body.data.id}/schedule`)
        .send({ scheduleId: schedule.body.data.id });

      const res = await request(app).get('/api/schedules');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].agents).toEqual([
        { id: agent.body.data.id, name: 'Alice', email: 'alice@example.com' },
      ]);
    });
  });

  describe('GET /api/schedules/:id', () => {
    it('returns 404 for a non-existent schedule', async () => {
      const res = await request(app).get('/api/schedules/999999');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('SCHEDULE_NOT_FOUND');
    });
  });

  describe('PUT /api/schedules/:id', () => {
    it('updates the schedule name and timezone without touching days', async () => {
      const created = await request(app).post('/api/schedules').send({
        name: 'Original',
        timezone: 'UTC',
        days: standardDays(),
      });

      const res = await request(app)
        .put(`/api/schedules/${created.body.data.id}`)
        .send({ name: 'Renamed', timezone: 'Europe/London' });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Renamed');
      expect(res.body.data.timezone).toBe('Europe/London');
      expect(res.body.data.days).toHaveLength(7);
    });

    it('replaces all days when a new days array is provided', async () => {
      const created = await request(app).post('/api/schedules').send({
        name: 'Original',
        timezone: 'UTC',
        days: standardDays(),
      });

      const newDays = standardDays({ 6: { startTime: '10:00', endTime: '14:00', isWorkingDay: true } });
      const res = await request(app)
        .put(`/api/schedules/${created.body.data.id}`)
        .send({ days: newDays });

      expect(res.status).toBe(200);
      const saturday = res.body.data.days.find((d: { dayOfWeek: number }) => d.dayOfWeek === 6);
      expect(saturday).toMatchObject({ startTime: '10:00', endTime: '14:00', isWorkingDay: true });
    });

    it('returns 404 when updating a non-existent schedule', async () => {
      const res = await request(app).put('/api/schedules/999999').send({ name: 'Ghost' });
      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/schedules/:id', () => {
    it('deletes a schedule and unassigns its agents', async () => {
      const schedule = await request(app).post('/api/schedules').send({
        name: 'India Support',
        timezone: 'Asia/Kolkata',
        days: standardDays(),
      });
      const agent = await request(app)
        .post('/api/agents')
        .send({ name: 'Alice', email: 'alice@example.com' });
      await request(app)
        .put(`/api/agents/${agent.body.data.id}/schedule`)
        .send({ scheduleId: schedule.body.data.id });

      const del = await request(app).delete(`/api/schedules/${schedule.body.data.id}`);
      expect(del.status).toBe(204);

      const agentAfter = await request(app).get(`/api/agents/${agent.body.data.id}`);
      expect(agentAfter.status).toBe(200);
      expect(agentAfter.body.data.schedule).toBeNull();
    });

    it('returns 404 when deleting a non-existent schedule', async () => {
      const res = await request(app).delete('/api/schedules/999999');
      expect(res.status).toBe(404);
    });
  });
});
