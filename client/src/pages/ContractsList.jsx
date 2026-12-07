import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useContracts } from '../hooks/useContracts';
import { getErrorMessage } from '../api/axios';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCard } from '../components/ui/Skeleton';
import ContractCard from '../components/contracts/ContractCard';

const FREELANCER_FILTERS = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'pending', label: 'Pending' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

const CLIENT_FILTERS = FREELANCER_FILTERS.filter((f) => f.value !== 'draft');

export function ContractsList() {
  const { user } = useAuth();
  const isFreelancer = user?.role === 'freelancer';
  const [searchParams, setSearchParams] = useSearchParams();

  const statusParam = searchParams.get('status') || '';
  const searchParam = searchParams.get('search') || '';
  const pageParam = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(searchParam);
  const [prevSearchParam, setPrevSearchParam] = useState(searchParam);

  // Sync search input when user navigates via browser Back/Forward
  if (searchParam !== prevSearchParam) {
    setPrevSearchParam(searchParam);
    setSearchInput(searchParam);
  }

  // Debounce title search (400 ms) into URL search params
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === searchParam) return;

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) {
        next.set('search', trimmed);
      } else {
        next.delete('search');
      }
      next.set('page', '1');
      setSearchParams(next, { replace: true });
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, searchParam, searchParams, setSearchParams]);

  const filterChips = isFreelancer ? FREELANCER_FILTERS : CLIENT_FILTERS;
  const activeStatus =
    !isFreelancer && statusParam === 'draft' ? '' : statusParam;

  const { data, isLoading, isError, error, refetch } = useContracts({
    status: activeStatus,
    search: searchParam,
    page: pageParam,
    limit: 10,
    sort: 'newest',
  });

  const contracts = data?.data || [];
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };

  const handleStatusChange = (nextStatus) => {
    const next = new URLSearchParams(searchParams);
    if (nextStatus) {
      next.set('status', nextStatus);
    } else {
      next.delete('status');
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const handlePageChange = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasFilters = Boolean(activeStatus || searchParam);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contracts"
        description={
          isFreelancer
            ? 'Manage drafts, active agreements, and completed contracts.'
            : 'Review pending offers and track active contracts.'
        }
        action={
          isFreelancer && (
            <Link to="/contracts/new">
              <Button>
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                New contract
              </Button>
            </Link>
          )
        }
      />

      {/* Filter chips & Search */}
      <Card padding="sm" className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter contracts by status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {filterChips.map((chip) => {
              const isSelected = activeStatus === chip.value;
              return (
                <button
                  key={chip.value || 'all'}
                  type="button"
                  onClick={() => handleStatusChange(chip.value)}
                  aria-pressed={isSelected}
                  className={[
                    'rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600',
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900',
                  ].join(' ')}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <label htmlFor="contract-search" className="sr-only">
              Search contracts by title
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="contract-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by title..."
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Results */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={2} />
          ))}
        </div>
      ) : isError ? (
        <Card className="py-10 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Could not load contracts
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {getErrorMessage(error, 'Please try again.')}
          </p>
          <div className="mt-5">
            <Button onClick={() => refetch()}>Retry</Button>
          </div>
        </Card>
      ) : contracts.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={
            hasFilters
              ? 'No contracts match your filters'
              : 'No contracts yet'
          }
          description={
            hasFilters
              ? 'Try switching status filters or clearing your search query.'
              : isFreelancer
                ? 'Create your first contract draft to start defining milestones.'
                : 'Contracts sent to your email address will show up here.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : isFreelancer ? (
              <Link to="/contracts/new">
                <Button>
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  Create contract
                </Button>
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>
              Showing {contracts.length} of {pagination.total}{' '}
              {pagination.total === 1 ? 'contract' : 'contracts'}
            </span>
            <span>Sorted newest first</span>
          </div>

          <div className="space-y-3">
            {contracts.map((contract) => (
              <ContractCard
                key={contract._id}
                contract={contract}
                userRole={user?.role}
              />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.pages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.pages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ContractsList;
