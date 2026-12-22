import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  FileText,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import {
  addDaysToDateString,
  diffDays,
  formatCurrency,
  formatDate,
  formatDateTime,
  getTodayString,
} from '../utils/format';
import Table from '../components/Table';
import Modal, { ConfirmModal } from '../components/Modal';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import { SkeletonTable } from '../components/Skeleton';
import { ErrorState } from '../components/StateView';

const BOOKING_STATUSES = ['confirmed', 'checked_in', 'checked_out', 'cancelled'];
const PAYMENT_STATUSES = ['unpaid', 'partial', 'paid'];
const PAYMENT_METHODS = [
  { value: 'card', label: 'Credit / Debit Card' },
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'corporate', label: 'Corporate Account' },
];
const EXTRA_SERVICE_OPTIONS = [
  { key: 'breakfast', label: 'Daily Breakfast', price: 18 },
  { key: 'laundry', label: 'Express Laundry', price: 25 },
  { key: 'airport_pickup', label: 'Airport Pickup', price: 45 },
];

export default function BookingsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const currency = settings.currency || 'USD';

  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState('check_in_date');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    guest_id: '',
    room_id: '',
    check_in_date: getTodayString(),
    check_out_date: addDaysToDateString(getTodayString(), 2),
    guests_count: '1',
    extra_services: [],
    discount_amount: '0',
    payment_status: 'unpaid',
    payment_method: 'card',
    notes: '',
  });

  const [timelineBooking, setTimelineBooking] = useState(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineError, setTimelineError] = useState('');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [actionBusyId, setActionBusyId] = useState(null);

  const loadReferenceLists = useCallback(async () => {
    try {
      const [roomsRes, guestsRes] = await Promise.all([
        api.rooms.list({ all: 'true' }),
        api.guests.list({ all: 'true' }),
      ]);
      setRooms(roomsRes.data || []);
      setGuests(guestsRes.data || []);
    } catch {
      // Handled when modal opens
    }
  }, []);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.bookings.list({
        search,
        status: statusFilter,
        payment_status: paymentFilter,
        payment_method: methodFilter,
        from_date: fromDate,
        to_date: toDate,
        sortBy,
        sortDir,
        page,
        limit: 10,
      });
      setBookings(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, paymentFilter, methodFilter, fromDate, toDate, sortBy, sortDir, page]);

  useEffect(() => {
    loadReferenceLists();
  }, [loadReferenceLists]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => String(r.id) === String(form.room_id)),
    [rooms, form.room_id]
  );

  const estimatedNights = useMemo(
    () => Math.max(0, diffDays(form.check_in_date, form.check_out_date)),
    [form.check_in_date, form.check_out_date]
  );

  const pricePreview = useMemo(() => {
    const rate = selectedRoom ? Number(selectedRoom.nightly_price) : 0;
    const roomSubtotal = estimatedNights > 0 ? estimatedNights * rate : 0;
    const extrasTotal = form.extra_services.reduce((sum, key) => {
      const found = EXTRA_SERVICE_OPTIONS.find((s) => s.key === key);
      return sum + (found ? found.price : 0);
    }, 0);
    const rawDiscount = Math.max(0, Number(form.discount_amount || 0));
    const gross = roomSubtotal + extrasTotal;
    const discount = Math.min(rawDiscount, gross);
    const taxable = Math.max(0, gross - discount);
    const taxRate = editingBooking
      ? Number(editingBooking.tax_rate ?? settings.tax_rate ?? 0)
      : Number(settings.tax_rate ?? 0);
    const taxAmount = Number((taxable * (taxRate / 100)).toFixed(2));
    const total = Number((taxable + taxAmount).toFixed(2));
    return { roomSubtotal, extrasTotal, discount, taxRate, taxAmount, total };
  }, [selectedRoom, estimatedNights, form.extra_services, form.discount_amount, editingBooking, settings.tax_rate]);

  const openCreateModal = () => {
    const today = getTodayString();
    setEditingBooking(null);
    setFormError('');
    setForm({
      guest_id: guests[0] ? String(guests[0].id) : '',
      room_id: rooms[0] ? String(rooms[0].id) : '',
      check_in_date: today,
      check_out_date: addDaysToDateString(today, 2),
      guests_count: '1',
      extra_services: [],
      discount_amount: '0',
      payment_status: 'unpaid',
      payment_method: 'card',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (booking) => {
    setEditingBooking(booking);
    setFormError('');
    setForm({
      guest_id: String(booking.guest_id),
      room_id: String(booking.room_id),
      check_in_date: booking.check_in_date,
      check_out_date: booking.check_out_date,
      guests_count: String(booking.guests_count || 1),
      extra_services: Array.isArray(booking.extra_services)
        ? booking.extra_services.map((s) => s.key || s)
        : [],
      discount_amount: String(booking.discount_amount || 0),
      payment_status: booking.payment_status,
      payment_method: booking.payment_method || 'card',
      notes: booking.notes || '',
    });
    setModalOpen(true);
  };

  const openTimelineModal = async (booking) => {
    setTimelineBooking(booking);
    setTimelineLoading(true);
    setTimelineError('');
    try {
      const res = await api.bookings.get(booking.id);
      setTimelineBooking(res.data);
    } catch (err) {
      setTimelineError(err.message);
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFormError('');
  };

  const toggleExtraService = (key) => {
    setForm((prev) => ({
      ...prev,
      extra_services: prev.extra_services.includes(key)
        ? prev.extra_services.filter((k) => k !== key)
        : [...prev.extra_services, key],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (estimatedNights < 1) {
      setFormError('Check-out date must be after check-in date.');
      return;
    }
    if (selectedRoom && Number(form.guests_count) > selectedRoom.capacity) {
      setFormError(
        `Room #${selectedRoom.room_number} supports up to ${selectedRoom.capacity} guests.`
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        guest_id: Number(form.guest_id),
        room_id: Number(form.room_id),
        check_in_date: form.check_in_date,
        check_out_date: form.check_out_date,
        guests_count: Number(form.guests_count || 1),
        extra_services: form.extra_services,
        discount_amount: Number(form.discount_amount || 0),
        payment_status: form.payment_status,
        payment_method: form.payment_method,
        notes: form.notes,
      };

      if (editingBooking) {
        await api.bookings.update(editingBooking.id, payload);
        toast.success(`Booking #${editingBooking.id} updated.`);
      } else {
        await api.bookings.create(payload);
        toast.success('Reservation created successfully.');
      }
      setModalOpen(false);
      await fetchBookings();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCheckIn = async (booking) => {
    setActionBusyId(booking.id);
    try {
      await api.bookings.checkIn(booking.id);
      toast.success(`${booking.guest_name} checked in to Room #${booking.room_number}.`);
      await fetchBookings();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCheckOut = async (booking) => {
    setActionBusyId(booking.id);
    try {
      await api.bookings.checkOut(booking.id);
      toast.success(`${booking.guest_name} checked out. Room #${booking.room_number} set to cleaning.`);
      await fetchBookings();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setActionBusyId(cancelTarget.id);
    try {
      await api.bookings.cancel(cancelTarget.id);
      toast.success(`Booking #${cancelTarget.id} cancelled.`);
      setCancelTarget(null);
      await fetchBookings();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionBusyId(null);
    }
  };

  const lockDatesOnEdit =
    editingBooking &&
    (editingBooking.status === 'checked_out' || editingBooking.status === 'cancelled');

  const columns = [
    {
      key: 'id',
      header: 'ID',
      sortable: true,
      render: (b) => <span className="font-mono text-xs text-[#5A6577]">#{b.id}</span>,
    },
    {
      key: 'guest_name',
      header: 'Guest',
      sortable: true,
      render: (b) => (
        <div>
          <div className="flex items-center gap-1.5 font-medium text-[#1A2230] dark:text-white">
            <span>{b.guest_name}</span>
            {b.guest_is_vip === 1 && <StatusBadge value="vip" />}
          </div>
          <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
            {b.guests_count || 1} guest(s) • {b.guest_phone}
          </div>
        </div>
      ),
    },
    {
      key: 'room_number',
      header: 'Room',
      sortable: true,
      render: (b) => (
        <div>
          <span className="font-semibold">#{b.room_number}</span>{' '}
          <span className="text-xs text-[#5A6577]">{b.room_type}</span>
        </div>
      ),
    },
    {
      key: 'check_in_date',
      header: 'Stay Dates',
      sortable: true,
      render: (b) => (
        <div>
          <div className="text-xs font-medium">
            {formatDate(b.check_in_date)} → {formatDate(b.check_out_date)}
          </div>
          <div className="text-[11px] text-[#5A6577] dark:text-[#9BA6B5]">
            {b.nights} nights
            {b.extra_services?.length > 0 && ` • +${b.extra_services.length} extras`}
          </div>
        </div>
      ),
    },
    {
      key: 'total_price',
      header: 'Total',
      sortable: true,
      render: (b) => (
        <div>
          <div className="font-semibold tabular-nums">
            {formatCurrency(b.total_price, currency)}
          </div>
          <div className="text-[10px] uppercase text-[#5A6577]">
            {(b.payment_method || 'card').replace('_', ' ')}
          </div>
        </div>
      ),
    },
    {
      key: 'payment_status',
      header: 'Payment',
      sortable: true,
      render: (b) => <StatusBadge value={b.payment_status} />,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (b) => <StatusBadge value={b.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (b) => (
        <div className="inline-flex items-center gap-1">
          {b.status === 'confirmed' && (
            <button
              type="button"
              disabled={actionBusyId === b.id}
              onClick={() => handleCheckIn(b)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[#162436] hover:bg-[#1E3148] text-white disabled:opacity-50"
            >
              <LogIn className="w-3.5 h-3.5" />
              Check In
            </button>
          )}
          {b.status === 'checked_in' && (
            <button
              type="button"
              disabled={actionBusyId === b.id}
              onClick={() => handleCheckOut(b)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[#B5844A] hover:bg-[#9E6F36] text-white disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              Check Out
            </button>
          )}
          <button
            type="button"
            onClick={() => openTimelineModal(b)}
            className="p-1.5 rounded-md text-[#5A6577] hover:bg-[#F7F5F0] dark:hover:bg-slate-800 hover:text-[#1A2230] dark:hover:text-white"
            title="Status timeline"
          >
            <Clock className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/bookings/${b.id}/invoice`)}
            className="p-1.5 rounded-md text-[#5A6577] hover:bg-[#F7F5F0] dark:hover:bg-slate-800 hover:text-[#1E3A5F] dark:hover:text-[#C89B62]"
            title="Printable invoice"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(b)}
            className="p-1.5 rounded-md text-[#5A6577] hover:bg-[#F7F5F0] dark:hover:bg-slate-800 hover:text-[#B5844A]"
            title="Edit booking"
          >
            <Pencil className="w-4 h-4" />
          </button>
          {b.status === 'confirmed' && (
            <button
              type="button"
              onClick={() => setCancelTarget(b)}
              className="p-1.5 rounded-md text-[#5A6577] hover:bg-rose-50 hover:text-[#9B2C2C]"
              title="Cancel booking"
            >
              <XCircle className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-4 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative w-56">
            <Search className="w-4 h-4 text-[#5A6577] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Guest, room #, booking #..."
              className="w-full pl-9 pr-3 py-2 rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] text-sm focus:outline-none focus:ring-2 focus:ring-[#B5844A]/50"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace('_', ' ')}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-2 text-sm"
          >
            <option value="">All Payments</option>
            {PAYMENT_STATUSES.map((p) => (
              <option key={p} value={p}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </option>
            ))}
          </select>

          <select
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-2 text-sm"
          >
            <option value="">All Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-2.5 py-2 text-sm"
            title="From date"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-2.5 py-2 text-sm"
            title="To date"
          />
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] dark:hover:bg-[#9E6F36] text-white text-sm font-medium shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Reservation
        </button>
      </div>

      <Table
        columns={columns}
        rows={bookings}
        loading={loading}
        error={error}
        onRetry={fetchBookings}
        pagination={pagination}
        onPageChange={setPage}
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={(key, dir) => {
          setSortBy(key);
          setSortDir(dir);
          setPage(1);
        }}
        emptyTitle="No bookings found"
        emptyDescription="Create a new reservation or adjust your search and date filters."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBooking ? `Edit Reservation #${editingBooking.id}` : 'New Reservation'}
        subtitle="Overlapping dates on the same room are blocked automatically."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-md text-sm font-medium border border-[#D4CDC1] dark:border-[#253447]"
            >
              Close
            </button>
            <button
              type="submit"
              form="booking-form"
              disabled={saving}
              className="px-4 py-2 rounded-md text-sm font-medium text-white bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingBooking ? 'Update Reservation' : 'Confirm Reservation'}
            </button>
          </>
        }
      >
        <form id="booking-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="px-3.5 py-2.5 rounded-md bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-medium text-[#9B2C2C] dark:text-rose-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Guest"
              name="guest_id"
              type="select"
              value={form.guest_id}
              onChange={handleFormChange}
              options={[
                { value: '', label: 'Select guest...' },
                ...guests.map((g) => ({
                  value: String(g.id),
                  label: `${g.full_name}${g.is_vip ? ' [VIP]' : ''} (${g.phone})`,
                })),
              ]}
              required
            />
            <FormField
              label="Room"
              name="room_id"
              type="select"
              value={form.room_id}
              onChange={handleFormChange}
              disabled={Boolean(lockDatesOnEdit)}
              options={[
                { value: '', label: 'Select room...' },
                ...rooms.map((r) => ({
                  value: String(r.id),
                  label: `#${r.room_number} — ${r.room_type} (${formatCurrency(r.nightly_price, currency)}/n, max ${r.capacity})`,
                })),
              ]}
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <FormField
              label="Check-In Date"
              name="check_in_date"
              type="date"
              value={form.check_in_date}
              onChange={handleFormChange}
              disabled={Boolean(lockDatesOnEdit)}
              required
            />
            <FormField
              label="Check-Out Date"
              name="check_out_date"
              type="date"
              value={form.check_out_date}
              onChange={handleFormChange}
              disabled={Boolean(lockDatesOnEdit)}
              required
            />
            <FormField
              label="Number of Guests"
              name="guests_count"
              type="number"
              min="1"
              max={selectedRoom ? selectedRoom.capacity : 6}
              value={form.guests_count}
              onChange={handleFormChange}
              hint={selectedRoom ? `Max ${selectedRoom.capacity} for Room #${selectedRoom.room_number}` : ''}
              required
            />
          </div>

          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#5A6577] dark:text-[#9BA6B5] mb-2">
              Extra Services
            </span>
            <div className="grid grid-cols-3 gap-3">
              {EXTRA_SERVICE_OPTIONS.map((svc) => {
                const checked = form.extra_services.includes(svc.key);
                return (
                  <label
                    key={svc.key}
                    className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#FBF6EE] dark:bg-[#2B2216] border-[#B5844A] text-[#1A2230] dark:text-white'
                        : 'bg-white dark:bg-[#121C29] border-[#D4CDC1] dark:border-[#253447] text-[#5A6577]'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleExtraService(svc.key)}
                        className="rounded border-[#D4CDC1] text-[#B5844A] focus:ring-[#B5844A]"
                      />
                      {svc.label}
                    </span>
                    <span className="font-semibold tabular-nums">
                      +{formatCurrency(svc.price, currency)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <FormField
              label={`Discount (${currency})`}
              name="discount_amount"
              type="number"
              min="0"
              step="0.01"
              value={form.discount_amount}
              onChange={handleFormChange}
            />
            <FormField
              label="Payment Method"
              name="payment_method"
              type="select"
              value={form.payment_method}
              onChange={handleFormChange}
              options={PAYMENT_METHODS}
            />
            <FormField
              label="Payment Status"
              name="payment_status"
              type="select"
              value={form.payment_status}
              onChange={handleFormChange}
              options={PAYMENT_STATUSES.map((p) => ({
                value: p,
                label: p.charAt(0).toUpperCase() + p.slice(1),
              }))}
            />
          </div>

          <div className="rounded-md bg-[#FAF9F6] dark:bg-[#121C29] border border-[#E5E0D8] dark:border-[#253447] p-4 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#5A6577] dark:text-[#9BA6B5]">
              <span>Room ({estimatedNights} nights)</span>
              <span className="tabular-nums">{formatCurrency(pricePreview.roomSubtotal, currency)}</span>
            </div>
            <div className="flex justify-between text-[#5A6577] dark:text-[#9BA6B5]">
              <span>Extra Services</span>
              <span className="tabular-nums">+{formatCurrency(pricePreview.extrasTotal, currency)}</span>
            </div>
            {pricePreview.discount > 0 && (
              <div className="flex justify-between text-[#2D6A4F] dark:text-emerald-400">
                <span>Discount</span>
                <span className="tabular-nums">-{formatCurrency(pricePreview.discount, currency)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5A6577] dark:text-[#9BA6B5]">
              <span>Tax ({pricePreview.taxRate}%)</span>
              <span className="tabular-nums">+{formatCurrency(pricePreview.taxAmount, currency)}</span>
            </div>
            <div className="pt-2 border-t border-[#E5E0D8] dark:border-[#253447] flex justify-between text-sm font-bold text-[#1A2230] dark:text-white">
              <span>Estimated Total</span>
              <span className="text-[#B5844A] tabular-nums">
                {formatCurrency(pricePreview.total, currency)}
              </span>
            </div>
          </div>

          <FormField
            label="Notes"
            name="notes"
            type="textarea"
            rows={2}
            value={form.notes}
            onChange={handleFormChange}
            placeholder="Special requests, arrival window..."
          />
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(timelineBooking)}
        onClose={() => setTimelineBooking(null)}
        title={timelineBooking ? `Booking #${timelineBooking.id} — Status Timeline` : 'Timeline'}
        subtitle={
          timelineBooking
            ? `${timelineBooking.guest_name} • Room #${timelineBooking.room_number}`
            : ''
        }
      >
        {timelineLoading ? (
          <SkeletonTable rows={3} cols={3} />
        ) : timelineError ? (
          <ErrorState message={timelineError} />
        ) : timelineBooking?.events?.length ? (
          <div className="space-y-4">
            <ol className="relative border-l border-[#D4CDC1] dark:border-[#253447] ml-2.5 space-y-4">
              {timelineBooking.events.map((ev) => (
                <li key={ev.id} className="ml-5">
                  <span className="absolute -left-1.5 mt-1.5 w-3 h-3 rounded-full bg-[#B5844A] ring-4 ring-white dark:ring-[#172231]" />
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge value={ev.status} />
                    <span className="text-[11px] text-[#5A6577] dark:text-[#9BA6B5]">
                      {formatDateTime(ev.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#1A2230] dark:text-slate-200">{ev.note}</p>
                  <p className="text-[11px] text-[#5A6577]">By {ev.actor_name}</p>
                </li>
              ))}
            </ol>
            <div className="pt-3 border-t border-[#E5E0D8] dark:border-[#253447] flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const id = timelineBooking.id;
                  setTimelineBooking(null);
                  navigate(`/bookings/${id}/invoice`);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-[#162436] text-white hover:bg-[#1E3148]"
              >
                <FileText className="w-3.5 h-3.5" />
                Open Printable Invoice
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#5A6577]">No timeline events recorded for this booking.</p>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel Reservation"
        message={
          cancelTarget
            ? `Cancel reservation #${cancelTarget.id} for ${cancelTarget.guest_name} (Room #${cancelTarget.room_number})?`
            : ''
        }
        confirmLabel="Cancel Reservation"
        loading={Boolean(cancelTarget && actionBusyId === cancelTarget.id)}
      />
    </div>
  );
}
