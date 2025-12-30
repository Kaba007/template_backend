// SharedFilters.jsx - Universal filter component for all views
import React from 'react';
import { DataTableFilters } from '../DataTable/DataTableFilters';

/**
 * SharedFilters - Reusable filter component
 * Wraps DataTableFilters for consistent usage across Table, Kanban, and Timeline
 */
export const SharedFilters = ({
  filters,
  show = false,
  className = ''
}) => {
  if (!show || !filters || filters.length === 0) {
    return null;
  }

  return (
    <div className={`mb-4 ${className}`}>
      <DataTableFilters filters={filters} />
    </div>
  );
};
