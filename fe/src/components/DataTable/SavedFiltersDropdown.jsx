// fe/src/components/DataTable/SavedFiltersDropdown.jsx
import { useState } from 'react';
import { Button, Dropdown, Modal, ModalHeader, ModalBody, ModalFooter, TextInput, Label, Badge } from 'flowbite-react';
import { HiFilter, HiStar, HiPlus, HiTrash, HiCheck, HiX } from 'react-icons/hi';
import { useSearchParams } from 'react-router-dom';
import { useSavedFilters } from '../../hooks/useSavedFilters';
import { useToast } from '../../contexts/ToastContext';

/**
 * SavedFiltersDropdown - Dropdown component for managing saved filters in DataTable
 * @param {string} entityType - The entity type (LEAD, DEAL, INVOICE, etc.)
 */
export const SavedFiltersDropdown = ({ entityType }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const { data: filters, loading, createFilter, deleteFilter, refetch } = useSavedFilters(entityType, true);

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [filterName, setFilterName] = useState('');

  // Get current filter state from URL params
  const getCurrentFilters = () => {
    const currentFilters = {};
    searchParams.forEach((value, key) => {
      // Exclude pagination and sorting params
      if (!['page', 'sort', 'order'].includes(key)) {
        currentFilters[key] = value;
      }
    });
    return currentFilters;
  };

  const handleSaveCurrentFilters = async () => {
    const currentFilters = getCurrentFilters();

    if (Object.keys(currentFilters).length === 0) {
      showToast('warning', 'Nejsou nastaveny žádné filtry k uložení');
      return;
    }

    if (!filterName.trim()) {
      showToast('warning', 'Zadejte název filtru');
      return;
    }

    try {
      await createFilter({
        name: filterName,
        entity_type: entityType.toLowerCase(), // Convert to lowercase (LEAD -> lead, DEAL -> deal)
        filter_config: currentFilters, // Changed from 'filters' to 'filter_config'
        is_public: false,
      });
      showToast('success', 'Filtr byl uložen');
      setShowSaveModal(false);
      setFilterName('');
    } catch (error) {
      showToast('error', 'Chyba při ukládání filtru');
    }
  };

  const handleLoadFilter = (filter) => {
    const newParams = new URLSearchParams();

    // Apply saved filters (check both filter_config and filters for backward compatibility)
    const filterData = filter.filter_config || filter.filters || {};
    Object.entries(filterData).forEach(([key, value]) => {
      newParams.set(key, value);
    });

    setSearchParams(newParams);
    showToast('success', `Filtr "${filter.name}" byl aplikován`);
  };

  const handleDeleteFilter = async (filterId, filterName) => {
    if (window.confirm(`Opravdu chcete smazat filtr "${filterName}"?`)) {
      try {
        await deleteFilter(filterId);
        showToast('success', 'Filtr byl smazán');
      } catch (error) {
        showToast('error', 'Chyba při mazání filtru');
      }
    }
  };

  const currentFilters = getCurrentFilters();
  const hasActiveFilters = Object.keys(currentFilters).length > 0;

  return (
    <div className="flex items-center gap-2">
      {/* Save Current Filter Button - visible when filters are active */}
      {hasActiveFilters && (
        <Button
          color="success"
          size="sm"
          onClick={() => setShowSaveModal(true)}
        >
          <HiPlus className="mr-2 h-4 w-4" />
          Uložit filtr
        </Button>
      )}

      <Dropdown
        label=""
        dismissOnClick={false}
        renderTrigger={() => (
          <Button color="light" size="sm">
            <HiStar className="mr-2 h-4 w-4" />
            Uložené filtry
            {filters.length > 0 && (
              <Badge color="blue" className="ml-2">
                {filters.length}
              </Badge>
            )}
          </Button>
        )}
      >
        {loading ? (
          <div className="px-4 py-2 text-sm text-gray-500">
            Načítám...
          </div>
        ) : filters.length === 0 ? (
          <div className="px-4 py-3 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
              Zatím nemáte uložené filtry
            </p>
            {hasActiveFilters && (
              <Button
                size="xs"
                color="blue"
                onClick={() => setShowSaveModal(true)}
              >
                <HiPlus className="mr-1 h-3 w-3" />
                Uložit aktuální filtry
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Save current filters button */}
            {hasActiveFilters && (
              <div className="px-2 py-2 border-b border-gray-200 dark:border-gray-700">
                <Button
                  size="xs"
                  color="blue"
                  className="w-full"
                  onClick={() => setShowSaveModal(true)}
                >
                  <HiPlus className="mr-2 h-3 w-3" />
                  Uložit aktuální filtry
                </Button>
              </div>
            )}

            {/* List of saved filters */}
            <div className="max-h-80 overflow-y-auto">
              {filters.map((filter) => (
                <div
                  key={filter.id}
                  className="group flex items-center justify-between px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <button
                    onClick={() => handleLoadFilter(filter)}
                    className="flex-1 text-left flex items-center gap-2"
                  >
                    <HiFilter className="h-4 w-4 text-gray-400" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {filter.name}
                        </span>
                        {filter.is_public && (
                          <Badge color="green" size="xs">
                            Veřejný
                          </Badge>
                        )}
                      </div>
                      {Object.keys(filter.filter_config || filter.filters || {}).length > 0 && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {Object.keys(filter.filter_config || filter.filters || {}).length} filtrů
                        </span>
                      )}
                    </div>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFilter(filter.id, filter.name);
                    }}
                    className="p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <HiTrash className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </Dropdown>

      {/* Save Filter Modal */}
      <Modal show={showSaveModal} onClose={() => setShowSaveModal(false)} size="md">
        <ModalHeader>
          Uložit aktuální filtry
        </ModalHeader>
        <ModalBody>
          <div className="space-y-4">
            <div>
              <Label htmlFor="filterName" value="Název filtru *" />
              <TextInput
                id="filterName"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="např. Aktivní leady tento měsíc"
                required
              />
            </div>

            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                Aktuální filtry:
              </h4>
              {Object.keys(currentFilters).length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Žádné aktivní filtry
                </p>
              ) : (
                <div className="space-y-1">
                  {Object.entries(currentFilters).map(([key, value]) => (
                    <div key={key} className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {key}:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button onClick={handleSaveCurrentFilters} color="blue">
            <HiCheck className="mr-2 h-4 w-4" />
            Uložit filtr
          </Button>
          <Button color="gray" onClick={() => setShowSaveModal(false)}>
            <HiX className="mr-2 h-4 w-4" />
            Zrušit
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};
