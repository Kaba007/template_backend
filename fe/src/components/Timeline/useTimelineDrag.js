// useTimelineDrag.js - Drag-to-reschedule logic
import { useState, useCallback, useRef } from 'react';

export const useTimelineDrag = (config, updateDealDates, getEffectiveDates) => {
  const [draggingDealId, setDraggingDealId] = useState(null);
  const dragDataRef = useRef({});

  const dayWidth = config?.timeline?.dayWidth || 30;
  const startDateField = config?.timeline?.startDateField || 'deal_date';
  const endDateField = config?.timeline?.endDateField || 'delivery_date';

  // Handle drag start
  const handleDragStart = useCallback(
    (e, deal) => {
      setDraggingDealId(deal.id);

      // Store initial position and deal data
      dragDataRef.current = {
        dealId: deal.id,
        initialX: e.clientX,
        deal,
        startDate: getEffectiveDates(deal).start,
        endDate: getEffectiveDates(deal).end,
      };

      // Required for Firefox
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', deal.id);
    },
    [getEffectiveDates]
  );

  // Handle drag (continuous event during drag)
  const handleDrag = useCallback((e, deal) => {
    // Visual feedback could be added here
    // For now, the opacity change in TimelineDurationBar is sufficient
  }, []);

  // Handle drag end
  const handleDragEnd = useCallback(
    async (e, deal) => {
      const dragData = dragDataRef.current;

      if (!dragData.dealId || !dragData.initialX) {
        setDraggingDealId(null);
        return;
      }

      // Calculate pixel offset
      const pixelOffset = e.clientX - dragData.initialX;

      // Calculate day offset (round to nearest day)
      const dayOffset = Math.round(pixelOffset / dayWidth);

      // If no movement, just clear dragging state
      if (dayOffset === 0) {
        setDraggingDealId(null);
        dragDataRef.current = {};
        return;
      }

      // Calculate new dates
      const oldStartDate = dragData.startDate;
      const oldEndDate = dragData.endDate;

      if (!oldStartDate || !oldEndDate) {
        setDraggingDealId(null);
        dragDataRef.current = {};
        return;
      }

      const newStartDate = new Date(oldStartDate);
      newStartDate.setDate(newStartDate.getDate() + dayOffset);

      const newEndDate = new Date(oldEndDate);
      newEndDate.setDate(newEndDate.getDate() + dayOffset);

      // Format dates as ISO strings
      const newStartISO = newStartDate.toISOString().split('T')[0];
      const newEndISO = newEndDate.toISOString().split('T')[0];

      // Update deal dates via API
      const result = await updateDealDates(deal.id, newStartISO, newEndISO);

      if (!result.success) {
        // Error toast could be shown here
        console.error('Failed to update deal dates:', result.error);
      }

      // Clear dragging state
      setDraggingDealId(null);
      dragDataRef.current = {};
    },
    [dayWidth, updateDealDates]
  );

  return {
    draggingDealId,
    handleDragStart,
    handleDrag,
    handleDragEnd,
  };
};
