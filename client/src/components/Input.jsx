import React, { forwardRef } from 'react';

const SIZE_CLASSES = {
  md: 'h-10 px-3.5 text-sm',
  lg: 'h-11 px-4 text-[15px]',
};

const Input = forwardRef(
  ({ label, hint, error, required, type = 'text', size = 'md', className = '', id, ...props }, ref) => {
    const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    const baseClasses = [
      'cb-input',
      type === 'textarea' ? 'px-3.5 py-2.5 text-sm min-h-[88px] resize-y' : (SIZE_CLASSES[size] || SIZE_CLASSES.md),
      error && '!shadow-[inset_0_0_0_1.5px_var(--cb-down)]',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div className="flex flex-col gap-1.5 min-w-0">
        {label && (
          <label htmlFor={inputId} className="text-[12.5px] font-semibold text-muted">
            {label}
            {required && <span className="text-red ml-0.5">*</span>}
          </label>
        )}

        {type === 'textarea' ? (
          <textarea
            ref={ref}
            id={inputId}
            required={required}
            className={baseClasses}
            {...props}
          />
        ) : (
          <input
            ref={ref}
            id={inputId}
            type={type}
            required={required}
            className={baseClasses}
            {...props}
          />
        )}

        {hint && !error && <p className="text-xs text-[var(--cb-faint)]">{hint}</p>}
        {error && <p className="text-xs font-semibold text-red">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
