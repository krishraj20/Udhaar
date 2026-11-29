/**
 * Postage-stamp card with scalloped / perforated edges.
 *
 * Scalloped edges are achieved via radial-gradient "punch-holes" on
 * all four sides (see .stamp-card in index.css).
 *
 * @param {boolean} rotate — apply a small random rotation (decorative only)
 */
export default function StampCard({
  children,
  className = '',
  rotate = false,
  as: Tag = 'div',
  ...props
}) {
  const rotations = ['-rotate-1', 'rotate-1', '-rotate-[1.5deg]', 'rotate-[0.5deg]'];
  const rotateClass = rotate
    ? rotations[Math.abs(children?.toString().length ?? 0) % rotations.length]
    : '';

  return (
    <Tag
      className={`stamp-card ${rotateClass} ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

