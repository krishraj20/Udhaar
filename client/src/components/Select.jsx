import {
  Children,
  isValidElement,
  useState,
  useRef,
  useEffect,
  useCallback,
} from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../context/ThemeContext';

export default function Select({
  id,
  name,
  value,
  onChange,
  disabled = false,
  required = false,
  className = '',
  children,
  'aria-label': ariaLabel,
}) {
  const { theme, palette } = useTheme();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0, flipUp: false });

  const triggerRef = useRef(null);
  const listRef = useRef(null);

  const options = Children.toArray(children)
    .filter((child) => isValidElement(child) && child.type === 'option')
    .map((child) => ({
      value: String(child.props.value ?? ''),
      label: child.props.children,
      disabled: Boolean(child.props.disabled),
    }));

  const currentVal = String(value ?? '');
  const selectedOption = options.find((o) => o.value === currentVal) || options[0];

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estHeight = Math.min(248, options.length * 38 + 14);
    const flipUp = spaceBelow < estHeight && rect.top > estHeight;

    setCoords({
      top: flipUp ? rect.top - 4 : rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      flipUp,
    });
  }, [options.length]);

  useEffect(() => {
    if (!open) return undefined;
    updatePosition();

    const handleOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        listRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleScrollOrResize = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, updatePosition]);

  const selectOption = (opt) => {
    if (opt.disabled) return;
    setOpen(false);
    if (opt.value !== currentVal) {
      onChange?.({ target: { name, value: opt.value } });
    }
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setOpen((prev) => !prev);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const enabled = options.filter((o) => !o.disabled);
      if (enabled.length === 0) return;
      const idx = enabled.findIndex((o) => o.value === currentVal);
      const nextIdx =
        e.key === 'ArrowDown'
          ? (idx + 1) % enabled.length
          : (idx - 1 + enabled.length) % enabled.length;
      onChange?.({ target: { name, value: enabled[nextIdx].value } });
    }
  };

  const menu = open ? (
    <div data-theme={theme} data-palette={palette} className="cb">
      <div
        ref={listRef}
        role="listbox"
        aria-labelledby={id}
        style={{
          position: 'fixed',
          left: `${coords.left}px`,
          width: `${Math.max(coords.width, 160)}px`,
          ...(coords.flipUp
            ? { bottom: `${window.innerHeight - coords.top}px` }
            : { top: `${coords.top}px` }),
          zIndex: 100,
        }}
        className="cb-float cb-scroll rounded-xl p-1.5 max-h-60 overflow-y-auto animate-slide-down"
      >
        {options.map((opt) => {
          const isSelected = opt.value === currentVal;
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              disabled={opt.disabled}
              onClick={() => selectOption(opt)}
              className={`w-full px-3 py-2 rounded-lg text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                opt.disabled
                  ? 'opacity-50 cursor-not-allowed text-muted'
                  : isSelected
                    ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)] font-semibold'
                    : 'text-navy hover:bg-[var(--cb-well)] font-medium'
              }`}
            >
              <span className="truncate">{opt.label}</span>
              {isSelected && (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-required={required}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`cb-input flex items-center justify-between gap-2 text-left ${
          disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
        } ${open ? '!border-[var(--cb-pill)]' : ''} ${className}`}
      >
        <span className="truncate">{selectedOption ? selectedOption.label : ''}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`shrink-0 text-muted transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {menu && (typeof document !== 'undefined' ? createPortal(menu, document.body) : menu)}
    </>
  );
}
