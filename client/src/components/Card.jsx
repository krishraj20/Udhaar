/**
 * Clean card surface with subtle layered shadow.
 */
export default function Card({ children, className = '', hover = false, as: Tag = 'div', ...props }) {
  return (
    <Tag
      className={`bg-white border border-border rounded-card shadow-card p-6 ${
        hover ? 'transition-shadow duration-150 hover:shadow-card-hover' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
