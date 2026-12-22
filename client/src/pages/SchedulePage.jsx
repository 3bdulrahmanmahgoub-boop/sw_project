import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDate, getTodayString } from '../utils/format';
import Table from '../components/Table';
import Modal, { ConfirmModal } from '../components/Modal';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorState } from '../components/StateView';
import { SkeletonTable } from '../components/Skeleton';

const TASK_TYPES = ['housekeeping', 'maintenance'];
const TASK_STATUSES = ['pending', 'in_progress', 'completed', 'cancelled'];

function shiftMonth(monthStr, delta) {
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function SchedulePage() {
  const toast = useToast();
  const today = getTodayString();

  const [month, setMonth] = useState(today.slice(0, 7));
  const [timelineData, setTimelineData] = useState(null);
  const [timelineLoading, setTimelineLoading] = useState(true);
  const [timelineError, setTimelineError] = useState('');

  const [appointments, setAppointments] = useState([]);
  const [apptPagination, setApptPagination] = useState(null);
  const [apptLoading, setApptLoading] = useState(true);
  const [apptError, setApptError] = useState('');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    room_id: '',
    task_type: 'housekeeping',
    title: '',
    scheduled_date: today,
    scheduled_time: '10:00',
    staff_name: '',
    status: 'pending',
    notes: '',
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchTimeline = useCallback(async () => {
    setTimelineLoading(true);
    setTimelineError('');
    try {
      const res = await api.schedule.getMonthly(month);
      setTimelineData(res);
    } catch (err) {
      setTimelineError(err.message);
    } finally {
      setTimelineLoading(false);
    }
  }, [month]);

  const fetchAppointments = useCallback(async () => {
    setApptLoading(true);
    setApptError('');
    try {
      const res = await api.appointments.list({
        search,
        task_type: typeFilter,
        status: statusFilter,
        page,
        limit: 8,
      });
      setAppointments(res.data || []);
      setApptPagination(res.pagination || null);
    } catch (err) {
      setApptError(err.message);
    } finally {
      setApptLoading(false);
    }
  }, [search, typeFilter, statusFilter, page]);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const openCreateModal = (presetRoomId = '', presetDate = today) => {
    const rooms = timelineData?.rooms || [];
    setEditingAppt(null);
    setForm({
      room_id: presetRoomId ? String(presetRoomId) : rooms[0] ? String(rooms[0].id) : '',
      task_type: 'housekeeping',
      title: '',
      scheduled_date: presetDate,
      scheduled_time: '10:00',
      staff_name: '',
      status: 'pending',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (appt) => {
    setEditingAppt(appt);
    setForm({
      room_id: String(appt.room_id),
      task_type: appt.task_type,
      title: appt.title,
      scheduled_date: appt.scheduled_date,
      scheduled_time: appt.scheduled_time,
      staff_name: appt.staff_name,
      status: appt.status,
      notes: appt.notes || '',
    });
    setModalOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        room_id: Number(form.room_id),
      };
      if (editingAppt) {
        await api.appointments.update(editingAppt.id, payload);
        toast.success('Appointment updated.');
      } else {
        await api.appointments.create(payload);
        toast.success('Task assigned.');
      }
      setModalOpen(false);
      await Promise.all([fetchTimeline(), fetchAppointments()]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (appt, status) => {
    try {
      await api.appointments.update(appt.id, { status });
      toast.success(`Task "${appt.title}" updated.`);
      await Promise.all([fetchTimeline(), fetchAppointments()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.appointments.remove(deleteTarget.id);
      toast.success('Appointment deleted.');
      setDeleteTarget(null);
      await Promise.all([fetchTimeline(), fetchAppointments()]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const days = timelineData
    ? Array.from({ length: timelineData.daysInMonth }, (_, i) => i + 1)
    : [];

  const columns = [
    {
      key: 'room_number',
      header: 'Room',
      render: (a) => (
        <div>
          <span className="font-semibold">#{a.room_number}</span>{' '}
          <span className="text-xs text-[#5A6577]">{a.room_type}</span>
        </div>
      ),
    },
    {
      key: 'task_type',
      header: 'Type',
      render: (a) => <StatusBadge value={a.task_type} />,
    },
    {
      key: 'title',
      header: 'Task',
      render: (a) => (
        <div>
          <div className="font-medium text-[#1A2230] dark:text-white">{a.title}</div>
          {a.notes && <div className="text-xs text-[#5A6577] line-clamp-1">{a.notes}</div>}
        </div>
      ),
    },
    {
      key: 'scheduled_date',
      header: 'Date & Time',
      render: (a) => (
        <div>
          <div className="text-xs font-medium">{formatDate(a.scheduled_date)}</div>
          <div className="text-xs text-[#5A6577]">{a.scheduled_time}</div>
        </div>
      ),
    },
    {
      key: 'staff_name',
      header: 'Assigned Staff',
      render: (a) => <span className="font-medium">{a.staff_name}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) => (
        <select
          value={a.status}
          onChange={(e) => handleQuickStatus(a, e.target.value)}
          className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-2.5 py-1 text-xs font-medium"
        >
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (a) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => openEditModal(a)}
            className="p-1.5 rounded-md text-[#5A6577] hover:bg-[#F7F5F0] dark:hover:bg-slate-800 hover:text-[#B5844A]"
            title="Edit appointment"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(a)}
            className="p-1.5 rounded-md text-[#5A6577] hover:bg-rose-50 hover:text-[#9B2C2C]"
            title="Delete appointment"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            className="p-2 rounded-md border border-[#D4CDC1] dark:border-[#253447] hover:bg-[#FAF9F6] dark:hover:bg-slate-800"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-1.5 text-sm font-semibold"
          />
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            className="p-2 rounded-md border border-[#D4CDC1] dark:border-[#253447] hover:bg-[#FAF9F6] dark:hover:bg-slate-800"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="ml-4 flex items-center gap-4 text-xs text-[#5A6577] dark:text-[#9BA6B5]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#2B6CB0] inline-block" /> Confirmed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#162436] inline-block" /> Checked In
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-slate-400 inline-block" /> Checked Out
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B5844A] inline-block" /> Task
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] dark:hover:bg-[#9E6F36] text-white text-sm font-medium shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Assign Task
        </button>
      </div>

      {timelineLoading ? (
        <SkeletonTable rows={8} cols={10} />
      ) : timelineError ? (
        <ErrorState message={timelineError} onRetry={fetchTimeline} />
      ) : !timelineData || timelineData.rooms.length === 0 ? (
        <EmptyState title="No rooms configured" description="Add rooms to view the monthly timeline." />
      ) : (
        <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5E0D8] dark:border-[#253447] flex items-center justify-between">
            <h2 className="font-serif text-sm font-bold text-[#1A2230] dark:text-white">
              Room Occupancy Timeline ({month})
            </h2>
            <span className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              Click any cell to schedule housekeeping or maintenance
            </span>
          </div>

          <div className="overflow-x-auto max-h-[520px]">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF9F6] dark:bg-[#121C29] border-b border-[#E5E0D8] dark:border-[#253447]">
                  <th className="sticky left-0 z-10 bg-[#FAF9F6] dark:bg-[#121C29] px-3 py-2.5 text-left font-semibold text-[#5A6577] border-r border-[#E5E0D8] dark:border-[#253447] min-w-[130px]">
                    Room
                  </th>
                  {days.map((d) => {
                    const dayStr = `${month}-${String(d).padStart(2, '0')}`;
                    const isToday = dayStr === today;
                    return (
                      <th
                        key={d}
                        className={`px-1 py-2 text-center font-semibold min-w-[34px] border-r border-[#E5E0D8]/50 dark:border-[#253447] ${
                          isToday
                            ? 'bg-[#FBF6EE] dark:bg-[#2B2216] text-[#9E6F36] dark:text-[#C89B62]'
                            : 'text-[#5A6577]'
                        }`}
                      >
                        {d}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#253447]">
                {timelineData.rooms.map((room) => {
                  const roomBookings = timelineData.bookings.filter((b) => b.room_id === room.id);
                  const roomAppts = timelineData.appointments.filter((a) => a.room_id === room.id);

                  return (
                    <tr key={room.id} className="hover:bg-[#FAF9F6]/60 dark:hover:bg-[#1D2B3D]/50">
                      <td className="sticky left-0 z-10 bg-white dark:bg-[#172231] px-3 py-2 border-r border-[#E5E0D8] dark:border-[#253447]">
                        <div className="font-semibold text-[#1A2230] dark:text-white">
                          #{room.room_number}
                        </div>
                        <div className="text-[11px] text-[#5A6577]">{room.room_type}</div>
                      </td>

                      {days.map((d) => {
                        const dayStr = `${month}-${String(d).padStart(2, '0')}`;
                        const activeBooking = roomBookings.find(
                          (b) => b.check_in_date <= dayStr && b.check_out_date > dayStr
                        );
                        const dayAppts = roomAppts.filter((a) => a.scheduled_date === dayStr);

                        let barColor = '';
                        if (activeBooking) {
                          barColor =
                            activeBooking.status === 'checked_in'
                              ? 'bg-[#162436] text-white'
                              : activeBooking.status === 'checked_out'
                                ? 'bg-slate-400 text-white'
                                : 'bg-[#2B6CB0] text-white';
                        }

                        const isStart = activeBooking && activeBooking.check_in_date === dayStr;

                        return (
                          <td
                            key={d}
                            onClick={() => openCreateModal(room.id, dayStr)}
                            title={
                              activeBooking
                                ? `${activeBooking.guest_name} (${activeBooking.check_in_date} → ${activeBooking.check_out_date})`
                                : `Schedule task for Room #${room.room_number} on ${dayStr}`
                            }
                            className={`p-0.5 border-r border-[#E5E0D8]/40 dark:border-[#253447]/60 cursor-pointer relative h-9 ${
                              dayStr === today ? 'bg-[#FBF6EE]/60 dark:bg-[#2B2216]/30' : ''
                            }`}
                          >
                            {activeBooking && (
                              <div
                                className={`h-6 rounded-[2px] flex items-center px-1 text-[10px] font-medium truncate ${barColor}`}
                              >
                                {isStart ? activeBooking.guest_name.split(' ')[0] : ''}
                              </div>
                            )}
                            {dayAppts.length > 0 && (
                              <span
                                title={dayAppts
                                  .map((a) => `${a.task_type}: ${a.title} (${a.staff_name})`)
                                  .join('\n')}
                                className="absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full bg-[#B5844A] ring-1 ring-white"
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-4 shadow-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 font-serif text-sm font-bold text-[#1A2230] dark:text-white mr-2">
              <Wrench className="w-4 h-4 text-[#B5844A]" />
              Housekeeping &amp; Maintenance
            </div>

            <div className="relative w-64">
              <Search className="w-4 h-4 text-[#5A6577] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search task, staff, room #..."
                className="w-full pl-9 pr-3 py-1.5 rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] text-sm"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-1.5 text-sm"
            >
              <option value="">All Types</option>
              {TASK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-1.5 text-sm"
            >
              <option value="">All Statuses</option>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Table
          columns={columns}
          rows={appointments}
          loading={apptLoading}
          error={apptError}
          onRetry={fetchAppointments}
          pagination={apptPagination}
          onPageChange={setPage}
          emptyTitle="No scheduled tasks"
          emptyDescription="Assign a housekeeping or maintenance task above or from the timeline."
        />
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAppt ? 'Edit Scheduled Task' : 'Assign Housekeeping / Maintenance Task'}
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
              form="appointment-form"
              disabled={saving}
              className="px-4 py-2 rounded-md text-sm font-medium text-white bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingAppt ? 'Save Changes' : 'Assign Task'}
            </button>
          </>
        }
      >
        <form id="appointment-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Room"
              name="room_id"
              type="select"
              value={form.room_id}
              onChange={handleFormChange}
              options={[
                { value: '', label: 'Select a room...' },
                ...(timelineData?.rooms || []).map((r) => ({
                  value: String(r.id),
                  label: `Room #${r.room_number} (${r.room_type})`,
                })),
              ]}
              required
            />
            <FormField
              label="Task Type"
              name="task_type"
              type="select"
              value={form.task_type}
              onChange={handleFormChange}
              options={TASK_TYPES.map((t) => ({
                value: t,
                label: t.charAt(0).toUpperCase() + t.slice(1),
              }))}
              required
            />
          </div>

          <FormField
            label="Task Title"
            name="title"
            value={form.title}
            onChange={handleFormChange}
            placeholder="e.g. Turnover cleaning, Replace AC filter"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Date"
              name="scheduled_date"
              type="date"
              value={form.scheduled_date}
              onChange={handleFormChange}
              required
            />
            <FormField
              label="Time"
              name="scheduled_time"
              type="time"
              value={form.scheduled_time}
              onChange={handleFormChange}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Staff Member"
              name="staff_name"
              value={form.staff_name}
              onChange={handleFormChange}
              placeholder="e.g. Maria Lopez"
              required
            />
            <FormField
              label="Status"
              name="status"
              type="select"
              value={form.status}
              onChange={handleFormChange}
              options={TASK_STATUSES.map((s) => ({
                value: s,
                label: s.replace('_', ' '),
              }))}
            />
          </div>

          <FormField
            label="Notes"
            name="notes"
            type="textarea"
            value={form.notes}
            onChange={handleFormChange}
            placeholder="Instructions for staff..."
          />
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={
          deleteTarget
            ? `Delete task "${deleteTarget.title}" for Room #${deleteTarget.room_number}?`
            : ''
        }
        confirmLabel="Delete Task"
        loading={deleting}
      />
    </div>
  );
}
