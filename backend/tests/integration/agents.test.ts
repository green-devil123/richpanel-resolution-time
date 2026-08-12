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

describe('Agent CRUD API', () => {
  describe('POST /api/agents', () => {
    it('creates an agent with valid input', async () => {
      const res = await request(app)
        .post('/api/agents')
        .send({ name: 'Alice', email: 'alice@example.com' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        name: 'Alice',
        email: 'alice@example.com',
        schedule: null,
      });
      expect(res.body.data.id).toBeDefined();
    });

    it('rejects a missing name', async () => {
      const res = await request(app).post('/api/agents').send({ email: 'x@example.com' });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects an invalid email', async () => {
      const res = await request(app)
        .post('/api/agents')
        .send({ name: 'Bob', email: 'not-an-email' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects a duplicate email with 409', async () => {
      await request(app).post('/api/agents').send({ name: 'Bob', email: 'dup@example.com' });
      const res = await request(app)
        .post('/api/agents')
        .send({ name: 'Bobby', email: 'dup@example.com' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('DUPLICATE_EMAIL');
    });
  });

  describe('GET /api/agents', () => {
    it('lists all agents', async () => {
      await request(app).post('/api/agents').send({ name: 'Alice', email: 'a@example.com' });
      await request(app).post('/api/agents').send({ name: 'Bob', email: 'b@example.com' });

      const res = await request(app).get('/api/agents');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
    });

    it('returns an empty list when there are no agents', async () => {
      const res = await request(app).get('/api/agents');
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
    });
  });

  describe('GET /api/agents/:id', () => {
    it('returns 404 for a non-existent agent', async () => {
      const res = await request(app).get('/api/agents/999999');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('AGENT_NOT_FOUND');
    });

    it('returns 400 for a non-numeric id', async () => {
      const res = await request(app).get('/api/agents/not-a-number');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('PUT /api/agents/:id', () => {
    it('updates an agent name', async () => {
      const created = await request(app)
        .post('/api/agents')
        .send({ name: 'Alice', email: 'alice2@example.com' });

      const res = await request(app)
        .put(`/api/agents/${created.body.data.id}`)
        .send({ name: 'Alice Updated' });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Alice Updated');
      expect(res.body.data.email).toBe('alice2@example.com');
    });

    it('returns 404 when updating a non-existent agent', async () => {
      const res = await request(app).put('/api/agents/999999').send({ name: 'Ghost' });
      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/agents/:id', () => {
    it('deletes an existing agent', async () => {
      const created = await request(app)
        .post('/api/agents')
        .send({ name: 'ToDelete', email: 'delete@example.com' });

      const del = await request(app).delete(`/api/agents/${created.body.data.id}`);
      expect(del.status).toBe(204);

      const getAfter = await request(app).get(`/api/agents/${created.body.data.id}`);
      expect(getAfter.status).toBe(404);
    });

    it('returns 404 when deleting a non-existent agent', async () => {
      const res = await request(app).delete('/api/agents/999999');
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/agents/:agentId/schedule', () => {
    it('assigns a schedule to an agent', async () => {
      const agent = await request(app)
        .post('/api/agents')
        .send({ name: 'Alice', email: 'alice3@example.com' });

      const schedule = await request(app)
        .post('/api/schedules')
        .send(standardSchedulePayload('India Support', 'Asia/Kolkata'));

      const res = await request(app)
        .put(`/api/agents/${agent.body.data.id}/schedule`)
        .send({ scheduleId: schedule.body.data.id });

      expect(res.status).toBe(200);
      expect(res.body.data.schedule).toMatchObject({
        id: schedule.body.data.id,
        name: 'India Support',
        timezone: 'Asia/Kolkata',
      });
    });

    it('unassigns a schedule when scheduleId is null', async () => {
      const agent = await request(app)
        .post('/api/agents')
        .send({ name: 'Alice', email: 'alice4@example.com' });
      const schedule = await request(app)
        .post('/api/schedules')
        .send(standardSchedulePayload('India Support', 'Asia/Kolkata'));
      await request(app)
        .put(`/api/agents/${agent.body.data.id}/schedule`)
        .send({ scheduleId: schedule.body.data.id });

      const res = await request(app)
        .put(`/api/agents/${agent.body.data.id}/schedule`)
        .send({ scheduleId: null });

      expect(res.status).toBe(200);
      expect(res.body.data.schedule).toBeNull();
    });

    it('returns 404 when assigning a non-existent schedule', async () => {
      const agent = await request(app)
        .post('/api/agents')
        .send({ name: 'Alice', email: 'alice5@example.com' });

      const res = await request(app)
        .put(`/api/agents/${agent.body.data.id}/schedule`)
        .send({ scheduleId: 999999 });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('SCHEDULE_NOT_FOUND');
    });
  });
});

function standardSchedulePayload(name: string, timezone: string) {
  return {
    name,
    timezone,
    days: [
      { dayOfWeek: 0, startTime: '00:00', endTime: '00:00', isWorkingDay: false },
      { dayOfWeek: 1, startTime: '09:00', endTime: '18:00', isWorkingDay: true },
      { dayOfWeek: 2, startTime: '09:00', endTime: '18:00', isWorkingDay: true },
      { dayOfWeek: 3, startTime: '09:00', endTime: '18:00', isWorkingDay: true },
      { dayOfWeek: 4, startTime: '09:00', endTime: '18:00', isWorkingDay: true },
      { dayOfWeek: 5, startTime: '09:00', endTime: '18:00', isWorkingDay: true },
      { dayOfWeek: 6, startTime: '00:00', endTime: '00:00', isWorkingDay: false },
    ],
  };
}
