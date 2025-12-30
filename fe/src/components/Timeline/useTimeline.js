// useTimeline.js - Main timeline logic hook (follows useKanban pattern)
import { useCallback, useEffect, useState } from 'react';
import api from '../../api/client';

export const useTimeline = (initialData, config, onDataChange) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sortedData, setSortedData] = useState([]);

  // Initialize data
  useEffect(() => {
    if (initialData && initialData.length > 0) {
      setData(initialData);
    } else {
      setData([]);
    }
  }, [initialData]);

  // Sort data based on timeline config
  useEffect(() => {
    if (!data || data.length === 0) {
      setSortedData([]);
      return;
    }

    const sortBy = config?.timeline?.sortBy || 'deal_date';
    const sortOrder = config?.timeline?.sortOrder || 'asc';

    const sorted = [...data].sort((a, b) => {
      const aValue = a[sortBy] || a.created_at || '';
      const bValue = b[sortBy] || b.created_at || '';

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    setSortedData(sorted);
  }, [data, config?.timeline?.sortBy, config?.timeline?.sortOrder]);

  // Update deal dates (for drag-and-drop)
  const updateDealDates = useCallback(
    async (dealId, newStartDate, newEndDate) => {
      const startDateField = config?.timeline?.startDateField || 'deal_date';
      const endDateField = config?.timeline?.endDateField || 'delivery_date';

      try {
        setLoading(true);

        // Optimistic update
        setData((prevData) =>
          prevData.map((deal) =>
            deal.id === dealId
              ? {
                  ...deal,
                  [startDateField]: newStartDate,
                  [endDateField]: newEndDate,
                }
              : deal
          )
        );

        // API call
        const endpoint = config?.endpoints?.update || '/api/v1/deals';
        await api.patch(`${endpoint}/${dealId}`, {
          [startDateField]: newStartDate,
          [endDateField]: newEndDate,
        });

        // Refresh data
        if (onDataChange) {
          await onDataChange();
        }

        return { success: true };
      } catch (err) {
        console.error('Error updating deal dates:', err);
        setError(err.message);

        // Rollback on error
        setData(initialData);

        return { success: false, error: err.message };
      } finally {
        setLoading(false);
      }
    },
    [config, initialData, onDataChange]
  );

  // Refresh data
  const refreshData = useCallback(async () => {
    if (onDataChange) {
      setLoading(true);
      try {
        await onDataChange();
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  }, [onDataChange]);

  return {
    data: sortedData,
    loading,
    error,
    updateDealDates,
    refreshData,
  };
};
