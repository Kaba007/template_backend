// TimelineRow.jsx - Single deal row in timeline
import React, { useState } from 'react';
import { TimelineDurationBar } from './TimelineDurationBar';
import { Badge } from 'flowbite-react';

export const TimelineRow = ({
  deal,
  barStyle,
  config,
  totalWidth,
  onDealClick,
  onDragStart,
  onDrag,
  onDragEnd,
  draggingDealId,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const isDragging = draggingDealId === deal.id;
  const enableDrag = config?.timeline?.enableDrag !== false;
  const enableClick = config?.timeline?.enableClick !== false;

  // Get display fields from config
  const displayFields = config?.rowConfig?.displayFields || ['deal_number', 'title', 'total'];

  const renderFieldValue = (fieldKey) => {
    const value = deal[fieldKey];
    if (value === null || value === undefined) return null;

    // Format based on field type
    if (fieldKey === 'total' || fieldKey === 'subtotal') {
      return `${value.toLocaleString('cs-CZ')} Kč`;
    }

    if (fieldKey === 'status') {
      return <Badge color="gray" size="sm">{value}</Badge>;
    }

    return value;
  };

  return (
    <div className="timeline-row flex border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
      {/* Left: Deal info */}
      <div className="w-64 shrink-0 border-r border-gray-200 dark:border-gray-700 p-3 bg-white dark:bg-gray-900">
        <div className="space-y-1">
          {displayFields.map((fieldKey, index) => {
            const value = renderFieldValue(fieldKey);
            if (!value) return null;

            return (
              <div key={fieldKey} className={index === 0 ? 'font-medium text-gray-900 dark:text-gray-100 text-sm' : 'text-xs text-gray-600 dark:text-gray-400'}>
                {value}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Timeline canvas */}
      <div
        className="relative overflow-visible"
        style={{
          width: `${totalWidth}px`,
          height: '40px',
        }}
      >
        {/* Duration bar */}
        <TimelineDurationBar
          deal={deal}
          barStyle={barStyle}
          isDragging={isDragging}
          isHovered={isHovered}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onClick={onDealClick}
          onDragStart={onDragStart}
          onDrag={onDrag}
          onDragEnd={onDragEnd}
          enableDrag={enableDrag}
          enableClick={enableClick}
        />
      </div>
    </div>
  );
};
