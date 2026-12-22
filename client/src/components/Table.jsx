import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { EmptyState, ErrorState } from './StateView';
import { SkeletonTable } from './Skeleton';

export default function Table({
  columns,
  rows,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'No matching records',
  emptyDescription = 'Adjust your search criteria or clear active filters to view all entries.',
  emptyAction,
  pagination,
  onPageChange,
  sortBy,
  sortDir,
  onSortChange,
  rowKey = (row) => row.id,
}) {
  if (loading) {
    return <SkeletonTable rows={6} cols={Math.min(columns.length, 7)} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (!rows || rows.length === 0) {
    return (
      <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
    );
  }

  const startItem = pagination ? (pagination.page - 1) * pagination.limit + 1 : 1;
  const endItem = pagination
    ? Math.min(pagination.total, pagination.page * pagination.limit)
    : rows.length;

  const handleSortClick = (col) => {
    if (!col.sortable || !onSortChange) return;
    const key = col.sortKey || col.key;
    if (sortBy === key) {
      onSortChange(key, sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      onSortChange(key, 'asc');
    }
  };

  return (
    <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#FAF9F6] dark:bg-[#121C29] border-b border-[#E5E0D8] dark:border-[#253447]">
              {columns.map((col) => {
                const key = col.sortKey || col.key;
                const isSorted = sortBy === key;
                return (
                  <th
                    key={col.key}
                    className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#5A6577] dark:text-[#9BA6B5] ${
                      col.align === 'right' ? 'text-right' : ''
                    } ${col.className || ''}`}
                  >
                    {col.sortable && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => handleSortClick(col)}
                        className={`inline-flex items-center gap-1.5 hover:text-[#1A2230] dark:hover:text-white transition-colors ${
                          col.align === 'right' ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-[#B5844A]" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-[#B5844A]" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-45" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D8]/70 dark:divide-[#253447] text-sm">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2B3D] transition-colors"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 text-[#1A2230] dark:text-[#EFECE6] align-middle ${
                      col.align === 'right' ? 'text-right' : ''
                    } ${col.cellClassName || ''}`}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="px-4 py-3 bg-[#FAF9F6] dark:bg-[#121C29] border-t border-[#E5E0D8] dark:border-[#253447] flex items-center justify-between text-xs text-[#5A6577] dark:text-[#9BA6B5]">
          <span className="tabular-nums">
            Showing <strong className="text-[#1A2230] dark:text-white">{startItem}</strong>–
            <strong className="text-[#1A2230] dark:text-white">{endItem}</strong> of{' '}
            <strong className="text-[#1A2230] dark:text-white">{pagination.total}</strong> records
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#172231] text-[#1A2230] dark:text-slate-200 hover:bg-[#F7F5F0] dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className="px-2 font-medium text-[#1A2230] dark:text-slate-200 tabular-nums">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#172231] text-[#1A2230] dark:text-slate-200 hover:bg-[#F7F5F0] dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
