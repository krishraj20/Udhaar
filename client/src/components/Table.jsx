import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function Table({
  columns = [],
  data = [],
  onRowClick,
  emptyMessage,
}) {
  const { t } = useLanguage();
  const resolvedEmpty = emptyMessage || t('common_nothing_here');
  return (
    <div className="cb-pane overflow-hidden">
      <div className="cb-scroll overflow-x-auto">
        <table className="w-full text-[13.5px] border-collapse">
          <thead className="bg-[var(--cb-surface-2)] sticky top-0 z-10">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-xs font-semibold text-muted border-b border-[var(--cb-line)] whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-muted">
                  {resolvedEmpty}
                </td>
              </tr>
            ) : (
              data.map((row, rowIndex) => (
                <tr
                  key={row.id ?? rowIndex}
                  onClick={() => onRowClick?.(row, rowIndex)}
                  className={`cb-row border-b border-[var(--cb-line)] last:border-b-0 ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-navy whitespace-nowrap ${
                        col.align === 'right' ? 'text-right tabular-nums' : ''
                      }`}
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
    </div>
  );
}
