import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Loading records...' }) {
  return (
    <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-12 flex flex-col items-center justify-center text-[#5A6577] dark:text-[#9BA6B5]">
      <Loader2 className="w-6 h-6 animate-spin text-[#B5844A] mb-3" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({
  title = 'No matching records',
  description = 'Adjust your search criteria or clear active filters to view all entries.',
  action,
  icon: Icon = Inbox,
}) {
  return (
    <div className="bg-white dark:bg-[#172231] rounded-lg border border-[#E5E0D8] dark:border-[#253447] p-12 flex flex-col items-center justify-center text-center">
      <div className="w-11 h-11 rounded-lg bg-[#F7F5F0] dark:bg-slate-800 border border-[#E5E0D8] dark:border-[#253447] text-[#B5844A] flex items-center justify-center mb-3.5">
        <Icon className="w-5 h-5" />
      </div>
      <p className="font-serif text-base font-semibold text-[#1A2230] dark:text-[#EFECE6]">{title}</p>
      <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5] mt-1 max-w-sm leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Unable to retrieve data from the server.', onRetry }) {
  return (
    <div className="bg-rose-50 dark:bg-rose-950/30 rounded-lg border border-rose-200 dark:border-rose-800 p-8 flex flex-col items-center justify-center text-center">
      <AlertTriangle className="w-7 h-7 text-[#9B2C2C] dark:text-rose-400 mb-2.5" />
      <p className="text-sm font-semibold text-[#9B2C2C] dark:text-rose-200">Unable to load data</p>
      <p className="text-xs text-rose-700 dark:text-rose-300 mt-1 max-w-md">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-white dark:bg-[#172231] text-[#9B2C2C] dark:text-rose-300 border border-rose-300 dark:border-rose-700 hover:bg-rose-100 dark:hover:bg-rose-900/40"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Try Again
        </button>
      )}
    </div>
  );
}
