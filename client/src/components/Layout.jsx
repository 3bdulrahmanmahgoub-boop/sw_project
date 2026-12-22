import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BedDouble,
  Building2,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSettings } from '../context/SettingsContext';
import TopBarSearch from './TopBarSearch';
import NotificationsPopover from './NotificationsPopover';

const SIDEBAR_STORAGE_KEY = 'grandstay_sidebar_collapsed';

const BASE_NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/rooms', label: 'Rooms', icon: BedDouble },
  { to: '/bookings', label: 'Bookings', icon: ClipboardList },
  { to: '/schedule', label: 'Calendar & Tasks', icon: CalendarDays },
  { to: '/reports', label: 'Sales & Reports', icon: BarChart3 },
  { to: '/guests', label: 'Guests', icon: Users },
  { to: '/activity', label: 'Activity Log', icon: Activity, adminOnly: true },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES = {
  '/': 'Front Desk Dashboard',
  '/rooms': 'Room Inventory',
  '/bookings': 'Reservations & Check-In',
  '/schedule': 'Calendar & Housekeeping',
  '/reports': 'Sales & Revenue Reports',
  '/guests': 'Guest Directory',
  '/activity': 'Staff Activity Audit Log',
  '/settings': 'Property Settings & Staff',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const { settings } = useSettings();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  });

  useEffect(() => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isInvoiceRoute = location.pathname.includes('/invoice');
  const pageTitle = isInvoiceRoute
    ? 'Guest Folio & Invoice'
    : PAGE_TITLES[location.pathname] || 'Hotel Operations';

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const navItems = BASE_NAV_ITEMS.filter(
    (item) => !item.adminOnly || user?.role === 'admin'
  );

  return (
    <div className="min-h-screen min-w-[1280px] flex bg-[#F7F5F0] dark:bg-[#0F1722] transition-colors duration-200">
      <aside
        className={`no-print shrink-0 bg-[#162436] dark:bg-[#0B121B] text-[#EFECE6] flex flex-col border-r border-[#22354D] dark:border-[#1B2838] transition-all duration-300 ease-in-out ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div
          className={`h-16 flex items-center border-b border-[#22354D] dark:border-[#1B2838] transition-all duration-300 ${
            collapsed ? 'justify-center px-2' : 'px-5 gap-3'
          }`}
        >
          <div className="w-9 h-9 rounded-md bg-[#B5844A] flex items-center justify-center text-white shrink-0 shadow-sm">
            <Building2 className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0 overflow-hidden">
              <div className="font-serif font-bold text-sm tracking-wide text-white truncate">
                {settings.hotel_name || 'GrandStay PMS'}
              </div>
              <div className="text-[11px] text-[#9BA6B5] truncate">Property Operations</div>
            </div>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group relative flex items-center rounded-md text-sm font-medium transition-all duration-200 ${
                    collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3.5 py-2.5'
                  } ${
                    isActive
                      ? 'bg-[#B5844A] text-white shadow-sm'
                      : 'text-slate-300 hover:bg-[#1E3148] hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}

                {collapsed && (
                  <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-full ml-3 px-2.5 py-1.5 rounded bg-[#0B121B] text-white text-xs font-medium whitespace-nowrap shadow-lg border border-[#253447] z-50">
                    {item.label}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div
          className={`p-4 border-t border-[#22354D] dark:border-[#1B2838] text-xs text-[#9BA6B5] ${
            collapsed ? 'flex justify-center' : ''
          }`}
        >
          {collapsed ? (
            <div
              title={`${user?.name} (${user?.role})`}
              className="w-8 h-8 rounded-full bg-[#1E3148] border border-[#324B6B] flex items-center justify-center text-white font-semibold uppercase"
            >
              {user?.name?.charAt(0) || 'U'}
            </div>
          ) : (
            <div>
              <div className="font-medium text-white truncate">{user?.name}</div>
              <div className="capitalize mt-0.5 text-[#C89B62]">{user?.role} Access</div>
            </div>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out">
        <header className="no-print h-16 bg-white dark:bg-[#172231] border-b border-[#E5E0D8] dark:border-[#253447] px-6 flex items-center justify-between gap-4 shrink-0 transition-colors">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              title={collapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
              aria-label="Toggle sidebar"
              className="p-2 rounded-md border border-[#E5E0D8] dark:border-[#253447] bg-[#FAF9F6] dark:bg-[#121C29] text-[#5A6577] dark:text-[#9BA6B5] hover:text-[#1A2230] dark:hover:text-white transition-colors"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <div className="min-w-0">
              <h1 className="font-serif text-lg font-bold text-[#1A2230] dark:text-[#EFECE6] truncate">
                {pageTitle}
              </h1>
              <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5] truncate">{todayFormatted}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <TopBarSearch />
            <NotificationsPopover />

            <button
              type="button"
              onClick={toggleDarkMode}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle dark mode"
              className="p-2 rounded-md border border-[#E5E0D8] dark:border-[#253447] bg-[#FAF9F6] dark:bg-[#121C29] text-[#5A6577] dark:text-[#9BA6B5] hover:text-[#1A2230] dark:hover:text-white transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4 text-[#C89B62]" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="h-6 w-px bg-[#E5E0D8] dark:bg-[#253447] mx-1" />

            <div className="text-right">
              <div className="text-sm font-semibold text-[#1A2230] dark:text-[#EFECE6]">
                {user?.name}
              </div>
              <div className="text-[11px] text-[#5A6577] dark:text-[#9BA6B5] capitalize">
                {user?.role}
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-[#1A2230] dark:text-slate-200 bg-[#F7F5F0] dark:bg-[#121C29] border border-[#E5E0D8] dark:border-[#253447] hover:bg-[#EAE5DC] dark:hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-7 overflow-y-auto print-only-full">
          <div key={location.pathname} className="max-w-[1440px] mx-auto page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
