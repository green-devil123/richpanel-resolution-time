import { Router } from 'express';
import * as scheduleController from '../controllers/schedule.controller';

export const scheduleRouter = Router();

scheduleRouter.get('/', scheduleController.listSchedules);
scheduleRouter.post('/', scheduleController.createSchedule);
scheduleRouter.get('/:id', scheduleController.getSchedule);
scheduleRouter.put('/:id', scheduleController.updateSchedule);
scheduleRouter.delete('/:id', scheduleController.deleteSchedule);
