import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { assignAgentSchedule, fetchAgents } from '../services/agentsApi';

export const AGENTS_QUERY_KEY = ['agents'] as const;

export function useAgents() {
  return useQuery({ queryKey: AGENTS_QUERY_KEY, queryFn: fetchAgents });
}

export function useAssignAgentSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ agentId, scheduleId }: { agentId: number; scheduleId: number | null }) =>
      assignAgentSchedule(agentId, scheduleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AGENTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
  });
}
