// SharedToolbar.jsx - Universal toolbar for Table, Kanban, and Timeline views
import React from 'react';
import { Button, Dropdown, DropdownItem } from 'flowbite-react';
import { HiPlus, HiRefresh, HiDownload, HiFilter, HiDocumentDownload } from 'react-icons/hi';

/**
 * SharedToolbar - Reusable toolbar component
 * Used by DataTable, KanbanBoard, and TimelineView
 */
export const SharedToolbar = ({
  title,
  itemCount,
  selectedCount = 0,
  onRefresh,
  onCreate,
  onExport,
  onBulkDelete,
  onToggleFilters,
  onClearFilters,
  showFilters = false,
  hasActiveFilters = false,
  actions = {},
  viewType = 'table', // 'table', 'kanban', or 'timeline'
}) => {
  const handleExport = (format) => {
    if (onExport) {
      onExport(format);
    }
  };

  // Get item label based on count (Czech grammar)
  const getItemLabel = (count) => {
    if (viewType === 'kanban') {
      if (count === 1) return 'karta';
      if (count >= 2 && count <= 4) return 'karty';
      return 'karet';
    } else if (viewType === 'timeline') {
      if (count === 1) return 'položka';
      if (count >= 2 && count <= 4) return 'položky';
      return 'položek';
    } else {
      if (count === 1) return 'záznam';
      if (count >= 2 && count <= 4) return 'záznamy';
      return 'záznamů';
    }
  };

  return (
    <div className="flex items-center justify-between mb-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
      {/* Left: Title and count */}
      <div className="flex items-center gap-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          {title}
        </h2>
        {itemCount !== undefined && (
          <span className="text-sm text-gray-500 dark:text-gray-400">
            ({itemCount} {getItemLabel(itemCount)})
          </span>
        )}
        {selectedCount > 0 && (
          <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
            Vybráno: {selectedCount}
          </span>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Bulk delete (only if items selected) */}
        {selectedCount > 0 && actions?.bulkDelete !== false && onBulkDelete && (
          <Button
            color="failure"
            size="sm"
            onClick={onBulkDelete}
          >
            Smazat vybrané ({selectedCount})
          </Button>
        )}

        {/* Clear filters (only if filters active) */}
        {hasActiveFilters && onClearFilters && (
          <Button
            color="light"
            size="sm"
            onClick={onClearFilters}
          >
            Zrušit filtry
          </Button>
        )}

        {/* Filter toggle */}
        {actions?.filters !== false && onToggleFilters && (
          <Button
            color={showFilters ? 'blue' : 'gray'}
            size="sm"
            onClick={onToggleFilters}
          >
            <HiFilter className="mr-2 h-4 w-4" />
            Filtry
          </Button>
        )}

        {/* Export dropdown */}
        {actions?.export !== false && onExport && (
          <Dropdown
            label=""
            dismissOnClick={true}
            renderTrigger={() => (
              <Button color="light" size="sm">
                <HiDocumentDownload className="mr-2 h-4 w-4" />
                Export
              </Button>
            )}
          >
            <DropdownItem onClick={() => handleExport('csv')}>
              CSV
            </DropdownItem>
            <DropdownItem onClick={() => handleExport('excel')}>
              Excel
            </DropdownItem>
          </Dropdown>
        )}

        {/* Refresh */}
        {onRefresh && (
          <Button
            color="gray"
            size="sm"
            onClick={onRefresh}
            title="Obnovit data"
          >
            <HiRefresh className="h-4 w-4" />
          </Button>
        )}

        {/* Create button */}
        {actions?.create !== false && onCreate && (
          <Button
            color="blue"
            size="sm"
            onClick={onCreate}
          >
            <HiPlus className="mr-2 h-4 w-4" />
            Vytvořit
          </Button>
        )}
      </div>
    </div>
  );
};
