import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, subtitle, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClass =
    size === 'lg' ? 'max-w-2xl' : size === 'xl' ? 'max-w-4xl' : 'max-w-lg';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B121B]/60 p-4">
      <div
        className={`w-full ${sizeClass} bg-white dark:bg-[#172231] rounded-lg shadow-xl border border-[#E5E0D8] dark:border-[#253447] flex flex-col max-h-[90vh]`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E5E0D8] dark:border-[#253447]">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#1A2230] dark:text-[#EFECE6]">{title}</h2>
            {subtitle && (
              <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#5A6577] hover:text-[#1A2230] dark:hover:text-white hover:bg-[#F7F5F0] dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 overflow-y-auto">{children}</div>

        {footer && (
          <div className="px-6 py-3.5 bg-[#FAF9F6] dark:bg-[#121C29] border-t border-[#E5E0D8] dark:border-[#253447] rounded-b-lg flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = true,
  loading = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 rounded-md text-sm font-medium text-[#1A2230] dark:text-slate-200 bg-white dark:bg-[#172231] border border-[#D4CDC1] dark:border-[#253447] hover:bg-[#F7F5F0] dark:hover:bg-slate-800 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 rounded-md text-sm font-medium text-white disabled:opacity-50 ${
              danger
                ? 'bg-[#9B2C2C] hover:bg-[#7F1D1D]'
                : 'bg-[#162436] hover:bg-[#1E3148]'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-[#5A6577] dark:text-[#9BA6B5] leading-relaxed">{message}</p>
    </Modal>
  );
}
