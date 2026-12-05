import React from 'react';

export default function Table({
  columns = [],
  data = [],
  onRowClick,
  emptyMessage = 'No data to display.',
}) {
  return (
    <div className="rounded-card border border-border overflow-x-auto bg-white">
      <table className="w-full text-sm">
        <thead className="bg-surface sticky top-0 z-10">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`
                  px-4 py-3 text-xs font-semibold text-muted uppercase tracking-wider whitespace-nowrap
                  ${col.align === 'right' ? 'text-right' : 'text-left'}
                `}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-border">
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-10 text-center text-muted"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => (
              <tr
                key={row.id ?? rowIndex}
                onClick={() => onRowClick?.(row, rowIndex)}
                className={`
                  hover:bg-surface transition-colors
                  ${onRowClick ? 'cursor-pointer' : ''}
                `}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`
                      px-4 py-3 text-navy whitespace-nowrap
                      ${col.align === 'right' ? 'text-right tabular-nums' : ''}
                    `}
                  >
                    {col.render ? col.render(row[col.key], row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
