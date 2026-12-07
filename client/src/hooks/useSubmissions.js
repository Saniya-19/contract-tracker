import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { submissionsApi } from '../api/submissions.api';
import { getErrorMessage } from '../api/axios';
import { invalidateContractScope, QUERY_KEYS } from './queryInvalidation';

export function useSubmissions(contractId, milestoneId, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.submissions(contractId, milestoneId),
    queryFn: () => submissionsApi.list(contractId, milestoneId),
    enabled: Boolean(contractId && milestoneId && enabled),
  });
}

export function useAddFileSubmission(contractId, milestoneId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ file, note, onUploadProgress }) =>
      submissionsApi.addFile(contractId, milestoneId, {
        file,
        note,
        onUploadProgress,
      }),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.submissions(contractId, milestoneId),
      });
      toast.success('File uploaded');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to upload file'));
    },
  });
}

export function useAddLinkSubmission(contractId, milestoneId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ linkUrl, note }) =>
      submissionsApi.addLink(contractId, milestoneId, { linkUrl, note }),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.submissions(contractId, milestoneId),
      });
      toast.success('Link added');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to add link'));
    },
  });
}

export function useDeleteSubmission(contractId, milestoneId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (submissionId) =>
      submissionsApi.remove(contractId, milestoneId, submissionId),
    onSuccess: () => {
      invalidateContractScope(queryClient, contractId);
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.submissions(contractId, milestoneId),
      });
      toast.success('Submission removed');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to remove submission'));
    },
  });
}
