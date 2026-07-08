import { useState, useMemo } from 'react';

interface PaginationState {
  page: number;
  limit: number;
  total: number;
}

export function usePagination(initialPage = 1, initialLimit = 10) {
  const [pagination, setPagination] = useState<PaginationState>({
    page: initialPage,
    limit: initialLimit,
    total: 0,
  });

  const totalPages = useMemo(
    () => Math.ceil(pagination.total / pagination.limit),
    [pagination.total, pagination.limit]
  );

  const setPage = (page: number) => setPagination((p) => ({ ...p, page }));
  const setLimit = (limit: number) => setPagination((p) => ({ ...p, page: 1, limit }));
  const setTotal = (total: number) => setPagination((p) => ({ ...p, total }));

  return {
    ...pagination,
    totalPages,
    setPage,
    setLimit,
    setTotal,
  };
}
