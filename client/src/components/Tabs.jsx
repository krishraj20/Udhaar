import React, { useState } from 'react';

/**
 * Clean underline tabs separated by a subtle 1px bottom border.
 */
export default function Tabs({ tabs = [], defaultIndex = 0 }) {
  const [activeIndex, setActiveIndex] = useState(defaultIndex);

  if (!tabs.length) return null;

  return (
    <div>
      <div className="cb-noscroll overflow-x-auto border-b border-[var(--cb-line)]">
        <div
          className="flex items-center gap-6 min-w-max"
          role="tablist"
        >
          {tabs.map((tab, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={index}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIndex(index)}
                className={`whitespace-nowrap shrink-0 py-2.5 px-0.5 text-sm border-b-2 -mb-px transition-colors duration-150 ${
                  isActive
                    ? 'border-[var(--cb-primary)] text-navy font-semibold'
                    : 'border-transparent text-muted font-medium hover:text-navy hover:border-[var(--cb-line-2)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-5">{tabs[activeIndex]?.content}</div>
    </div>
  );
}
