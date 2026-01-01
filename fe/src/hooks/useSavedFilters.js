// fe/src/hooks/useSavedFilters.js
import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api/client';

const MAX_FETCH_ATTEMPTS = 3;

/**
 * Hook for managing saved filters
 */
export const useSavedFilters = (entityType = null, includePublic = true) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchCountRef = useRef(0);

  const fetchData = useCallback(async () => {
    if (fetchCountRef.current >= MAX_FETCH_ATTEMPTS) {
      setLoading(false);
      return;
    }

    fetchCountRef.current += 1;
    setLoading(true);
    setError(null);

    try {
      const params = {};
      if (entityType) params.entity_type = entityType.toLowerCase();
      if (includePublic !== undefined) params.include_public = includePublic;

      const response = await api.get('/api/v1/saved-filters/', { params });
      setData(response.data || []);
    } catch (err) {
      console.error('Error fetching saved filters:', err);
      setError(err.message || 'Failed to load saved filters');
    } finally {
      setLoading(false);
    }
  }, [entityType, includePublic]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const createFilter = useCallback(async (filterData) => {
    try {
      const response = await api.post('/api/v1/saved-filters/', filterData);
      await fetchData();
      return response.data;
    } catch (err) {
      console.error('Error creating saved filter:', err);
      throw err;
    }
  }, [fetchData]);

  const updateFilter = useCallback(async (filterId, filterData) => {
    try {
      const response = await api.put(`/api/v1/saved-filters/${filterId}`, filterData);
      await fetchData();
      return response.data;
    } catch (err) {
      console.error('Error updating saved filter:', err);
      throw err;
    }
  }, [fetchData]);

  const deleteFilter = useCallback(async (filterId) => {
    try {
      await api.delete(`/api/v1/saved-filters/${filterId}`);
      await fetchData();
    } catch (err) {
      console.error('Error deleting saved filter:', err);
      throw err;
    }
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    refetch: fetchData,
    createFilter,
    updateFilter,
    deleteFilter,
  };
};
