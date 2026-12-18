'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AdminPaginationMeta } from '@/types';

interface AdminPaginationProps {
  pagination: AdminPaginationMeta | null;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
  itemLabel: string;
}

export function AdminPagination({
  pagination,
  onPageChange,
  isLoading = false,
  itemLabel,
}: AdminPaginationProps) {
  if (!pagination) return null;

  const { page, limit, total, totalPages, hasNextPage, hasPreviousPage } = pagination;
  const firstItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const lastItem = Math.min(total, page * limit);

  return (
    <div className="flex flex-col gap-2 border-t pt-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <span>
        {total === 0
          ? `No ${itemLabel}`
          : `Showing ${firstItem}–${lastItem} of ${total} ${itemLabel}`}
        {totalPages > 0 ? ` · Page ${page} of ${totalPages}` : ''}
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isLoading || !hasPreviousPage}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-3.5" />
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isLoading || !hasNextPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
