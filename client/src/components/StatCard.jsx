export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'navy' }) {
  const accentMap = {
    navy: 'bg-[#EEF2F6] text-[#1E3A5F] dark:bg-slate-800 dark:text-sky-300',
    brass: 'bg-[#FBF6EE] text-[#9E6F36] dark:bg-[#2B2216] dark:text-[#C89B62]',
    sage: 'bg-emerald-50 text-[#2D6A4F] dark:bg-emerald-950/60 dark:text-emerald-300',
    sky: 'bg-sky-50 text-[#1E4E68] dark:bg-sky-950/60 dark:text-sky-300',
    amber: 'bg-amber-50 text-[#92600E] dark:bg-amber-950/60 dark:text-amber-300',
    rose: 'bg-rose-50 text-[#9B2C2C] dark:bg-rose-950/60 dark:text-rose-300',
  };

  return (
    <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-5 shadow-sm flex items-start justify-between gap-4 transition-colors">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6577] dark:text-[#9BA6B5]">
          {title}
        </p>
        <p className="mt-2 font-serif text-2xl font-bold text-[#1A2230] dark:text-[#EFECE6] tracking-tight tabular-nums">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1 text-xs text-[#5A6577] dark:text-[#9BA6B5] truncate">{subtitle}</p>
        )}
      </div>
      {Icon && (
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
            accentMap[accent] || accentMap.navy
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
