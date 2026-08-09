import { useMutation } from '@tanstack/react-query';
import { calculateResolutionTime } from '../services/reportsApi';

export function useCalculateResolutionTime() {
  return useMutation({ mutationFn: calculateResolutionTime });
}
