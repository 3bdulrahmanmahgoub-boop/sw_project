import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BedDouble, ClipboardList, Search, Users, X } from 'lucide-react';
import { api } from '../api/client';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency } from '../utils/format';
import StatusBadge from './StatusBadge';

export default function TopBarSearch() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const containerRef = useRef(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.system.search(trimmed);
        setResults(res);
        setOpen(true);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  const goTo = (path) => {
    setOpen(false);
    setQuery('');
    navigate(path);
  };

  const hasResults =
    results &&
    (results.rooms.length > 0 || results.guests.length > 0 || results.bookings.length > 0);

  return (
    <div ref={containerRef} className="relative w-72">
      <Search className="w-4 h-4 text-[#5A6577] dark:text-[#9BA6B5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        value={query}
        onFocus={() => {
          if (results) setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search rooms, guests, booking #..."
        className="w-full pl-9 pr-8 py-1.5 rounded-md border border-[#E5E0D8] dark:border-[#253447] bg-[#FAF9F6] dark:bg-[#121C29] text-sm text-[#1A2230] dark:text-[#EFECE6] placeholder:text-[#5A6577]/70 focus:outline-none focus:ring-2 focus:ring-[#B5844A]/50 focus:border-[#B5844A]"
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery('');
            setResults(null);
            setOpen(false);
          }}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5A6577] hover:text-[#1A2230] dark:hover:text-white"
          aria-label="Clear search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 mt-1.5 w-96 bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] shadow-xl z-50 overflow-hidden">
          {loading ? (
            <div className="p-4 text-xs text-[#5A6577] dark:text-[#9BA6B5]">Searching records...</div>
          ) : !hasResults ? (
            <div className="p-4 text-xs text-[#5A6577] dark:text-[#9BA6B5]">
              No rooms, guests, or bookings match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y divide-[#E5E0D8] dark:divide-[#253447]">
              {results.rooms.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#5A6577] dark:text-[#9BA6B5] flex items-center gap-1.5">
                    <BedDouble className="w-3 h-3" /> Rooms
                  </div>
                  {results.rooms.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => goTo(`/rooms?search=${encodeURIComponent(r.room_number)}`)}
                      className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[#F7F5F0] dark:hover:bg-[#1D2B3D] flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#1A2230] dark:text-white">
                          Room #{r.room_number}
                        </span>{' '}
                        <span className="text-[#5A6577] dark:text-[#9BA6B5]">
                          {r.room_type} • {r.view_type}
                        </span>
                      </div>
                      <StatusBadge value={r.status} />
                    </button>
                  ))}
                </div>
              )}

              {results.guests.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#5A6577] dark:text-[#9BA6B5] flex items-center gap-1.5">
                    <Users className="w-3 h-3" /> Guests
                  </div>
                  {results.guests.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => goTo(`/guests?search=${encodeURIComponent(g.full_name)}`)}
                      className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[#F7F5F0] dark:hover:bg-[#1D2B3D] flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#1A2230] dark:text-white">{g.full_name}</div>
                        <div className="text-[#5A6577] dark:text-[#9BA6B5]">{g.phone}</div>
                      </div>
                      {g.is_vip === 1 && <StatusBadge value="vip" />}
                    </button>
                  ))}
                </div>
              )}

              {results.bookings.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#5A6577] dark:text-[#9BA6B5] flex items-center gap-1.5">
                    <ClipboardList className="w-3 h-3" /> Bookings
                  </div>
                  {results.bookings.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => goTo(`/bookings/${b.id}/invoice`)}
                      className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[#F7F5F0] dark:hover:bg-[#1D2B3D] flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#1A2230] dark:text-white">
                          #{b.id} — {b.guest_name}
                        </div>
                        <div className="text-[#5A6577] dark:text-[#9BA6B5]">
                          Room #{b.room_number} • {formatCurrency(b.total_price, settings.currency)}
                        </div>
                      </div>
                      <StatusBadge value={b.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
