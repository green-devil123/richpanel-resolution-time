import { Router } from 'express';
import * as agentController from '../controllers/agent.controller';

export const agentRouter = Router();

agentRouter.get('/', agentController.listAgents);
agentRouter.post('/', agentController.createAgent);
agentRouter.get('/:id', agentController.getAgent);
agentRouter.put('/:id', agentController.updateAgent);
agentRouter.delete('/:id', agentController.deleteAgent);
agentRouter.put('/:agentId/schedule', agentController.assignSchedule);
