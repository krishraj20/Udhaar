import React, { forwardRef } from 'react';

const SIZE_CLASSES = {
  md: 'px-3.5 py-2 text-sm',
  lg: 'px-4 py-2.5 text-[15px]',
};

const Input = forwardRef(
  ({ label, hint, error, required, type = 'text', size = 'md', className = '', id, ...props }, ref) => {
    const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    const baseClasses = [
      'w-full rounded-btn border border-border bg-white text-navy',
      SIZE_CLASSES[size] || SIZE_CLASSES.md,
      'placeholder:text-muted/60',
      'hover:border-navy/30',
      'focus:border-indigo focus:ring-1 focus:ring-indigo/30 focus:outline-none',
      'transition-colors duration-150',
      error && 'border-red focus:border-red focus:ring-red/30',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-navy">
            {label}
            {required && <span className="text-red ml-0.5">*</span>}
          </label>
        )}

        {type === 'textarea' ? (
          <textarea
            ref={ref}
            id={inputId}
            required={required}
            className={`${baseClasses} min-h-[84px] resize-y`}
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

        {hint && !error && <p className="text-xs text-muted">{hint}</p>}
        {error && <p className="text-xs text-red">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
