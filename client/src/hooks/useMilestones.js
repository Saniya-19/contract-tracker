import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { milestonesApi } from '../api/milestones.api';
import { getErrorMessage } from '../api/axios';
import { invalidateContractScope, QUERY_KEYS } from './queryInvalidation';

export function useMilestones(contractId) {
  return useQuery({
    queryKey: QUERY_KEYS.milestones(contractId),
    queryFn: () => milestonesApi.list(contractId),
    enabled: Boolean(contractId),
  });
}

export function useCreateMilestone(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => milestonesApi.create(contractId, payload),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Milestone added');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to add milestone'));
    },
  });
}

export function useUpdateMilestone(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ milestoneId, payload }) =>
      milestonesApi.update(contractId, milestoneId, payload),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Milestone updated');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to update milestone'));
    },
  });
}

export function useDeleteMilestone(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (milestoneId) => milestonesApi.remove(contractId, milestoneId),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Milestone deleted');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to delete milestone'));
    },
  });
}

export function useReorderMilestones(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (order) => milestonesApi.reorder(contractId, order),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Milestones reordered');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to reorder milestones'));
    },
  });
}

export function useStartMilestone(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (milestoneId) => milestonesApi.start(contractId, milestoneId),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Milestone started');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to start milestone'));
    },
  });
}

export function useSubmitMilestone(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ milestoneId, payload }) =>
      milestonesApi.submit(contractId, milestoneId, payload),
    onSuccess: (_, { milestoneId }) => {
      invalidateContractScope(queryClient, contractId);
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.submissions(contractId, milestoneId),
      });
      toast.success('Milestone submitted for approval');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to submit milestone'));
    },
  });
}

export function useApproveMilestone(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (milestoneId) => milestonesApi.approve(contractId, milestoneId),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Milestone approved');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to approve milestone'));
    },
  });
}

export function useRequestMilestoneRevision(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ milestoneId, payload }) =>
      milestonesApi.requestRevision(contractId, milestoneId, payload),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Revision requested');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to request revision'));
    },
  });
}

export function useMarkMilestonePaid(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ milestoneId, payload }) =>
      milestonesApi.markPaid(contractId, milestoneId, payload),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Milestone marked as paid');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to mark milestone as paid'));
    },
  });
}
