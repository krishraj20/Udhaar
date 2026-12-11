import { useTheme } from '../context/ThemeContext';
import udhaarLogo from '../assets/udhaar-logo.png';

const SIZE_CLASSES = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
};

/**
 * Renders the Udhaar brand mark with a warm cream badge in dark mode so the
 * dark olive outlines and wordmark remain legible on dark surfaces.
 */
export default function BrandLogo({ size = 'md', alt = '', className = '' }) {
  const { theme } = useTheme();
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <span
      className={`shrink-0 grid place-items-center ${sizeClass} rounded-lg overflow-hidden ${
        theme === 'dark'
          ? 'bg-[#FCF5EB] p-1 border border-[var(--cb-line)]'
          : ''
      } ${className}`.trim()}
    >
      <img
        src={udhaarLogo}
        alt={alt}
        aria-hidden={alt === '' ? true : undefined}
        draggable="false"
        className="h-full w-full object-contain select-none"
      />
    </span>
  );
}
