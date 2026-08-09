import { scheduleService } from '../services/schedule.service';
import { asyncHandler } from '../utils/asyncHandler';
import { parsePositiveIntParam } from '../utils/parseId';

export const listSchedules = asyncHandler(async (_req, res) => {
  const data = await scheduleService.listSchedules();
  res.status(200).json({ success: true, data });
});

export const getSchedule = asyncHandler(async (req, res) => {
  const id = parsePositiveIntParam(req.params.id, 'id');
  const data = await scheduleService.getSchedule(id);
  res.status(200).json({ success: true, data });
});

export const createSchedule = asyncHandler(async (req, res) => {
  const data = await scheduleService.createSchedule(req.body);
  res.status(201).json({ success: true, data });
});

export const updateSchedule = asyncHandler(async (req, res) => {
  const id = parsePositiveIntParam(req.params.id, 'id');
  const data = await scheduleService.updateSchedule(id, req.body);
  res.status(200).json({ success: true, data });
});

export const deleteSchedule = asyncHandler(async (req, res) => {
  const id = parsePositiveIntParam(req.params.id, 'id');
  await scheduleService.deleteSchedule(id);
  res.status(204).send();
});
