import { Button } from './ui';

export const PAGE_SIZE = 10;

export function paginate<T>(items: T[], page: number, pageSize = PAGE_SIZE): {
  slice: T[];
  page: number;
  totalPages: number;
  start: number;
  end: number;
  total: number;
} {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const startIdx = (safePage - 1) * pageSize;
  const slice = items.slice(startIdx, startIdx + pageSize);
  return {
    slice,
    page: safePage,
    totalPages,
    start: total === 0 ? 0 : startIdx + 1,
    end: Math.min(total, startIdx + pageSize),
    total,
  };
}

export default function Pagination({
  page,
  totalPages,
  start,
  end,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  start: number;
  end: number;
  total: number;
  onPageChange: (next: number) => void;
}) {
  if (total <= PAGE_SIZE && totalPages <= 1) {
    return total > 0 ? (
      <div className="px-2 pt-1 text-[13px] text-on-surface-variant">
        Showing {start}-{end} of {total}
      </div>
    ) : null;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
      <span className="text-[13px] text-on-surface-variant">
        Showing {start}-{end} of {total}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span className="min-w-[84px] text-center text-[13px] font-medium text-on-surface tabular-nums">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
