import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { contractsApi } from '../api/contracts.api';
import { getErrorMessage } from '../api/axios';
import { invalidateContractScope, QUERY_KEYS } from './queryInvalidation';

export function useContracts(filters = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.contracts(filters),
    queryFn: () => contractsApi.list(filters),
  });
}

export function useContract(id) {
  return useQuery({
    queryKey: QUERY_KEYS.contract(id),
    queryFn: () => contractsApi.getById(id),
    enabled: Boolean(id),
    retry: (failureCount, error) => {
      if (error?.response?.status === 404) return false;
      return failureCount < 1;
    },
  });
}

export function useCreateContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => contractsApi.create(payload),
    onSuccess: (res) => {
      invalidateContractScope(queryClient, res?.data?._id);
      toast.success('Contract draft created');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to create contract'));
    },
  });
}

export function useUpdateContract(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => contractsApi.update(contractId, payload),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Contract details saved');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to update contract'));
    },
  });
}

export function useDeleteContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (contractId) => contractsApi.remove(contractId),
    onSuccess: (_, contractId) => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Draft contract deleted');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to delete contract'));
    },
  });
}

export function useSendContract(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => contractsApi.send(contractId),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Contract sent to client');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to send contract'));
    },
  });
}

export function useAcceptContract(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => contractsApi.accept(contractId),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Contract accepted');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to accept contract'));
    },
  });
}

export function useRejectContract(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => contractsApi.reject(contractId, payload),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Contract rejected');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to reject contract'));
    },
  });
}

export function useCancelContract(contractId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => contractsApi.cancel(contractId),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      toast.success('Contract cancelled');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to cancel contract'));
    },
  });
}
