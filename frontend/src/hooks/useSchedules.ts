import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createSchedule,
  deleteSchedule,
  fetchSchedules,
  updateSchedule,
} from '../services/schedulesApi';
import type { CreateSchedulePayload, UpdateSchedulePayload } from '../types/schedule';
import { AGENTS_QUERY_KEY } from './useAgents';

export const SCHEDULES_QUERY_KEY = ['schedules'] as const;

export function useSchedules() {
  return useQuery({ queryKey: SCHEDULES_QUERY_KEY, queryFn: fetchSchedules });
}

function useInvalidateScheduleQueries() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: SCHEDULES_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: AGENTS_QUERY_KEY });
  };
}

export function useCreateSchedule() {
  const invalidate = useInvalidateScheduleQueries();
  return useMutation({
    mutationFn: (payload: CreateSchedulePayload) => createSchedule(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateSchedule() {
  const invalidate = useInvalidateScheduleQueries();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateSchedulePayload }) =>
      updateSchedule(id, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteSchedule() {
  const invalidate = useInvalidateScheduleQueries();
  return useMutation({
    mutationFn: (id: number) => deleteSchedule(id),
    onSuccess: invalidate,
  });
}
