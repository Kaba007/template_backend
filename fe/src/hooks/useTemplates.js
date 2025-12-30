// src/features/document-management/hooks/useTemplates.js
import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api/client';

const MAX_FETCH_ATTEMPTS = 5;

export const useTemplates = (categoryId = null) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fetchCountRef = useRef(0);

  const fetchTemplates = useCallback(async () => {
    if (fetchCountRef.current >= MAX_FETCH_ATTEMPTS) {
      console.warn('Too many fetch attempts for templates, stopping to prevent infinite loop');
      return;
    }
    fetchCountRef.current++;

    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (categoryId) {
        params.category_id = categoryId;
      }

      const response = await api.get('/api/v1/document-management/templates', { params });
      setTemplates(response.data);
      fetchCountRef.current = 0; // Reset on success
    } catch (err) {
      console.error('Error fetching templates:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const createTemplate = async (templateData) => {
    try {
      const response = await api.post('/api/v1/document-management/templates', templateData);
      await fetchTemplates();
      return response.data;
    } catch (err) {
      console.error('Error creating template:', err);
      throw err;
    }
  };

  const updateTemplate = async (id, templateData) => {
    try {
      const response = await api.put(`/api/v1/document-management/templates/${id}`, templateData);
      await fetchTemplates();
      return response.data;
    } catch (err) {
      console.error('Error updating template:', err);
      throw err;
    }
  };

  const deleteTemplate = async (id) => {
    try {
      await api.delete(`/api/v1/document-management/templates/${id}`);
      await fetchTemplates();
    } catch (err) {
      console.error('Error deleting template:', err);
      throw err;
    }
  };

  const duplicateTemplate = async (id, newName) => {
    try {
      const response = await api.post(
        `/api/v1/document-management/templates/${id}/duplicate`,
        { new_name: newName }
      );
      await fetchTemplates();
      return response.data;
    } catch (err) {
      console.error('Error duplicating template:', err);
      throw err;
    }
  };

  return {
    templates,
    loading,
    error,
    fetchTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    duplicateTemplate,
  };
};