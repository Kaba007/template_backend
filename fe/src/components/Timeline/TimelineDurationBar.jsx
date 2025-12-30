// TimelineDurationBar.jsx - Draggable duration bar for a deal
import React from 'react';
import { Tooltip } from 'flowbite-react';

export const TimelineDurationBar = ({
  deal,
  barStyle,
  isDragging,
  isHovered,
  onMouseEnter,
  onMouseLeave,
  onClick,
  onDragStart,
  onDrag,
  onDragEnd,
  enableDrag,
  enableClick,
}) => {
  const handleClick = (e) => {
    e.stopPropagation();
    if (enableClick && onClick) {
      onClick(deal);
    }
  };

  const handleDragStart = (e) => {
    if (enableDrag && onDragStart) {
      onDragStart(e, deal);
    }
  };

  const handleDrag = (e) => {
    if (enableDrag && onDrag) {
      onDrag(e, deal);
    }
  };

  const handleDragEnd = (e) => {
    if (enableDrag && onDragEnd) {
      onDragEnd(e, deal);
    }
  };

  if (barStyle.display === 'none') {
    return null;
  }

  const barClassName = `
    absolute rounded
    ${enableClick ? 'cursor-pointer' : ''}
    ${enableDrag ? 'cursor-grab' : ''}
    ${isDragging ? 'opacity-70 cursor-grabbing shadow-2xl' : 'shadow-md hover:shadow-lg'}
    transition-shadow duration-200
  `.trim();

  const tooltipContent = (
    <div className="text-xs">
      <div className="font-semibold">{deal.title || deal.deal_number}</div>
      {deal.company_name && <div>Společnost: {deal.company_name}</div>}
      {deal.total && <div>Celkem: {deal.total.toLocaleString('cs-CZ')} Kč</div>}
      {deal.status && <div className="capitalize">Status: {deal.status}</div>}
    </div>
  );

  return (
    <Tooltip content={tooltipContent} placement="top">
      <div
        className={barClassName}
        style={{
          ...barStyle,
          height: '28px',
          top: '6px',
          minWidth: '20px',
          zIndex: isDragging ? 30 : isHovered ? 20 : 10,
        }}
        draggable={enableDrag}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        onClick={handleClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        {/* Deal title inside bar (truncated) */}
        <div className="px-2 h-full flex items-center text-white text-xs font-medium overflow-hidden">
          <span className="truncate">
            {deal.deal_number || deal.title}
          </span>
        </div>
      </div>
    </Tooltip>
  );
};
