// useTimelineLayout.js - Date calculations and positioning for timeline
import { useMemo } from 'react';

/**
 * Hook for timeline layout calculations
 * Handles date ranges, pixel positioning, and duration bar styling
 */
export const useTimelineLayout = (deals, config) => {
  const {
    startDateField = 'deal_date',
    endDateField = 'delivery_date',
    fallbackStartField = 'created_at',
    fallbackEndField = 'expected_close_date',
    dayWidth = 30,
    monthsToShow = 6,
    colorBy = 'status',
    colorMap = {},
  } = config?.timeline || {};

  // Calculate effective date range from all deals
  const dateRange = useMemo(() => {
    if (!deals || deals.length === 0) {
      // Default: today ± 3 months
      const today = new Date();
      const start = new Date(today);
      start.setMonth(start.getMonth() - 3);
      const end = new Date(today);
      end.setMonth(end.getMonth() + 3);

      return {
        start,
        end,
        totalDays: Math.ceil((end - start) / (1000 * 60 * 60 * 24)),
      };
    }

    // Collect all dates from deals
    const dates = [];
    deals.forEach(deal => {
      const start = deal[startDateField] || deal[fallbackStartField] || deal.created_at;
      const end = deal[endDateField] || deal[fallbackEndField];

      if (start) dates.push(new Date(start));
      if (end) dates.push(new Date(end));
    });

    if (dates.length === 0) {
      // Fallback if no dates
      const today = new Date();
      const start = new Date(today);
      start.setMonth(start.getMonth() - 3);
      const end = new Date(today);
      end.setMonth(end.getMonth() + 3);

      return {
        start,
        end,
        totalDays: Math.ceil((end - start) / (1000 * 60 * 60 * 24)),
      };
    }

    // Find min and max dates
    const minDate = new Date(Math.min(...dates));
    const maxDate = new Date(Math.max(...dates));

    // Add padding (1 week before and after)
    const start = new Date(minDate);
    start.setDate(start.getDate() - 7);
    const end = new Date(maxDate);
    end.setDate(end.getDate() + 7);

    const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));

    return { start, end, totalDays };
  }, [deals, startDateField, endDateField, fallbackStartField, fallbackEndField]);

  // Convert date to pixel position
  const dateToPixel = useMemo(() => {
    return (date) => {
      if (!date) return 0;
      const targetDate = new Date(date);
      const daysDiff = Math.ceil((targetDate - dateRange.start) / (1000 * 60 * 60 * 24));
      return daysDiff * dayWidth;
    };
  }, [dateRange.start, dayWidth]);

  // Get effective dates for a deal (with fallbacks)
  const getEffectiveDates = useMemo(() => {
    return (deal) => {
      const start = deal[startDateField] || deal[fallbackStartField] || deal.created_at;
      let end = deal[endDateField] || deal[fallbackEndField];

      // If still no end date, use start + 2 weeks
      if (!end && start) {
        const endDate = new Date(start);
        endDate.setDate(endDate.getDate() + 14);
        end = endDate.toISOString();
      }

      const isEstimated = !deal[startDateField] || !deal[endDateField];

      return {
        start: start ? new Date(start) : null,
        end: end ? new Date(end) : null,
        isEstimated,
      };
    };
  }, [startDateField, endDateField, fallbackStartField, fallbackEndField]);

  // Calculate duration bar style for a deal
  const getDurationBarStyle = useMemo(() => {
    return (deal) => {
      const { start, end, isEstimated } = getEffectiveDates(deal);

      if (!start || !end) {
        return {
          left: 0,
          width: 0,
          display: 'none',
        };
      }

      const left = dateToPixel(start);
      const daysDuration = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
      const width = daysDuration * dayWidth;

      // Get color based on colorBy field
      const colorValue = deal[colorBy];
      const backgroundColor = colorMap[colorValue] || '#9CA3AF'; // Default gray

      return {
        left: `${left}px`,
        width: `${width}px`,
        backgroundColor,
        border: isEstimated ? '2px dashed rgba(0,0,0,0.3)' : 'none',
      };
    };
  }, [getEffectiveDates, dateToPixel, dayWidth, colorBy, colorMap]);

  // Generate month headers for the timeline
  const monthHeaders = useMemo(() => {
    const months = [];
    const current = new Date(dateRange.start);
    current.setDate(1); // Start from 1st of month
    const endDate = new Date(dateRange.end);

    // Generate months until we pass the end date
    let safetyCounter = 0;
    const maxMonths = 60; // Safety limit: max 5 years

    while (current <= endDate && safetyCounter < maxMonths) {
      const year = current.getFullYear();
      const month = current.getMonth();

      // Calculate days in this month
      const monthEnd = new Date(year, month + 1, 0);
      const daysInMonth = monthEnd.getDate();
      const width = daysInMonth * dayWidth;

      months.push({
        label: current.toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' }),
        month: month,
        year: year,
        width: `${width}px`,
        daysInMonth,
      });

      // Move to next month
      current.setMonth(current.getMonth() + 1);
      safetyCounter++;
    }

    return months;
  }, [dateRange.start, dateRange.end, dayWidth]);

  // Generate week headers
  const weekHeaders = useMemo(() => {
    const weeks = [];
    const endDate = new Date(dateRange.end);

    // Start from Monday of the first week
    const startOfWeek = new Date(dateRange.start);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);

    // Safety counter
    let safetyCounter = 0;
    const maxWeeks = 300; // Safety limit: ~5 years

    while (startOfWeek <= endDate && safetyCounter < maxWeeks) {
      // Format as "7.12" (day.month)
      const weekStartFormatted = `${startOfWeek.getDate()}.${startOfWeek.getMonth() + 1}`;
      const width = 7 * dayWidth;

      weeks.push({
        label: weekStartFormatted,
        startDate: new Date(startOfWeek),
        width: `${width}px`,
      });

      // Move to next week
      startOfWeek.setDate(startOfWeek.getDate() + 7);
      safetyCounter++;
    }

    return weeks;
  }, [dateRange.start, dateRange.end, dayWidth]);

  const totalWidth = dateRange.totalDays * dayWidth;

  return {
    dateRange,
    dateToPixel,
    getEffectiveDates,
    getDurationBarStyle,
    monthHeaders,
    weekHeaders,
    totalWidth,
    dayWidth,
  };
};
