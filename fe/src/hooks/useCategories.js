import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api/client';

const MAX_FETCH_ATTEMPTS = 5;

export const useCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fetchCountRef = useRef(0);

  const fetchCategories = useCallback(async () => {
    if (fetchCountRef.current >= MAX_FETCH_ATTEMPTS) {
      console.warn('Too many fetch attempts for categories, stopping to prevent infinite loop');
      return;
    }
    fetchCountRef.current++;

    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/api/v1/document-management/categories');
      setCategories(response.data);
      fetchCountRef.current = 0; // Reset on success
    } catch (err) {
      console.error('Error fetching categories:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const createCategory = async (categoryData) => {
    try {
      const response = await api.post('/api/v1/document-management/categories', categoryData);
      await fetchCategories();
      return response.data;
    } catch (err) {
      console.error('Error creating category:', err);
      throw err;
    }
  };

  const updateCategory = async (id, categoryData) => {
    try {
      const response = await api.put(`/api/v1/document-management/categories/${id}`, categoryData);
      await fetchCategories();
      return response.data;
    } catch (err) {
      console.error('Error updating category:', err);
      throw err;
    }
  };

  const deleteCategory = async (id) => {
    try {
      await api.delete(`/api/v1/document-management/categories/${id}`);
      await fetchCategories();
    } catch (err) {
      console.error('Error deleting category:', err);
      throw err;
    }
  };

  return {
    categories,
    loading,
    error,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  };
};