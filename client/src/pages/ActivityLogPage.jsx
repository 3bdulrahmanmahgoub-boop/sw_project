import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, Search } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/format';
import Table from '../components/Table';
import StatusBadge from '../components/StatusBadge';
import { EmptyState } from '../components/StateView';

const ENTITY_TYPES = ['booking', 'room', 'guest', 'appointment', 'settings', 'user'];

export default function ActivityLogPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);

  const fetchLogs = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.activityLogs.list({
        search,
        entity_type: entityType,
        page,
        limit: 15,
      });
      setLogs(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, search, entityType, page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Administrator access required"
        description="Only hotel administrators may review the full staff activity audit log."
      />
    );
  }

  const columns = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: (l) => (
        <span className="text-xs text-[#5A6577] dark:text-[#9BA6B5] whitespace-nowrap">
          {formatDateTime(l.created_at)}
        </span>
      ),
    },
    {
      key: 'user_name',
      header: 'Staff Member',
      render: (l) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-[#1A2230] dark:text-white">{l.user_name}</span>
          <StatusBadge value={l.user_role} />
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (l) => (
        <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#FAF9F6] dark:bg-slate-800 border border-[#E5E0D8] dark:border-[#253447] text-[#1E3A5F] dark:text-[#C89B62]">
          {l.action}
        </span>
      ),
    },
    {
      key: 'entity_type',
      header: 'Module',
      render: (l) => (
        <span className="text-xs capitalize text-[#5A6577] dark:text-[#9BA6B5]">
          {l.entity_type} {l.entity_id ? `#${l.entity_id}` : ''}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Details',
      render: (l) => <span className="text-sm text-[#1A2230] dark:text-slate-200">{l.description}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-4 shadow-sm flex items-center gap-3">
        <div className="relative w-80">
          <Search className="w-4 h-4 text-[#5A6577] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search staff, action, description..."
            className="w-full pl-9 pr-3 py-2 rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] text-sm"
          />
        </div>

        <select
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-2 text-sm"
        >
          <option value="">All Modules</option>
          {ENTITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <Table
        columns={columns}
        rows={logs}
        loading={loading}
        error={error}
        onRetry={fetchLogs}
        pagination={pagination}
        onPageChange={setPage}
        emptyTitle="No audit entries recorded"
        emptyDescription="Staff actions across bookings, rooms, guests, and settings appear here."
      />
    </div>
  );
}
