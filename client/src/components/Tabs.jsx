import React, { useState } from 'react';

export default function Tabs({ tabs = [], defaultIndex = 0 }) {
  const [activeIndex, setActiveIndex] = useState(defaultIndex);

  if (!tabs.length) return null;

  return (
    <div>
      {/* Tab headers */}
      <div className="flex overflow-x-auto border-b border-border" role="tablist">
        {tabs.map((tab, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={index}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveIndex(index)}
              className={`
                whitespace-nowrap shrink-0 px-4 py-2.5 text-sm font-medium transition-colors relative focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo/40
                ${
                  isActive
                    ? 'text-indigo border-b-2 border-indigo -mb-px'
                    : 'text-muted hover:text-navy'
                }
              `}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="pt-4">{tabs[activeIndex]?.content}</div>
    </div>
  );
}
