// TimelineDateHeader.jsx - Date axis with months and weeks
import React from 'react';

export const TimelineDateHeader = ({ monthHeaders, weekHeaders, totalWidth }) => {
  return (
    <div className="timeline-header sticky top-0 bg-white dark:bg-gray-800 z-20 border-b-2 border-gray-300 dark:border-gray-600">
      {/* Month row */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        {/* Left spacer for row labels */}
        <div className="w-64 shrink-0 border-r border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 px-4 py-2">
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Objednávky</span>
        </div>

        {/* Month cells */}
        <div className="flex">
          {monthHeaders.map((month, index) => (
            <div
              key={`${month.year}-${month.month}`}
              className="border-r border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-center py-2 shrink-0"
              style={{ width: month.width }}
            >
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 capitalize">
                {month.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Week row */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        {/* Left spacer for row labels */}
        <div className="w-64 shrink-0 border-r border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900" />

        {/* Week cells */}
        <div className="flex">
          {weekHeaders.map((week, index) => (
            <div
              key={`week-${index}`}
              className="border-r border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-center py-1 shrink-0"
              style={{ width: week.width }}
            >
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {week.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
