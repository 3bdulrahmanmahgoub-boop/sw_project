import { useCallback, useEffect, useState } from 'react';
import {
  BedDouble,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  TrendingUp,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import { addDaysToDateString, formatCurrency, getTodayString } from '../utils/format';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorState } from '../components/StateView';
import { SkeletonDashboard } from '../components/Skeleton';

export default function ReportsPage() {
  const toast = useToast();
  const { settings } = useSettings();
  const currency = settings.currency || 'USD';
  const today = getTodayString();

  const [groupBy, setGroupBy] = useState('month');
  const [startDate, setStartDate] = useState(addDaysToDateString(today, -120));
  const [endDate, setEndDate] = useState(addDaysToDateString(today, 30));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.reports.getSales({ groupBy, startDate, endDate });
      setReport(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [groupBy, startDate, endDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await api.reports.downloadCsv({ groupBy, startDate, endDate });
      toast.success('Sales report exported to CSV.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-4 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="startDate" className="text-[#5A6577] font-medium">
              From
            </label>
            <input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-1.5 text-sm"
            />
          </div>

          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="endDate" className="text-[#5A6577] font-medium">
              To
            </label>
            <input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-md border border-[#D4CDC1] dark:border-[#253447] bg-white dark:bg-[#121C29] px-3 py-1.5 text-sm"
            />
          </div>

          <div className="inline-flex rounded-md border border-[#E5E0D8] dark:border-[#253447] bg-[#F7F5F0] dark:bg-[#121C29] p-0.5 text-xs ml-2">
            <button
              type="button"
              onClick={() => setGroupBy('day')}
              className={`px-3 py-1.5 rounded font-medium ${
                groupBy === 'day'
                  ? 'bg-white dark:bg-[#172231] text-[#1A2230] dark:text-white shadow-sm'
                  : 'text-[#5A6577]'
              }`}
            >
              By Day
            </button>
            <button
              type="button"
              onClick={() => setGroupBy('month')}
              className={`px-3 py-1.5 rounded font-medium ${
                groupBy === 'month'
                  ? 'bg-white dark:bg-[#172231] text-[#1A2230] dark:text-white shadow-sm'
                  : 'text-[#5A6577]'
              }`}
            >
              By Month
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={exporting || loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2D6A4F] hover:bg-[#22523C] text-white text-sm font-medium shadow-sm disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {loading ? (
        <SkeletonDashboard />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchReport} />
      ) : !report || report.totals.totalBookings === 0 ? (
        <EmptyState
          title="No revenue records in this date range"
          description="Expand the date range above to inspect bookings and revenue."
        />
      ) : (
        <>
          <div className="grid grid-cols-4 gap-5">
            <StatCard
              title="Total Revenue"
              value={formatCurrency(report.totals.totalRevenue, currency)}
              subtitle={`${report.totals.totalBookings} non-cancelled bookings`}
              icon={DollarSign}
              accent="navy"
            />
            <StatCard
              title="Collected (Paid)"
              value={formatCurrency(report.totals.paidRevenue, currency)}
              subtitle="Fully settled folios"
              icon={CheckCircle2}
              accent="sage"
            />
            <StatCard
              title="Outstanding Balance"
              value={formatCurrency(report.totals.outstandingRevenue, currency)}
              subtitle="Partial & unpaid bookings"
              icon={Clock}
              accent="amber"
            />
            <StatCard
              title="Nights Sold"
              value={report.totals.totalNights}
              subtitle={`Avg ${formatCurrency(report.totals.averageBookingValue, currency)} / booking`}
              icon={TrendingUp}
              accent="brass"
            />
          </div>

          <div className="grid grid-cols-3 gap-6">
            <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E0D8] dark:border-[#253447]">
                <h2 className="font-serif text-sm font-bold text-[#1A2230] dark:text-white">
                  Payment Status Summary
                </h2>
              </div>
              <div className="p-5 space-y-3">
                {report.paymentSummary.map((p) => (
                  <div
                    key={p.paymentStatus}
                    className="flex items-center justify-between p-3 rounded-md bg-[#FAF9F6] dark:bg-[#121C29] border border-[#E5E0D8] dark:border-[#253447]"
                  >
                    <div className="flex items-center gap-3">
                      <StatusBadge value={p.paymentStatus} />
                      <span className="text-xs text-[#5A6577]">{p.bookingsCount} bookings</span>
                    </div>
                    <span className="text-sm font-bold tabular-nums">
                      {formatCurrency(p.amount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-2 bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E0D8] dark:border-[#253447]">
                <h2 className="font-serif text-sm font-bold text-[#1A2230] dark:text-white flex items-center gap-2">
                  <BedDouble className="w-4 h-4 text-[#B5844A]" />
                  Revenue by Room Type
                </h2>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAF9F6] dark:bg-[#121C29] border-b border-[#E5E0D8] dark:border-[#253447] text-[11px] uppercase tracking-wider text-[#5A6577]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Room Type</th>
                    <th className="px-5 py-3 font-semibold">Bookings</th>
                    <th className="px-5 py-3 font-semibold">Nights Sold</th>
                    <th className="px-5 py-3 font-semibold text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#253447]">
                  {report.byRoomType.map((row) => (
                    <tr key={row.roomType}>
                      <td className="px-5 py-3 font-semibold">{row.roomType}</td>
                      <td className="px-5 py-3 tabular-nums">{row.bookingsCount}</td>
                      <td className="px-5 py-3 tabular-nums">{row.nights}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums">
                        {formatCurrency(row.revenue, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E0D8] dark:border-[#253447] flex items-center justify-between">
              <h2 className="font-serif text-sm font-bold text-[#1A2230] dark:text-white">
                Revenue Breakdown by {groupBy === 'month' ? 'Month' : 'Check-In Date'}
              </h2>
              <span className="text-xs text-[#5A6577]">{report.timeline.length} periods</span>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF9F6] dark:bg-[#121C29] border-b border-[#E5E0D8] dark:border-[#253447] text-[11px] uppercase tracking-wider text-[#5A6577]">
                <tr>
                  <th className="px-5 py-3 font-semibold">
                    {groupBy === 'month' ? 'Month' : 'Date'}
                  </th>
                  <th className="px-5 py-3 font-semibold">Bookings</th>
                  <th className="px-5 py-3 font-semibold">Nights Sold</th>
                  <th className="px-5 py-3 font-semibold text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D8]/60 dark:divide-[#253447]">
                {report.timeline.map((row) => (
                  <tr key={row.period} className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2B3D]">
                    <td className="px-5 py-3 font-medium">{row.period}</td>
                    <td className="px-5 py-3 tabular-nums">{row.bookingsCount}</td>
                    <td className="px-5 py-3 tabular-nums">{row.nights}</td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">
                      {formatCurrency(row.revenue, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
