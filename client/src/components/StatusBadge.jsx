const BADGE_STYLES = {
  available: 'bg-emerald-50 text-[#2D6A4F] border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  occupied: 'bg-[#EEF2F6] text-[#1E3A5F] border-[#CBD5E1] dark:bg-slate-800 dark:text-sky-300 dark:border-slate-700',
  cleaning: 'bg-amber-50 text-[#92600E] border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  maintenance: 'bg-rose-50 text-[#9B2C2C] border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',

  confirmed: 'bg-sky-50 text-[#1E4E68] border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  checked_in: 'bg-[#EEF2F6] text-[#1E3A5F] border-[#CBD5E1] dark:bg-slate-800 dark:text-sky-300 dark:border-slate-700',
  checked_out: 'bg-[#F3F1EC] text-[#4B5563] border-[#E5E0D8] dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700',
  cancelled: 'bg-rose-50 text-[#9B2C2C] border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',

  paid: 'bg-emerald-50 text-[#2D6A4F] border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  partial: 'bg-amber-50 text-[#92600E] border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  unpaid: 'bg-rose-50 text-[#9B2C2C] border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',

  housekeeping: 'bg-teal-50 text-[#1F5E5B] border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800',
  pending: 'bg-amber-50 text-[#92600E] border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  in_progress: 'bg-sky-50 text-[#1E4E68] border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  completed: 'bg-emerald-50 text-[#2D6A4F] border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',

  vip: 'bg-[#FBF6EE] text-[#9E6F36] border-[#E6D3B3] dark:bg-[#2B2216] dark:text-[#D4A76A] dark:border-[#5C4426]',
  admin: 'bg-[#EEF2F6] text-[#162436] border-[#CBD5E1] dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
  receptionist: 'bg-[#F7F5F0] text-[#5A6577] border-[#E5E0D8] dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700',
};

const LABELS = {
  checked_in: 'Checked In',
  checked_out: 'Checked Out',
  in_progress: 'In Progress',
  vip: 'VIP',
  bank_transfer: 'Bank Transfer',
};

export default function StatusBadge({ value }) {
  const key = String(value || '').toLowerCase();
  const style =
    BADGE_STYLES[key] ||
    'bg-[#F7F5F0] text-[#4B5563] border-[#E5E0D8] dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  const label = LABELS[key] || (key ? key.charAt(0).toUpperCase() + key.slice(1) : '—');

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${style}`}
    >
      {label}
    </span>
  );
}
