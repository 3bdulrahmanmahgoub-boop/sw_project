import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Save, Trash2, UserCog } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import { formatDateTime } from '../utils/format';
import FormField from '../components/FormField';
import Modal, { ConfirmModal } from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import Table from '../components/Table';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'AED', 'EGP', 'SAR'];

export default function SettingsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { settings, setSettings, refreshSettings } = useSettings();
  const isAdmin = user?.role === 'admin';

  const [form, setForm] = useState(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [staff, setStaff] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffError, setStaffError] = useState('');

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'receptionist',
  });
  const [savingUser, setSavingUser] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const loadStaff = useCallback(async () => {
    if (!isAdmin) return;
    setStaffLoading(true);
    setStaffError('');
    try {
      const res = await api.users.list();
      setStaff(res.data || []);
    } catch (err) {
      setStaffError(err.message);
    } finally {
      setStaffLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleSettingsChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await api.settings.update({
        ...form,
        tax_rate: Number(form.tax_rate),
      });
      setSettings(res.data);
      await refreshSettings();
      toast.success('Hotel settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const openCreateUser = () => {
    setEditingStaff(null);
    setUserForm({ name: '', email: '', password: '', role: 'receptionist' });
    setUserModalOpen(true);
  };

  const openEditUser = (u) => {
    setEditingStaff(u);
    setUserForm({ name: u.name, email: u.email, password: '', role: u.role });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setSavingUser(true);
    try {
      if (editingStaff) {
        await api.users.update(editingStaff.id, userForm);
        toast.success(`Updated account for ${userForm.name}.`);
      } else {
        await api.users.create(userForm);
        toast.success(`Created account for ${userForm.name}.`);
      }
      setUserModalOpen(false);
      await loadStaff();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.users.remove(deleteTarget.id);
      toast.success(`Removed account for ${deleteTarget.name}.`);
      setDeleteTarget(null);
      await loadStaff();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const staffColumns = [
    {
      key: 'name',
      header: 'Staff Member',
      render: (u) => <span className="font-semibold text-[#1A2230] dark:text-white">{u.name}</span>,
    },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (u) => <StatusBadge value={u.role} />,
    },
    {
      key: 'created_at',
      header: 'Added',
      render: (u) => <span className="text-xs text-[#5A6577]">{formatDateTime(u.created_at)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (u) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => openEditUser(u)}
            className="p-1.5 rounded-md text-[#5A6577] hover:bg-[#F7F5F0] dark:hover:bg-slate-800 hover:text-[#B5844A]"
            title="Edit staff user"
          >
            <Pencil className="w-4 h-4" />
          </button>
          {u.id !== user?.id && (
            <button
              type="button"
              onClick={() => setDeleteTarget(u)}
              className="p-1.5 rounded-md text-[#5A6577] hover:bg-rose-50 hover:text-[#9B2C2C]"
              title="Delete staff user"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E0D8] dark:border-[#253447] flex items-center justify-between">
          <div>
            <h2 className="font-serif text-base font-bold text-[#1A2230] dark:text-white">
              Property &amp; Billing Configuration
            </h2>
            <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              {isAdmin
                ? 'Configure hotel details, folio tax rate, and display currency.'
                : 'View property details and standard billing policies (Admin required to modify).'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-5">
            <FormField
              label="Hotel Name"
              name="hotel_name"
              value={form.hotel_name}
              onChange={handleSettingsChange}
              disabled={!isAdmin}
              required
            />
            <FormField
              label="Contact Email"
              name="hotel_email"
              type="email"
              value={form.hotel_email}
              onChange={handleSettingsChange}
              disabled={!isAdmin}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-5">
            <FormField
              label="Street Address"
              name="hotel_address"
              value={form.hotel_address}
              onChange={handleSettingsChange}
              disabled={!isAdmin}
              required
            />
            <FormField
              label="Front Desk Phone"
              name="hotel_phone"
              value={form.hotel_phone}
              onChange={handleSettingsChange}
              disabled={!isAdmin}
              required
            />
          </div>

          <div className="grid grid-cols-4 gap-5">
            <FormField
              label="Tax Rate (%)"
              name="tax_rate"
              type="number"
              min="0"
              max="50"
              step="0.1"
              value={form.tax_rate}
              onChange={handleSettingsChange}
              disabled={!isAdmin}
              required
            />
            <FormField
              label="Currency"
              name="currency"
              type="select"
              value={form.currency}
              onChange={handleSettingsChange}
              disabled={!isAdmin}
              options={CURRENCIES.map((c) => ({ value: c, label: c }))}
            />
            <FormField
              label="Check-In Time"
              name="check_in_time"
              type="time"
              value={form.check_in_time}
              onChange={handleSettingsChange}
              disabled={!isAdmin}
              required
            />
            <FormField
              label="Check-Out Time"
              name="check_out_time"
              type="time"
              value={form.check_out_time}
              onChange={handleSettingsChange}
              disabled={!isAdmin}
              required
            />
          </div>

          {isAdmin && (
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] text-white text-sm font-medium shadow-sm disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {savingSettings ? 'Saving...' : 'Save Property Settings'}
              </button>
            </div>
          )}
        </form>
      </div>

      {isAdmin && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCog className="w-5 h-5 text-[#B5844A]" />
              <div>
                <h2 className="font-serif text-base font-bold text-[#1A2230] dark:text-white">
                  Staff Accounts &amp; Roles
                </h2>
                <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
                  Manage administrator and front-desk receptionist logins
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openCreateUser}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] text-white text-sm font-medium shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Add Staff User
            </button>
          </div>

          <Table
            columns={staffColumns}
            rows={staff}
            loading={staffLoading}
            error={staffError}
            onRetry={loadStaff}
          />
        </div>
      )}

      <Modal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingStaff ? `Edit Staff: ${editingStaff.name}` : 'Create Staff Account'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="px-4 py-2 rounded-md text-sm font-medium border border-[#D4CDC1] dark:border-[#253447]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="staff-user-form"
              disabled={savingUser}
              className="px-4 py-2 rounded-md text-sm font-medium text-white bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] disabled:opacity-50"
            >
              {savingUser ? 'Saving...' : editingStaff ? 'Update User' : 'Create User'}
            </button>
          </>
        }
      >
        <form id="staff-user-form" onSubmit={handleSaveUser} className="space-y-4">
          <FormField
            label="Full Name"
            name="name"
            value={userForm.name}
            onChange={(e) => setUserForm((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <FormField
            label="Email Address"
            name="email"
            type="email"
            value={userForm.email}
            onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
            required
          />
          <FormField
            label={editingStaff ? 'New Password (optional)' : 'Password'}
            name="password"
            type="password"
            value={userForm.password}
            onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
            placeholder={editingStaff ? 'Leave blank to keep existing password' : 'Minimum 6 characters'}
            required={!editingStaff}
          />
          <FormField
            label="Role"
            name="role"
            type="select"
            value={userForm.role}
            onChange={(e) => setUserForm((p) => ({ ...p, role: e.target.value }))}
            options={[
              { value: 'receptionist', label: 'Receptionist' },
              { value: 'admin', label: 'Administrator' },
            ]}
          />
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteUser}
        title="Remove Staff Account"
        message={
          deleteTarget
            ? `Delete login access for ${deleteTarget.name} (${deleteTarget.email})?`
            : ''
        }
        confirmLabel="Remove User"
        loading={deleting}
      />
    </div>
  );
}
