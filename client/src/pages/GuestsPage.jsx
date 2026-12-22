import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Crown, History, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency, formatDate } from '../utils/format';
import Table from '../components/Table';
import Modal, { ConfirmModal } from '../components/Modal';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import { ErrorState } from '../components/StateView';
import { SkeletonTable } from '../components/Skeleton';

const ID_TYPES = ['Passport', 'National ID', 'Driver License'];

const INITIAL_FORM = {
  full_name: '',
  email: '',
  phone: '',
  id_type: 'Passport',
  id_number: '',
  nationality: '',
  is_vip: false,
  notes: '',
};

export default function GuestsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { settings } = useSettings();
  const [searchParams] = useSearchParams();
  const isAdmin = user?.role === 'admin';
  const currency = settings.currency || 'USD';

  const [guests, setGuests] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [vipFilter, setVipFilter] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [selectedGuestDetail, setSelectedGuestDetail] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const paramSearch = searchParams.get('search');
    if (paramSearch !== null) {
      setSearch(paramSearch);
      setPage(1);
    }
  }, [searchParams]);

  const fetchGuests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.guests.list({
        search,
        vip: vipFilter,
        sortBy,
        sortDir,
        page,
        limit: 10,
      });
      setGuests(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, vipFilter, sortBy, sortDir, page]);

  useEffect(() => {
    fetchGuests();
  }, [fetchGuests]);

  const openCreateModal = () => {
    setEditingGuest(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (guest) => {
    setEditingGuest(guest);
    setForm({
      full_name: guest.full_name,
      email: guest.email,
      phone: guest.phone,
      id_type: guest.id_type || 'Passport',
      id_number: guest.id_number,
      nationality: guest.nationality || '',
      is_vip: Boolean(guest.is_vip),
      notes: guest.notes || '',
    });
    setModalOpen(true);
  };

  const openHistoryModal = async (guest) => {
    setHistoryOpen(true);
    setHistoryLoading(true);
    setHistoryError('');
    setSelectedGuestDetail(null);
    try {
      const res = await api.guests.get(guest.id);
      setSelectedGuestDetail(res.data);
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingGuest) {
        await api.guests.update(editingGuest.id, form);
        toast.success(`Guest ${form.full_name} updated.`);
      } else {
        await api.guests.create(form);
        toast.success(`Guest ${form.full_name} added.`);
      }
      setModalOpen(false);
      await fetchGuests();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.guests.remove(deleteTarget.id);
      toast.success(`Guest ${deleteTarget.full_name} deleted.`);
      setDeleteTarget(null);
      await fetchGuests();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'full_name',
      header: 'Guest',
      sortable: true,
      render: (g) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#1A2230] dark:text-white">{g.full_name}</span>
            {g.is_vip === 1 && <StatusBadge value="vip" />}
          </div>
          <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">{g.email}</div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Contact',
      render: (g) => (
        <div>
          <div>{g.phone}</div>
          <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
            {g.nationality || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'id_number',
      header: 'Identification',
      render: (g) => (
        <div>
          <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">{g.id_type || 'Passport'}</div>
          <span className="font-mono text-xs text-[#1A2230] dark:text-slate-200">{g.id_number}</span>
        </div>
      ),
    },
    {
      key: 'total_stays',
      header: 'Stays',
      sortable: true,
      render: (g) => <span className="font-semibold tabular-nums">{g.total_stays || 0}</span>,
    },
    {
      key: 'total_spent',
      header: 'Total Spent',
      sortable: true,
      render: (g) => (
        <span className="font-semibold tabular-nums">
          {formatCurrency(g.total_spent || 0, currency)}
        </span>
      ),
    },
    {
      key: 'last_stay',
      header: 'Last Check-In',
      sortable: true,
      render: (g) => (
        <span className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
          {formatDate(g.last_stay)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (g) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openHistoryModal(g)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[#F7F5F0] dark:bg-[#121C29] border border-[#E5E0D8] dark:border-[#253447] text-[#1A2230] dark:text-slate-200 hover:bg-[#EAE5DC] dark:hover:bg-slate-800"
          >
            <History className="w-3.5 h-3.5" />
            History
          </button>
          <button
            type="button"
            onClick={() => openEditModal(g)}
            className="p-1.5 rounded-md text-[#5A6577] hover:bg-[#F7F5F0] dark:hover:bg-slate-800 hover:text-[#B5844A]"
            title="Edit guest"
          >
            <Pencil className="w-4 h-4" />
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setDeleteTarget(g)}
              className="p-1.5 rounded-md text-[#5A6577] hover:bg-rose-50 hover:text-[#9B2C2C]"
              title="Delete guest"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-4 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative w-80">
            <Search className="w-4 h-4 text-[#5A6577] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, phone, ID, nationality..."
              className="w-full pl-9 pr-3 py-2 rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] text-sm focus:outline-none focus:ring-2 focus:ring-[#B5844A]/50"
            />
          </div>

          <select
            value={vipFilter}
            onChange={(e) => {
              setVipFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-2 text-sm"
          >
            <option value="">All Guests</option>
            <option value="true">VIP Guests Only</option>
            <option value="false">Standard Guests</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] dark:hover:bg-[#9E6F36] text-white text-sm font-medium shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Guest
        </button>
      </div>

      <Table
        columns={columns}
        rows={guests}
        loading={loading}
        error={error}
        onRetry={fetchGuests}
        pagination={pagination}
        onPageChange={setPage}
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={(key, dir) => {
          setSortBy(key);
          setSortDir(dir);
          setPage(1);
        }}
        emptyTitle="No guests found"
        emptyDescription="Add a new guest profile or clear your search filter."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGuest ? `Edit Guest: ${editingGuest.full_name}` : 'Register New Guest'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-md text-sm font-medium border border-[#D4CDC1] dark:border-[#253447]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="guest-form"
              disabled={saving}
              className="px-4 py-2 rounded-md text-sm font-medium text-white bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingGuest ? 'Save Changes' : 'Register Guest'}
            </button>
          </>
        }
      >
        <form id="guest-form" onSubmit={handleSave} className="space-y-4">
          <FormField
            label="Full Name"
            name="full_name"
            value={form.full_name}
            onChange={handleFormChange}
            placeholder="e.g. Jordan Rivera"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleFormChange}
              placeholder="guest@example.com"
              required
            />
            <FormField
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={handleFormChange}
              placeholder="+1-555-0199"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <FormField
              label="ID Type"
              name="id_type"
              type="select"
              value={form.id_type}
              onChange={handleFormChange}
              options={ID_TYPES.map((t) => ({ value: t, label: t }))}
            />
            <FormField
              label="ID Number"
              name="id_number"
              value={form.id_number}
              onChange={handleFormChange}
              placeholder="Document number"
              required
            />
            <FormField
              label="Nationality"
              name="nationality"
              value={form.nationality}
              onChange={handleFormChange}
              placeholder="e.g. Canada"
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-md border border-[#E5E0D8] dark:border-[#253447] bg-[#FAF9F6] dark:bg-[#121C29] cursor-pointer">
            <input
              type="checkbox"
              name="is_vip"
              checked={form.is_vip}
              onChange={handleFormChange}
              className="rounded border-[#D4CDC1] text-[#B5844A] focus:ring-[#B5844A]"
            />
            <Crown className="w-4 h-4 text-[#B5844A]" />
            <div>
              <div className="text-xs font-semibold text-[#1A2230] dark:text-white">
                Mark as VIP Guest
              </div>
              <div className="text-[11px] text-[#5A6577] dark:text-[#9BA6B5]">
                Highlights guest across arrivals, dashboard, and folios
              </div>
            </div>
          </label>

          <FormField
            label="Preferences / Notes"
            name="notes"
            type="textarea"
            value={form.notes}
            onChange={handleFormChange}
            placeholder="Bedding preferences, loyalty notes..."
          />
        </form>
      </Modal>

      <Modal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={
          selectedGuestDetail
            ? `Stay History — ${selectedGuestDetail.full_name}`
            : 'Guest Stay History'
        }
        size="xl"
      >
        {historyLoading ? (
          <SkeletonTable rows={4} cols={5} />
        ) : historyError ? (
          <ErrorState message={historyError} />
        ) : selectedGuestDetail ? (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-4 p-4 rounded-md bg-[#FAF9F6] dark:bg-[#121C29] border border-[#E5E0D8] dark:border-[#253447] text-xs">
              <div>
                <span className="text-[#5A6577]">Email:</span>{' '}
                <strong className="text-[#1A2230] dark:text-white">{selectedGuestDetail.email}</strong>
              </div>
              <div>
                <span className="text-[#5A6577]">Phone:</span>{' '}
                <strong className="text-[#1A2230] dark:text-white">{selectedGuestDetail.phone}</strong>
              </div>
              <div>
                <span className="text-[#5A6577]">{selectedGuestDetail.id_type || 'ID'}:</span>{' '}
                <strong className="text-[#1A2230] dark:text-white">
                  {selectedGuestDetail.id_number}
                  {selectedGuestDetail.nationality ? ` (${selectedGuestDetail.nationality})` : ''}
                </strong>
              </div>
            </div>

            {selectedGuestDetail.bookings.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#5A6577]">
                No reservations recorded for this guest.
              </div>
            ) : (
              <table className="w-full text-left text-sm border border-[#E5E0D8] dark:border-[#253447] rounded-md overflow-hidden">
                <thead className="bg-[#FAF9F6] dark:bg-[#121C29] border-b border-[#E5E0D8] dark:border-[#253447] text-[11px] uppercase tracking-wider text-[#5A6577]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Booking</th>
                    <th className="px-4 py-2.5 font-semibold">Room</th>
                    <th className="px-4 py-2.5 font-semibold">Dates</th>
                    <th className="px-4 py-2.5 font-semibold">Total</th>
                    <th className="px-4 py-2.5 font-semibold">Payment</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#253447]">
                  {selectedGuestDetail.bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#5A6577]">#{b.id}</td>
                      <td className="px-4 py-2.5">
                        <span className="font-semibold">#{b.room_number}</span>{' '}
                        <span className="text-xs text-[#5A6577]">{b.room_type}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {formatDate(b.check_in_date)} → {formatDate(b.check_out_date)} ({b.nights}n)
                      </td>
                      <td className="px-4 py-2.5 font-semibold tabular-nums">
                        {formatCurrency(b.total_price, currency)}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge value={b.payment_status} />
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge value={b.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : null}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Guest"
        message={
          deleteTarget
            ? `Delete guest profile for ${deleteTarget.full_name}? Guests with existing reservations cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Guest"
        loading={deleting}
      />
    </div>
  );
}
