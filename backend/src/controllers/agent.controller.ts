import { agentService } from '../services/agent.service';
import { asyncHandler } from '../utils/asyncHandler';
import { parsePositiveIntParam } from '../utils/parseId';

export const listAgents = asyncHandler(async (_req, res) => {
  const data = await agentService.listAgents();
  res.status(200).json({ success: true, data });
});

export const getAgent = asyncHandler(async (req, res) => {
  const id = parsePositiveIntParam(req.params.id, 'id');
  const data = await agentService.getAgent(id);
  res.status(200).json({ success: true, data });
});

export const createAgent = asyncHandler(async (req, res) => {
  const data = await agentService.createAgent(req.body);
  res.status(201).json({ success: true, data });
});

export const updateAgent = asyncHandler(async (req, res) => {
  const id = parsePositiveIntParam(req.params.id, 'id');
  const data = await agentService.updateAgent(id, req.body);
  res.status(200).json({ success: true, data });
});

export const deleteAgent = asyncHandler(async (req, res) => {
  const id = parsePositiveIntParam(req.params.id, 'id');
  await agentService.deleteAgent(id);
  res.status(204).send();
});

export const assignSchedule = asyncHandler(async (req, res) => {
  const agentId = parsePositiveIntParam(req.params.agentId, 'agentId');
  const data = await agentService.assignSchedule(agentId, req.body);
  res.status(200).json({ success: true, data });
});
