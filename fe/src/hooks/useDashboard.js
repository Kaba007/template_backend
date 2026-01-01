// fe/src/hooks/useDashboard.js
import { useState, useCallback, useEffect, useRef } from 'react';
import api from '../api/client';

const MAX_FETCH_ATTEMPTS = 3;

/**
 * Hook for managing dashboard configuration
 */
export const useDashboard = () => {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchCountRef = useRef(0);

  const fetchConfig = useCallback(async () => {
    if (fetchCountRef.current >= MAX_FETCH_ATTEMPTS) {
      console.warn('Maximum fetch attempts reached for dashboard config');
      return;
    }

    try {
      fetchCountRef.current += 1;
      setLoading(true);
      setError(null);

      const response = await api.get('/api/v1/dashboard/config');
      setConfig(response.data);
    } catch (err) {
      console.error('Error fetching dashboard config:', err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const updateConfig = async (layout) => {
    try {
      setLoading(true);
      const response = await api.put('/api/v1/dashboard/config', { layout });
      setConfig(response.data);
      return response.data;
    } catch (err) {
      console.error('Error updating dashboard config:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const addWidget = async (widget) => {
    try {
      const response = await api.post('/api/v1/dashboard/widget', widget);
      setConfig(response.data);
      return response.data;
    } catch (err) {
      console.error('Error adding widget:', err);
      throw err;
    }
  };

  const removeWidget = async (widgetId) => {
    try {
      await api.delete(`/api/v1/dashboard/widget/${widgetId}`);
      await fetchConfig();
    } catch (err) {
      console.error('Error removing widget:', err);
      throw err;
    }
  };

  const resetToDefault = async () => {
    try {
      const response = await api.post('/api/v1/dashboard/reset');
      setConfig(response.data);
      return response.data;
    } catch (err) {
      console.error('Error resetting dashboard:', err);
      throw err;
    }
  };

  return {
    config,
    loading,
    error,
    fetchConfig,
    updateConfig,
    addWidget,
    removeWidget,
    resetToDefault,
  };
};

/**
 * Hook for fetching revenue metrics
 */
export const useRevenueMetrics = (dateFrom = null, dateTo = null) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchCountRef = useRef(0);

  const fetchData = useCallback(async () => {
    if (fetchCountRef.current >= MAX_FETCH_ATTEMPTS) {
      console.warn('Maximum fetch attempts reached for revenue metrics');
      return;
    }

    try {
      fetchCountRef.current += 1;
      setLoading(true);
      setError(null);

      const params = {};
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const response = await api.get('/api/v1/dashboard/kpi/revenue', { params });
      setData(response.data);
    } catch (err) {
      console.error('Error fetching revenue metrics:', err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

/**
 * Hook for fetching pipeline metrics
 */
export const usePipelineMetrics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchCountRef = useRef(0);

  const fetchData = useCallback(async () => {
    if (fetchCountRef.current >= MAX_FETCH_ATTEMPTS) {
      console.warn('Maximum fetch attempts reached for pipeline metrics');
      return;
    }

    try {
      fetchCountRef.current += 1;
      setLoading(true);
      setError(null);

      const response = await api.get('/api/v1/dashboard/kpi/pipeline');
      setData(response.data);
    } catch (err) {
      console.error('Error fetching pipeline metrics:', err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

/**
 * Hook for fetching financial metrics
 */
export const useFinancialMetrics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchCountRef = useRef(0);

  const fetchData = useCallback(async () => {
    if (fetchCountRef.current >= MAX_FETCH_ATTEMPTS) {
      console.warn('Maximum fetch attempts reached for financial metrics');
      return;
    }

    try {
      fetchCountRef.current += 1;
      setLoading(true);
      setError(null);

      const response = await api.get('/api/v1/dashboard/kpi/financial');
      setData(response.data);
    } catch (err) {
      console.error('Error fetching financial metrics:', err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

/**
 * Hook for fetching chart data
 */
export const useChartData = (chartType, params = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchCountRef = useRef(0);

  const fetchData = useCallback(async () => {
    if (fetchCountRef.current >= MAX_FETCH_ATTEMPTS) {
      console.warn(`Maximum fetch attempts reached for ${chartType} chart`);
      return;
    }

    try {
      fetchCountRef.current += 1;
      setLoading(true);
      setError(null);

      const response = await api.get(`/api/v1/dashboard/chart/${chartType}`, { params });
      setData(response.data);
    } catch (err) {
      console.error(`Error fetching ${chartType} chart:`, err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }, [chartType, JSON.stringify(params)]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};

/**
 * Hook for fetching activity feed
 */
export const useActivityFeed = (limit = 10) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchCountRef = useRef(0);

  const fetchData = useCallback(async () => {
    if (fetchCountRef.current >= MAX_FETCH_ATTEMPTS) {
      console.warn('Maximum fetch attempts reached for activity feed');
      return;
    }

    try {
      fetchCountRef.current += 1;
      setLoading(true);
      setError(null);

      const response = await api.get('/api/v1/dashboard/activity-feed', {
        params: { limit }
      });
      setData(response.data);
    } catch (err) {
      console.error('Error fetching activity feed:', err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};
