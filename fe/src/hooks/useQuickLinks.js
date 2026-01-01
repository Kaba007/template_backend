// fe/src/hooks/useQuickLinks.js
import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api/client';

const MAX_FETCH_ATTEMPTS = 3;

export const useQuickLinks = () => {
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
      const response = await api.get('/api/v1/quick-links');
      setData(response.data || []);
    } catch (err) {
      console.error('Error fetching quick links:', err);
      setError(err.message || 'Failed to load quick links');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const createQuickLink = useCallback(async (linkData) => {
    try {
      const response = await api.post('/api/v1/quick-links', linkData);
      await fetchData(); // Refresh list
      return response.data;
    } catch (err) {
      console.error('Error creating quick link:', err);
      throw err;
    }
  }, [fetchData]);

  const updateQuickLink = useCallback(async (linkId, linkData) => {
    try {
      const response = await api.put(`/api/v1/quick-links/${linkId}`, linkData);
      await fetchData(); // Refresh list
      return response.data;
    } catch (err) {
      console.error('Error updating quick link:', err);
      throw err;
    }
  }, [fetchData]);

  const deleteQuickLink = useCallback(async (linkId) => {
    try {
      await api.delete(`/api/v1/quick-links/${linkId}`);
      await fetchData(); // Refresh list
    } catch (err) {
      console.error('Error deleting quick link:', err);
      throw err;
    }
  }, [fetchData]);

  const reorderQuickLinks = useCallback(async (links) => {
    try {
      await api.post('/api/v1/quick-links/reorder', { links });
      await fetchData(); // Refresh list
    } catch (err) {
      console.error('Error reordering quick links:', err);
      throw err;
    }
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    refetch: fetchData,
    createQuickLink,
    updateQuickLink,
    deleteQuickLink,
    reorderQuickLinks,
  };
};
