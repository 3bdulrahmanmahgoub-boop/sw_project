import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { api } from '../api/client';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency, formatDate } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import { ErrorState } from '../components/StateView';
import { SkeletonTable } from '../components/Skeleton';

export default function InvoicePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { settings } = useSettings();

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInvoice = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.bookings.invoice(id);
      setPayload(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  if (loading) return <SkeletonTable rows={6} cols={4} />;
  if (error) return <ErrorState message={error} onRetry={loadInvoice} />;
  if (!payload) return null;

  const { booking, hotel } = payload;
  const currency = hotel?.currency || settings.currency || 'USD';
  const roomSubtotal = Number((booking.nights * booking.nightly_price).toFixed(2));
  const extras = Array.isArray(booking.extra_services) ? booking.extra_services : [];

  return (
    <div className="space-y-5">
      <div className="no-print flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/bookings')}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium bg-white dark:bg-[#172231] border border-[#D4CDC1] dark:border-[#253447] text-[#1A2230] dark:text-slate-200 hover:bg-[#FAF9F6]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Bookings
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-[#162436] hover:bg-[#1E3148] dark:bg-[#B5844A] text-white shadow-sm"
        >
          <Printer className="w-4 h-4" />
          Print Folio / Invoice
        </button>
      </div>

      <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-sm p-10 max-w-4xl mx-auto space-y-8">
        <div className="flex items-start justify-between border-b border-[#E5E0D8] dark:border-[#253447] pb-6">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#1A2230] dark:text-white">
              {hotel?.hotel_name || 'GrandStay Hotel & Suites'}
            </h2>
            <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5] mt-1">
              {hotel?.hotel_address}
            </p>
            <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              {hotel?.hotel_phone} • {hotel?.hotel_email}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#B5844A]">
              Guest Folio &amp; Tax Invoice
            </div>
            <div className="font-serif text-xl font-bold text-[#1A2230] dark:text-white mt-1">
              INV-{String(booking.id).padStart(5, '0')}
            </div>
            <div className="mt-2 flex items-center justify-end gap-2">
              <StatusBadge value={booking.status} />
              <StatusBadge value={booking.payment_status} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 text-sm">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6577]">
              Billed To
            </div>
            <div className="font-semibold text-base text-[#1A2230] dark:text-white">
              {booking.guest_name}
            </div>
            <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">{booking.guest_email}</div>
            <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">{booking.guest_phone}</div>
            <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              {booking.guest_id_type || 'ID'}: {booking.guest_id_number}
              {booking.guest_nationality ? ` (${booking.guest_nationality})` : ''}
            </div>
          </div>

          <div className="space-y-1 text-right">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6577]">
              Stay Details
            </div>
            <div className="font-semibold text-[#1A2230] dark:text-white">
              Room #{booking.room_number} — {booking.room_type} ({booking.room_view_type} View)
            </div>
            <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              Check-In: {formatDate(booking.check_in_date)} ({hotel?.check_in_time || '15:00'})
            </div>
            <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              Check-Out: {formatDate(booking.check_out_date)} ({hotel?.check_out_time || '12:00'})
            </div>
            <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              Occupancy: {booking.guests_count || 1} guest(s) • {booking.nights} night(s)
            </div>
          </div>
        </div>

        <table className="w-full text-left text-sm border border-[#E5E0D8] dark:border-[#253447] rounded-md overflow-hidden">
          <thead className="bg-[#FAF9F6] dark:bg-[#121C29] border-b border-[#E5E0D8] dark:border-[#253447] text-[11px] uppercase tracking-wider text-[#5A6577]">
            <tr>
              <th className="px-4 py-3 font-semibold">Description</th>
              <th className="px-4 py-3 font-semibold text-right">Qty / Nights</th>
              <th className="px-4 py-3 font-semibold text-right">Unit Rate</th>
              <th className="px-4 py-3 font-semibold text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0D8]/70 dark:divide-[#253447]">
            <tr>
              <td className="px-4 py-3.5">
                <div className="font-medium text-[#1A2230] dark:text-white">
                  Accommodation — Room #{booking.room_number} ({booking.room_type})
                </div>
                <div className="text-xs text-[#5A6577]">
                  {formatDate(booking.check_in_date)} to {formatDate(booking.check_out_date)}
                </div>
              </td>
              <td className="px-4 py-3.5 text-right tabular-nums">{booking.nights}</td>
              <td className="px-4 py-3.5 text-right tabular-nums">
                {formatCurrency(booking.nightly_price, currency)}
              </td>
              <td className="px-4 py-3.5 text-right font-medium tabular-nums">
                {formatCurrency(roomSubtotal, currency)}
              </td>
            </tr>

            {extras.map((svc) => (
              <tr key={svc.key || svc.label}>
                <td className="px-4 py-3 text-[#1A2230] dark:text-slate-200">{svc.label}</td>
                <td className="px-4 py-3 text-right tabular-nums">1</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatCurrency(svc.price, currency)}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums">
                  {formatCurrency(svc.price, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex items-start justify-between gap-8 pt-2">
          <div className="text-xs text-[#5A6577] dark:text-[#9BA6B5] space-y-1 max-w-sm">
            <div>
              <strong>Payment Method:</strong>{' '}
              <span className="capitalize">
                {(booking.payment_method || 'card').replace('_', ' ')}
              </span>
            </div>
            <div>
              <strong>Payment Status:</strong>{' '}
              <span className="capitalize">{booking.payment_status}</span>
            </div>
            {booking.notes && (
              <div className="pt-1">
                <strong>Folio Notes:</strong> {booking.notes}
              </div>
            )}
          </div>

          <div className="w-72 space-y-2 text-sm">
            <div className="flex justify-between text-[#5A6577] dark:text-[#9BA6B5]">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {formatCurrency(roomSubtotal + Number(booking.extras_total || 0), currency)}
              </span>
            </div>
            {Number(booking.discount_amount || 0) > 0 && (
              <div className="flex justify-between text-[#2D6A4F] dark:text-emerald-400">
                <span>Discount</span>
                <span className="tabular-nums">
                  -{formatCurrency(booking.discount_amount, currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#5A6577] dark:text-[#9BA6B5]">
              <span>Tax ({booking.tax_rate || 0}%)</span>
              <span className="tabular-nums">
                +{formatCurrency(booking.tax_amount || 0, currency)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-[#E5E0D8] dark:border-[#253447] flex justify-between text-base font-bold text-[#1A2230] dark:text-white">
              <span>Total Folio</span>
              <span className="font-serif text-lg text-[#B5844A] tabular-nums">
                {formatCurrency(booking.total_price, currency)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
