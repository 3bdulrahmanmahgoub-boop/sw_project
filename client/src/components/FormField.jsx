export default function FormField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  options = [],
  placeholder,
  required = false,
  error,
  disabled = false,
  min,
  max,
  step,
  rows = 3,
  hint,
}) {
  const baseClass = `w-full rounded-md border bg-white dark:bg-[#121C29] px-3 py-2 text-sm text-[#1A2230] dark:text-[#EFECE6] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#B5844A]/60 focus:border-[#B5844A] disabled:bg-[#F7F5F0] dark:disabled:bg-slate-800/60 disabled:text-slate-500 transition-colors ${
    error ? 'border-rose-500 focus:ring-rose-500/40' : 'border-[#D4CDC1] dark:border-[#253447]'
  }`;

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={name} className="block text-xs font-semibold uppercase tracking-wider text-[#5A6577] dark:text-[#9BA6B5]">
          {label}
          {required && <span className="text-[#9B2C2C] dark:text-rose-400 ml-0.5">*</span>}
        </label>
      )}

      {type === 'select' ? (
        <select
          id={name}
          name={name}
          value={value ?? ''}
          onChange={onChange}
          required={required}
          disabled={disabled}
          className={baseClass}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : type === 'textarea' ? (
        <textarea
          id={name}
          name={name}
          value={value ?? ''}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          rows={rows}
          className={baseClass}
        />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          value={value ?? ''}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          className={baseClass}
        />
      )}

      {hint && !error && <p className="text-xs text-[#5A6577] dark:text-[#9BA6B5]">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#9B2C2C] dark:text-rose-400">{error}</p>}
    </div>
  );
}
