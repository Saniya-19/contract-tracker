import { useInfiniteQuery } from '@tanstack/react-query';
import { activityApi } from '../api/activity.api';
import { QUERY_KEYS } from './queryInvalidation';

export function useContractActivity(contractId, { milestone = '', limit = 15 } = {}) {
  return useInfiniteQuery({
    queryKey: QUERY_KEYS.activity(contractId, { milestone, limit }),
    queryFn: ({ pageParam = 1 }) =>
      activityApi.list(contractId, {
        ...(milestone ? { milestone } : {}),
        page: pageParam,
        limit,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const page = lastPage?.pagination?.page ?? 1;
      const pages = lastPage?.pagination?.pages ?? 1;
      return page < pages ? page + 1 : undefined;
    },
    enabled: Boolean(contractId),
  });
}
