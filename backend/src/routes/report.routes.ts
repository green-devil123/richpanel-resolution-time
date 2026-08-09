import { Router } from 'express';
import * as reportController from '../controllers/report.controller';

export const reportRouter = Router();

reportRouter.post('/resolution-time', reportController.calculateResolutionTime);
