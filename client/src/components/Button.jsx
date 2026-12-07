import { forwardRef } from 'react';

const variants = {
  primary: 'cb-btn cb-btn-ink',
  secondary: 'cb-btn',
  danger:
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap bg-red text-white hover:opacity-90 transition-colors duration-150',
  ghost: 'cb-btn cb-btn-ghost',
};

const sizes = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-9 px-4 text-sm',
  lg: 'h-10 px-5 text-sm',
};

const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', className = '', children, disabled, ...props },
  ref
) {
  const base =
    'normal-case select-none active:scale-[0.98] transition-[background-color,border-color,color,transform,opacity] duration-150 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2';

  return (
    <button
      ref={ref}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

export default Button;
