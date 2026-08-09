import { reportService } from '../services/report.service';
import { asyncHandler } from '../utils/asyncHandler';

export const calculateResolutionTime = asyncHandler(async (req, res) => {
  const data = await reportService.calculateResolutionTime(req.body);
  res.status(200).json({ success: true, data });
});
