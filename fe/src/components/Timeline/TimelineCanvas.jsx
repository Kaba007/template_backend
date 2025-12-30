// TimelineCanvas.jsx - Main gantt chart rendering area
import React from 'react';
import { TimelineDateHeader } from './TimelineDateHeader';
import { TimelineRow } from './TimelineRow';
import { Spinner } from 'flowbite-react';

export const TimelineCanvas = ({
  deals,
  config,
  getDurationBarStyle,
  monthHeaders,
  weekHeaders,
  totalWidth,
  loading,
  onDealClick,
  onDragStart,
  onDrag,
  onDragEnd,
  draggingDealId,
}) => {
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner size="xl" />
        <span className="ml-3 text-gray-600 dark:text-gray-400">Načítání časové osy...</span>
      </div>
    );
  }

  if (!deals || deals.length === 0) {
    return (
      <div className="flex justify-center items-center h-64 text-gray-500 dark:text-gray-400">
        Žádné objednávky k zobrazení
      </div>
    );
  }

  return (
    <div className="timeline-canvas overflow-auto border border-gray-200 dark:border-gray-700 rounded-lg">
      {/* Date header */}
      <TimelineDateHeader
        monthHeaders={monthHeaders}
        weekHeaders={weekHeaders}
        totalWidth={totalWidth}
      />

      {/* Rows */}
      <div className="timeline-rows">
        {deals.map((deal) => (
          <TimelineRow
            key={deal.id}
            deal={deal}
            barStyle={getDurationBarStyle(deal)}
            config={config}
            totalWidth={totalWidth}
            onDealClick={onDealClick}
            onDragStart={onDragStart}
            onDrag={onDrag}
            onDragEnd={onDragEnd}
            draggingDealId={draggingDealId}
          />
        ))}
      </div>
    </div>
  );
};
