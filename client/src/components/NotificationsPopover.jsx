import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Bell, CalendarCheck, CreditCard, RefreshCw } from 'lucide-react';
import { api } from '../api/client';

export default function NotificationsPopover() {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ count: 0, summary: {}, items: [] });
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.system.notifications();
      setData(res);
    } catch {
      // Ignore silent polling errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (link) => {
    setOpen(false);
    navigate(link);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) loadNotifications();
        }}
        className="relative p-2 rounded-md border border-[#E5E0D8] dark:border-[#253447] bg-[#FAF9F6] dark:bg-[#121C29] text-[#5A6577] dark:text-[#9BA6B5] hover:text-[#1A2230] dark:hover:text-white transition-colors"
        title="Front desk alerts"
        aria-label="Front desk notifications"
      >
        <Bell className="w-4 h-4" />
        {data.count > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B5844A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            {data.count > 99 ? '99+' : data.count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-96 bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5E0D8] dark:border-[#253447] flex items-center justify-between bg-[#FAF9F6] dark:bg-[#121C29]">
            <div>
              <h3 className="text-sm font-semibold text-[#1A2230] dark:text-white">
                Front Desk Alerts
              </h3>
              <p className="text-[11px] text-[#5A6577] dark:text-[#9BA6B5]">
                {data.summary.arrivalsToday || 0} arrivals • {data.summary.lateCheckOuts || 0} due/late out • {data.summary.unpaidBookings || 0} unpaid
              </p>
            </div>
            <button
              type="button"
              onClick={loadNotifications}
              className="p-1 rounded text-[#5A6577] hover:text-[#1A2230] dark:hover:text-white"
              title="Refresh alerts"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#E5E0D8]/70 dark:divide-[#253447]">
            {data.items.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#5A6577] dark:text-[#9BA6B5]">
                All arrivals, departures, and balances are up to date.
              </div>
            ) : (
              data.items.map((item) => {
                const Icon =
                  item.type === 'danger'
                    ? AlertCircle
                    : item.category.includes('Arrival')
                      ? CalendarCheck
                      : CreditCard;
                const iconColor =
                  item.type === 'danger'
                    ? 'text-[#9B2C2C] dark:text-rose-400'
                    : item.type === 'info'
                      ? 'text-[#1E3A5F] dark:text-sky-400'
                      : 'text-[#B5844A]';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.link)}
                    className="w-full text-left px-4 py-3 hover:bg-[#FAF9F6] dark:hover:bg-[#1D2B3D] flex items-start gap-3 transition-colors"
                  >
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6577] dark:text-[#9BA6B5]">
                        {item.category}
                      </div>
                      <div className="text-xs font-semibold text-[#1A2230] dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[#5A6577] dark:text-[#9BA6B5] truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
