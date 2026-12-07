export const QUERY_KEYS = {
  contracts: (filters = {}) => ['contracts', filters],
  contractsAll: ['contracts'],
  contract: (id) => ['contract', id],
  milestones: (contractId) => ['milestones', contractId],
  submissions: (contractId, milestoneId) => ['submissions', contractId, milestoneId],
  activity: (contractId, params = {}) => ['activity', contractId, params],
  activityAll: (contractId) => ['activity', contractId],
  notifications: ['notifications'],
  dashboard: ['dashboard'],
};

/**
 * Invalidate all React Query caches affected by contract, milestone, or submission mutations.
 */
export function invalidateContractScope(queryClient, contractId) {
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.contractsAll });
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications });
  queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });

  if (contractId) {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.contract(contractId) });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.milestones(contractId) });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.activityAll(contractId) });
  }
}
