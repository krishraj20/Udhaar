import { forwardRef } from 'react';

const variants = {
  primary:
    'bg-indigo text-white hover:bg-indigo-hover shadow-sm hover:shadow-md hover:-translate-y-px',
  secondary:
    'bg-white text-navy border border-border hover:border-navy/30 hover:shadow-sm hover:-translate-y-px',
  danger:
    'bg-red text-white hover:bg-red/90 shadow-sm hover:shadow-md hover:-translate-y-px',
  ghost:
    'bg-transparent text-muted hover:text-navy hover:bg-surface',
};

const sizes = {
  sm: 'px-3 py-1.5 text-[13px]',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base',
};

const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', className = '', children, disabled, ...props },
  ref,
) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-btn ' +
    'font-semibold normal-case transition-all duration-150 ' +
    'disabled:opacity-50 disabled:pointer-events-none ' +
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo focus-visible:outline-offset-2 ' +
    'select-none';

  return (
    <button
      ref={ref}
      disabled={disabled}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

export default Button;
