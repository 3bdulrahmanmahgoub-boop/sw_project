import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BedDouble,
  CalendarClock,
  Crown,
  DollarSign,
  DoorOpen,
  LogIn,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency, formatDate } from '../utils/format';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorState } from '../components/StateView';
import { SkeletonDashboard } from '../components/Skeleton';

export default function DashboardPage() {
  const toast = useToast();
  const { settings } = useSettings();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chartMode, setChartMode] = useState('bar');
  const [busyBookingId, setBusyBookingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.dashboard.getSummary();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickAction = async (bookingId, action) => {
    setBusyBookingId(bookingId);
    try {
      if (action === 'check-in') {
        await api.bookings.checkIn(bookingId);
        toast.success('Guest checked in and room marked occupied.');
      } else {
        await api.bookings.checkOut(bookingId);
        toast.success('Guest checked out and room queued for cleaning.');
      }
      await loadDashboard();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyBookingId(null);
    }
  };

  if (loading) return <SkeletonDashboard />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;
  if (!data) {
    return (
      <EmptyState
        title="No operational data available"
        description="Initialize sample records or create rooms and bookings to view live desk metrics."
      />
    );
  }

  const {
    kpis,
    roomBreakdown,
    todayCheckIns,
    todayCheckOuts,
    upcomingArrivals = [],
    revenueByRoomType = [],
    chartData,
  } = data;

  const currency = settings.currency || 'USD';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#5A6577] dark:text-[#9BA6B5]">
          Daily operations overview for{' '}
          <strong className="text-[#1A2230] dark:text-white">{formatDate(data.today)}</strong>
        </p>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium bg-white dark:bg-[#172231] border border-[#D4CDC1] dark:border-[#253447] text-[#1A2230] dark:text-slate-200 hover:bg-[#FAF9F6] dark:hover:bg-slate-800 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Snapshot
        </button>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <StatCard
          title="Today's Check-Ins"
          value={kpis.checkInsToday}
          subtitle={`${kpis.checkInsPending} awaiting arrival`}
          icon={LogIn}
          accent="sky"
        />
        <StatCard
          title="Today's Check-Outs"
          value={kpis.checkOutsToday}
          subtitle={`${kpis.checkOutsPending} still in house (${kpis.lateCheckOutsCount || 0} due/overdue)`}
          icon={LogOut}
          accent="amber"
        />
        <StatCard
          title="Occupancy Rate"
          value={`${kpis.occupancyRate}%`}
          subtitle={`${kpis.occupiedRooms} of ${kpis.totalRooms} rooms occupied`}
          icon={BedDouble}
          accent="navy"
        />
        <StatCard
          title="Available Rooms"
          value={kpis.availableRooms ?? roomBreakdown.available}
          subtitle={`${roomBreakdown.cleaning} cleaning • ${roomBreakdown.maintenance} maintenance`}
          icon={DoorOpen}
          accent="sage"
        />
        <StatCard
          title="Month-to-Date Revenue"
          value={formatCurrency(kpis.monthRevenue, currency)}
          subtitle={`${kpis.monthBookings} active reservations this month`}
          icon={DollarSign}
          accent="brass"
        />
        <StatCard
          title="VIP & Open Balances"
          value={`${kpis.vipInHouse || 0} VIP`}
          subtitle={`${kpis.unpaidActiveCount || 0} open balances (${formatCurrency(kpis.unpaidActiveAmount || 0, currency)})`}
          icon={Crown}
          accent="brass"
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif text-base font-bold text-[#1A2230] dark:text-[#EFECE6]">
                14-Day Daily Revenue
              </h2>
              <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
                Prorated nightly revenue across active stays
              </p>
            </div>
            <div className="inline-flex rounded-md border border-[#E5E0D8] dark:border-[#253447] bg-[#F7F5F0] dark:bg-[#121C29] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setChartMode('bar')}
                className={`px-3 py-1 rounded font-medium transition-colors ${
                  chartMode === 'bar'
                    ? 'bg-white dark:bg-[#172231] text-[#1A2230] dark:text-white shadow-sm'
                    : 'text-[#5A6577] dark:text-[#9BA6B5]'
                }`}
              >
                Bar
              </button>
              <button
                type="button"
                onClick={() => setChartMode('line')}
                className={`px-3 py-1 rounded font-medium transition-colors ${
                  chartMode === 'line'
                    ? 'bg-white dark:bg-[#172231] text-[#1A2230] dark:text-white shadow-sm'
                    : 'text-[#5A6577] dark:text-[#9BA6B5]'
                }`}
              >
                Line
              </button>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'bar' ? (
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5A6577' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#5A6577' }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val, currency), 'Revenue']}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Bar dataKey="revenue" fill="#1E3A5F" radius={[3, 3, 0, 0]} />
                </BarChart>
              ) : (
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5A6577' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#5A6577' }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val, currency), 'Revenue']}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#B5844A"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#B5844A' }}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="font-serif text-base font-bold text-[#1A2230] dark:text-[#EFECE6]">
              Room Status Distribution
            </h2>
            <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5] mt-0.5">
              Live status across {kpis.totalRooms} rooms
            </p>

            <div className="mt-5 space-y-3.5">
              {[
                { label: 'Available', count: roomBreakdown.available, color: 'bg-[#2D6A4F]' },
                { label: 'Occupied', count: roomBreakdown.occupied, color: 'bg-[#1E3A5F]' },
                { label: 'Cleaning', count: roomBreakdown.cleaning, color: 'bg-[#B5844A]' },
                { label: 'Maintenance', count: roomBreakdown.maintenance, color: 'bg-[#9B2C2C]' },
              ].map((item) => {
                const pct =
                  kpis.totalRooms > 0 ? Math.round((item.count / kpis.totalRooms) * 100) : 0;
                return (
                  <div key={item.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-[#1A2230] dark:text-slate-200">
                        {item.label}
                      </span>
                      <span className="text-[#5A6577] dark:text-[#9BA6B5] tabular-nums">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F7F5F0] dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#E5E0D8] dark:border-[#253447] flex items-center justify-between text-xs">
            <span className="text-[#5A6577] dark:text-[#9BA6B5]">Tasks queued today</span>
            <Link
              to="/schedule"
              className="px-2.5 py-1 rounded bg-[#FBF6EE] dark:bg-[#2B2216] text-[#9E6F36] dark:text-[#D4A76A] font-semibold border border-[#E6D3B3] dark:border-[#5C4426]"
            >
              {kpis.pendingTasksToday} tasks
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-6 shadow-sm">
          <div className="mb-4">
            <h2 className="font-serif text-base font-bold text-[#1A2230] dark:text-[#EFECE6]">
              14-Day Occupancy Trend
            </h2>
            <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              Percentage of rooms occupied per night
            </p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5A6577' }} />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#5A6577' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  formatter={(val) => [`${val}%`, 'Occupancy']}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="occupancyRate"
                  stroke="#2D6A4F"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#2D6A4F' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-6 shadow-sm">
          <div className="mb-4">
            <h2 className="font-serif text-base font-bold text-[#1A2230] dark:text-[#EFECE6]">
              Monthly Revenue by Room Type
            </h2>
            <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              Current month bookings grouped by room category
            </p>
          </div>
          <div className="h-56">
            {revenueByRoomType.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#5A6577]">
                No revenue recorded for this month yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByRoomType} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" vertical={false} />
                  <XAxis dataKey="roomType" tick={{ fontSize: 11, fill: '#5A6577' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#5A6577' }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip formatter={(val) => [formatCurrency(val, currency), 'Revenue']} />
                  <Bar dataKey="revenue" fill="#B5844A" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E0D8] dark:border-[#253447] flex items-center justify-between">
            <h3 className="font-serif text-sm font-bold text-[#1A2230] dark:text-[#EFECE6]">
              Today&apos;s Arrivals
            </h3>
            <span className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              {todayCheckIns.length} scheduled
            </span>
          </div>
          {todayCheckIns.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5A6577]">
              No arrivals scheduled for today.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF9F6] dark:bg-[#121C29] text-[11px] uppercase tracking-wider text-[#5A6577] border-b border-[#E5E0D8] dark:border-[#253447]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Guest</th>
                  <th className="px-4 py-2.5 font-semibold">Room</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#253447]">
                {todayCheckIns.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 font-medium text-[#1A2230] dark:text-white">
                        <span>{b.guest_name}</span>
                        {b.is_vip === 1 && <StatusBadge value="vip" />}
                      </div>
                      <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">{b.guest_phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-[#1A2230] dark:text-white">
                        #{b.room_number}
                      </span>{' '}
                      <span className="text-xs text-[#5A6577]">{b.room_type}</span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={b.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {b.status === 'confirmed' ? (
                        <button
                          type="button"
                          disabled={busyBookingId === b.id}
                          onClick={() => handleQuickAction(b.id, 'check-in')}
                          className="px-3 py-1.5 rounded-md text-xs font-medium bg-[#162436] hover:bg-[#1E3148] text-white disabled:opacity-50"
                        >
                          Check In
                        </button>
                      ) : (
                        <span className="text-xs text-[#5A6577]">In House</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E0D8] dark:border-[#253447] flex items-center justify-between">
            <h3 className="font-serif text-sm font-bold text-[#1A2230] dark:text-[#EFECE6]">
              Today&apos;s Departures
            </h3>
            <span className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              {todayCheckOuts.length} scheduled
            </span>
          </div>
          {todayCheckOuts.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5A6577]">
              No departures scheduled for today.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF9F6] dark:bg-[#121C29] text-[11px] uppercase tracking-wider text-[#5A6577] border-b border-[#E5E0D8] dark:border-[#253447]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Guest</th>
                  <th className="px-4 py-2.5 font-semibold">Room</th>
                  <th className="px-4 py-2.5 font-semibold">Payment</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#253447]">
                {todayCheckOuts.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#1A2230] dark:text-white">{b.guest_name}</div>
                      <div className="text-xs text-[#5A6577] tabular-nums">
                        {formatCurrency(b.total_price, currency)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-[#1A2230] dark:text-white">
                        #{b.room_number}
                      </span>{' '}
                      <span className="text-xs text-[#5A6577]">{b.room_type}</span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={b.payment_status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {b.status === 'checked_in' ? (
                        <button
                          type="button"
                          disabled={busyBookingId === b.id}
                          onClick={() => handleQuickAction(b.id, 'check-out')}
                          className="px-3 py-1.5 rounded-md text-xs font-medium bg-[#B5844A] hover:bg-[#9E6F36] text-white disabled:opacity-50"
                        >
                          Check Out
                        </button>
                      ) : (
                        <span className="text-xs text-[#5A6577]">Checked Out</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E0D8] dark:border-[#253447] flex items-center justify-between">
          <h3 className="font-serif text-sm font-bold text-[#1A2230] dark:text-[#EFECE6] flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#B5844A]" />
            Upcoming Arrivals (Next 7 Days)
          </h3>
          <Link to="/bookings" className="text-xs font-medium text-[#1E3A5F] dark:text-[#C89B62] hover:underline">
            View all bookings
          </Link>
        </div>
        {upcomingArrivals.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5A6577]">
            No upcoming arrivals in the next 7 days.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF9F6] dark:bg-[#121C29] text-[11px] uppercase tracking-wider text-[#5A6577] border-b border-[#E5E0D8] dark:border-[#253447]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Arrival Date</th>
                <th className="px-4 py-2.5 font-semibold">Guest</th>
                <th className="px-4 py-2.5 font-semibold">Room</th>
                <th className="px-4 py-2.5 font-semibold">Duration</th>
                <th className="px-4 py-2.5 font-semibold">Payment</th>
                <th className="px-4 py-2.5 font-semibold text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#253447]">
              {upcomingArrivals.map((b) => (
                <tr key={b.id} className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2B3D]">
                  <td className="px-4 py-3 font-medium text-[#1A2230] dark:text-white">
                    {formatDate(b.check_in_date)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-[#1A2230] dark:text-white">
                        {b.guest_name}
                      </span>
                      {b.is_vip === 1 && <StatusBadge value="vip" />}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold">#{b.room_number}</span>{' '}
                    <span className="text-xs text-[#5A6577]">{b.room_type}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5A6577]">{b.nights} nights</td>
                  <td className="px-4 py-3">
                    <StatusBadge value={b.payment_status} />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatCurrency(b.total_price, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
