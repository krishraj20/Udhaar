import { forwardRef } from 'react';

const variants = {
  primary: 'bg-sage text-ink border-ink',
  secondary: 'bg-bg text-ink border-ink',
  danger: 'bg-danger text-bg border-ink',
  ghost: 'bg-transparent text-ink border-transparent shadow-none hover:bg-sage-soft',
};

const sizes = {
  sm: 'px-4 py-1.5 text-xs',
  md: 'px-6 py-2.5 text-sm',
  lg: 'px-8 py-3.5 text-base',
};

/**
 * Sticker-style button with hard offset shadow.
 *
 * @param {'primary'|'secondary'|'danger'|'ghost'} variant
 * @param {'sm'|'md'|'lg'} size
 */
const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', className = '', children, disabled, ...props },
  ref,
) {
  const base =
    'btn-sticker inline-flex items-center justify-center gap-2 rounded-full ' +
    'border-2 font-heading font-bold uppercase tracking-widest ' +
    'shadow-sticker select-none ' +
    'disabled:opacity-50 disabled:pointer-events-none ' +
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-sage focus-visible:outline-offset-2';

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

