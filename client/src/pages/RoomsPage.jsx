import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, LayoutGrid, List, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency } from '../utils/format';
import Table from '../components/Table';
import Modal, { ConfirmModal } from '../components/Modal';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorState } from '../components/StateView';
import { SkeletonCardGrid } from '../components/Skeleton';

const ROOM_TYPES = ['Single', 'Double', 'Deluxe', 'Suite'];
const ROOM_STATUSES = ['available', 'occupied', 'cleaning', 'maintenance'];
const VIEW_TYPES = ['City', 'Courtyard', 'Garden', 'Harbor', 'Panorama'];
const BED_TYPES = ['Single', 'Twin', 'Queen', 'King', 'King + Sofa', 'King + Twin'];
const AMENITY_OPTIONS = [
  'Wi-Fi',
  'AC',
  'Balcony',
  'Minibar',
  'Desk',
  'Safe',
  'Bathtub',
  'Coffee Maker',
  'Espresso',
];

const INITIAL_FORM = {
  room_number: '',
  room_type: 'Double',
  floor: '1',
  nightly_price: '140',
  capacity: '2',
  status: 'available',
  view_type: 'City',
  bed_type: 'Queen',
  amenities: ['Wi-Fi', 'AC'],
  description: '',
  notes: '',
};

export default function RoomsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { settings } = useSettings();
  const [searchParams] = useSearchParams();
  const isAdmin = user?.role === 'admin';
  const currency = settings.currency || 'USD';

  const [viewMode, setViewMode] = useState('table');
  const [rooms, setRooms] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [viewFilter, setViewFilter] = useState('');
  const [sortBy, setSortBy] = useState('room_number');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [detailRoom, setDetailRoom] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const paramSearch = searchParams.get('search');
    if (paramSearch !== null) {
      setSearch(paramSearch);
      setPage(1);
    }
  }, [searchParams]);

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.rooms.list({
        search,
        status: statusFilter,
        room_type: typeFilter,
        view_type: viewFilter,
        sortBy,
        sortDir,
        ...(viewMode === 'grid' ? { all: 'true' } : { page, limit: 10 }),
      });
      setRooms(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter, viewFilter, sortBy, sortDir, page, viewMode]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const openCreateModal = () => {
    setEditingRoom(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (room) => {
    setEditingRoom(room);
    setForm({
      room_number: room.room_number,
      room_type: room.room_type,
      floor: String(room.floor),
      nightly_price: String(room.nightly_price),
      capacity: String(room.capacity),
      status: room.status,
      view_type: room.view_type || 'City',
      bed_type: room.bed_type || 'Queen',
      amenities: Array.isArray(room.amenities) ? room.amenities : [],
      description: room.description || '',
      notes: room.notes || '',
    });
    setModalOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const toggleAmenity = (amenity) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        floor: Number(form.floor),
        nightly_price: Number(form.nightly_price),
        capacity: Number(form.capacity),
      };

      if (editingRoom) {
        await api.rooms.update(editingRoom.id, payload);
        toast.success(`Room #${form.room_number} updated.`);
      } else {
        await api.rooms.create(payload);
        toast.success(`Room #${form.room_number} created.`);
      }
      setModalOpen(false);
      await fetchRooms();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (room, nextStatus) => {
    try {
      await api.rooms.updateStatus(room.id, nextStatus);
      toast.success(`Room #${room.room_number} marked as ${nextStatus}.`);
      await fetchRooms();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.rooms.remove(deleteTarget.id);
      toast.success(`Room #${deleteTarget.room_number} deleted.`);
      setDeleteTarget(null);
      await fetchRooms();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'room_number',
      header: 'Room',
      sortable: true,
      render: (r) => <span className="font-semibold text-[#1A2230] dark:text-white">#{r.room_number}</span>,
    },
    { key: 'room_type', header: 'Type', sortable: true },
    {
      key: 'floor',
      header: 'Floor / View',
      sortable: true,
      render: (r) => (
        <div>
          <div>Floor {r.floor}</div>
          <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">{r.view_type} View</div>
        </div>
      ),
    },
    {
      key: 'bed_type',
      header: 'Bed & Cap',
      render: (r) => (
        <div>
          <div>{r.bed_type || 'Queen'}</div>
          <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">Up to {r.capacity} guests</div>
        </div>
      ),
    },
    {
      key: 'amenities',
      header: 'Amenities',
      render: (r) => (
        <div className="flex flex-wrap gap-1 max-w-[200px]">
          {(r.amenities || []).slice(0, 3).map((a) => (
            <span
              key={a}
              className="px-1.5 py-0.5 rounded bg-[#F7F5F0] dark:bg-slate-800 border border-[#E5E0D8] dark:border-[#253447] text-[10px] text-[#5A6577] dark:text-[#9BA6B5]"
            >
              {a}
            </span>
          ))}
          {(r.amenities || []).length > 3 && (
            <span className="text-[10px] text-[#5A6577]">+{r.amenities.length - 3}</span>
          )}
        </div>
      ),
    },
    {
      key: 'nightly_price',
      header: 'Rate',
      sortable: true,
      render: (r) => (
        <span className="font-semibold tabular-nums">
          {formatCurrency(r.nightly_price, currency)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (r) => (
        <select
          value={r.status}
          onChange={(e) => handleStatusChange(r, e.target.value)}
          className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-2.5 py-1 text-xs font-medium text-[#1A2230] dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#B5844A]/50"
          aria-label={`Status for room ${r.room_number}`}
        >
          {ROOM_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDetailRoom(r)}
            className="p-1.5 rounded-md text-[#5A6577] hover:bg-[#F7F5F0] dark:hover:bg-slate-800 hover:text-[#1A2230] dark:hover:text-white"
            title="View room details"
          >
            <Eye className="w-4 h-4" />
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => openEditModal(r)}
                className="p-1.5 rounded-md text-[#5A6577] hover:bg-[#F7F5F0] dark:hover:bg-slate-800 hover:text-[#B5844A]"
                title="Edit room"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(r)}
                className="p-1.5 rounded-md text-[#5A6577] hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-[#9B2C2C]"
                title="Delete room"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-4 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-[#5A6577] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search room #, view, notes..."
              className="w-full pl-9 pr-3 py-2 rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] text-sm focus:outline-none focus:ring-2 focus:ring-[#B5844A]/50"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-2 text-sm text-[#1A2230] dark:text-slate-200"
          >
            <option value="">All Statuses</option>
            {ROOM_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-2 text-sm text-[#1A2230] dark:text-slate-200"
          >
            <option value="">All Room Types</option>
            {ROOM_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={viewFilter}
            onChange={(e) => {
              setViewFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-2 text-sm text-[#1A2230] dark:text-slate-200"
          >
            <option value="">All Views</option>
            {VIEW_TYPES.map((v) => (
              <option key={v} value={v}>
                {v} View
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-md border border-[#E5E0D8] dark:border-[#253447] bg-[#F7F5F0] dark:bg-[#121C29] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-[#172231] text-[#1A2230] dark:text-white shadow-sm'
                  : 'text-[#5A6577]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-[#172231] text-[#1A2230] dark:text-white shadow-sm'
                  : 'text-[#5A6577]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Grid
            </button>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] dark:hover:bg-[#9E6F36] text-white text-sm font-medium shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Add Room
            </button>
          )}
        </div>
      </div>

      {viewMode === 'table' ? (
        <Table
          columns={columns}
          rows={rooms}
          loading={loading}
          error={error}
          onRetry={fetchRooms}
          pagination={pagination}
          onPageChange={setPage}
          sortBy={sortBy}
          sortDir={sortDir}
          onSortChange={(key, dir) => {
            setSortBy(key);
            setSortDir(dir);
            setPage(1);
          }}
          emptyTitle="No rooms match your filters"
        />
      ) : loading ? (
        <SkeletonCardGrid count={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchRooms} />
      ) : rooms.length === 0 ? (
        <EmptyState title="No rooms match your filters" />
      ) : (
        <div className="grid grid-cols-4 gap-5">
          {rooms.map((room) => (
            <div
              key={room.id}
              className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-[#B5844A]/60 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-serif text-lg font-bold text-[#1A2230] dark:text-white">
                      Room #{room.room_number}
                    </div>
                    <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
                      {room.room_type} • Floor {room.floor} • {room.view_type}
                    </div>
                  </div>
                  <StatusBadge value={room.status} />
                </div>

                <div className="mt-3 text-lg font-bold text-[#1E3A5F] dark:text-[#C89B62] tabular-nums">
                  {formatCurrency(room.nightly_price, currency)}
                  <span className="text-xs font-normal text-[#5A6577]"> / night</span>
                </div>

                <div className="mt-1.5 text-xs text-[#5A6577] dark:text-[#9BA6B5]">
                  {room.bed_type || 'Queen'} Bed • Up to {room.capacity} guests
                </div>

                {(room.amenities || []).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {room.amenities.slice(0, 4).map((a) => (
                      <span
                        key={a}
                        className="px-1.5 py-0.5 rounded bg-[#F7F5F0] dark:bg-slate-800 border border-[#E5E0D8] dark:border-[#253447] text-[10px] text-[#5A6577] dark:text-[#9BA6B5]"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E5E0D8] dark:border-[#253447] flex items-center justify-between gap-2">
                <select
                  value={room.status}
                  onChange={(e) => handleStatusChange(room, e.target.value)}
                  className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-2.5 py-1 text-xs font-medium"
                >
                  {ROOM_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDetailRoom(room)}
                    className="p-1.5 rounded-md text-[#5A6577] hover:bg-[#F7F5F0] dark:hover:bg-slate-800"
                    title="Room details"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(room)}
                        className="p-1.5 rounded-md text-[#5A6577] hover:bg-[#F7F5F0] dark:hover:bg-slate-800 hover:text-[#B5844A]"
                        title="Edit room"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(room)}
                        className="p-1.5 rounded-md text-[#5A6577] hover:bg-rose-50 hover:text-[#9B2C2C]"
                        title="Delete room"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(detailRoom)}
        onClose={() => setDetailRoom(null)}
        title={detailRoom ? `Room #${detailRoom.room_number} — ${detailRoom.room_type}` : ''}
        subtitle={detailRoom ? `Floor ${detailRoom.floor} • ${detailRoom.view_type} View` : ''}
      >
        {detailRoom && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-3 p-4 rounded-md bg-[#FAF9F6] dark:bg-[#121C29] border border-[#E5E0D8] dark:border-[#253447]">
              <div>
                <div className="text-[11px] uppercase text-[#5A6577]">Rate</div>
                <div className="font-bold text-[#1A2230] dark:text-white">
                  {formatCurrency(detailRoom.nightly_price, currency)} / night
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase text-[#5A6577]">Bed &amp; Capacity</div>
                <div className="font-semibold text-[#1A2230] dark:text-white">
                  {detailRoom.bed_type} • {detailRoom.capacity} guests
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase text-[#5A6577]">Status</div>
                <div className="mt-0.5">
                  <StatusBadge value={detailRoom.status} />
                </div>
              </div>
            </div>

            {detailRoom.description && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6577] mb-1">
                  Description
                </div>
                <p className="text-[#1A2230] dark:text-slate-200 leading-relaxed">
                  {detailRoom.description}
                </p>
              </div>
            )}

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#5A6577] mb-2">
                Amenities
              </div>
              <div className="flex flex-wrap gap-2">
                {(detailRoom.amenities || []).length === 0 ? (
                  <span className="text-xs text-[#5A6577]">No amenities listed.</span>
                ) : (
                  detailRoom.amenities.map((a) => (
                    <span
                      key={a}
                      className="px-2.5 py-1 rounded bg-[#F7F5F0] dark:bg-slate-800 border border-[#E5E0D8] dark:border-[#253447] text-xs font-medium"
                    >
                      {a}
                    </span>
                  ))
                )}
              </div>
            </div>

            {detailRoom.notes && (
              <div className="text-xs text-[#5A6577] border-t border-[#E5E0D8] dark:border-[#253447] pt-3">
                <strong>Operational Notes:</strong> {detailRoom.notes}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRoom ? `Edit Room #${editingRoom.room_number}` : 'Add New Room'}
        size="lg"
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
              form="room-form"
              disabled={saving}
              className="px-4 py-2 rounded-md text-sm font-medium text-white bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingRoom ? 'Save Changes' : 'Create Room'}
            </button>
          </>
        }
      >
        <form id="room-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <FormField
              label="Room Number"
              name="room_number"
              value={form.room_number}
              onChange={handleFormChange}
              placeholder="e.g. 207"
              required
            />
            <FormField
              label="Room Type"
              name="room_type"
              type="select"
              value={form.room_type}
              onChange={handleFormChange}
              options={ROOM_TYPES.map((t) => ({ value: t, label: t }))}
              required
            />
            <FormField
              label="Status"
              name="status"
              type="select"
              value={form.status}
              onChange={handleFormChange}
              options={ROOM_STATUSES.map((s) => ({
                value: s,
                label: s.charAt(0).toUpperCase() + s.slice(1),
              }))}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <FormField
              label="Floor"
              name="floor"
              type="number"
              min="1"
              value={form.floor}
              onChange={handleFormChange}
              required
            />
            <FormField
              label="Capacity"
              name="capacity"
              type="number"
              min="1"
              value={form.capacity}
              onChange={handleFormChange}
              required
            />
            <FormField
              label={`Nightly Price (${currency})`}
              name="nightly_price"
              type="number"
              min="1"
              step="0.01"
              value={form.nightly_price}
              onChange={handleFormChange}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="View"
              name="view_type"
              type="select"
              value={form.view_type}
              onChange={handleFormChange}
              options={VIEW_TYPES.map((v) => ({ value: v, label: `${v} View` }))}
            />
            <FormField
              label="Bed Configuration"
              name="bed_type"
              type="select"
              value={form.bed_type}
              onChange={handleFormChange}
              options={BED_TYPES.map((b) => ({ value: b, label: b }))}
            />
          </div>

          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#5A6577] dark:text-[#9BA6B5] mb-2">
              Room Amenities
            </span>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((amenity) => {
                const selected = form.amenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                      selected
                        ? 'bg-[#162436] text-white border-[#162436] dark:bg-[#B5844A] dark:border-[#B5844A]'
                        : 'bg-white dark:bg-[#121C29] text-[#5A6577] dark:text-[#9BA6B5] border-[#D4CDC1] dark:border-[#253447]'
                    }`}
                  >
                    {amenity}
                  </button>
                );
              })}
            </div>
          </div>

          <FormField
            label="Short Description"
            name="description"
            type="textarea"
            rows={2}
            value={form.description}
            onChange={handleFormChange}
            placeholder="Brief guest-facing overview of layout and view..."
          />

          <FormField
            label="Internal Notes"
            name="notes"
            value={form.notes}
            onChange={handleFormChange}
            placeholder="Front desk or engineering notes..."
          />
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Room"
        message={
          deleteTarget
            ? `Delete Room #${deleteTarget.room_number}? Rooms with active or historical bookings cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Room"
        loading={deleting}
      />
    </div>
  );
}
