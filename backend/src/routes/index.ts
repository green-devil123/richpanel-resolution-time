import { Router } from 'express';
import { agentRouter } from './agent.routes';
import { healthRouter } from './health.routes';
import { reportRouter } from './report.routes';
import { scheduleRouter } from './schedule.routes';

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use('/agents', agentRouter);
apiRouter.use('/schedules', scheduleRouter);
apiRouter.use('/reports', reportRouter);
