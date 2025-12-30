import { useState } from 'react';
import { exportToCSV, exportToExcel } from '../../utils/exportUtils';
import { DeleteModal } from '../Modals/DeleteModal';
import { FormModal } from '../Modals/FormModal';
import { TabbedFormModal } from '../Modals/TabbedFormModal';
import { SharedToolbar, SharedFilters } from '../Shared';
import { ActionBarKanban } from './ActionBarKanban';
import { KanbanColumn } from './KanbanColumn';
import { useKanban } from './useKanban';
import { useKanbanSelection } from './useKanbanSelection';

export const KanbanBoard = ({ config }) => {
  const {
    columns = [],
    fields = [],
    data = [],
    endpoints = {},
    actions = {},
    contextActions = [],
    onDataChange,
    title = 'Kanban Board',
    statusField = 'status',
    cardConfig = {},
    // Filtry
    filters = [],
    defaultFilters = {},
    currentFilters = {},
    onApplyFilters,
    // ✅ FormSections pro modal
    formSections = [],
    formModal = {},
  } = config;

  // Custom hook pro kanban logiku (bez filtrů) + enrichment
  const {
    groupedData,
    handleStatusChange,
    refreshData,
    loading,
    error,
  } = useKanban(
    data,
    columns,
    statusField,
    endpoints,
    onDataChange,
    fields // ✅ Přidáno pro enrichment async-select polí
  );

  // Selection hook - jen highlight
  const {
    selectedCard,
    handleCardClick,
    clearSelection,
  } = useKanbanSelection();

  // Modal states
  const [deleteModal, setDeleteModal] = useState({ open: false, item: null });
  const [formModalState, setFormModalState] = useState({ open: false, item: null, mode: 'create' });
  const [showFilters, setShowFilters] = useState(false);

  // Handlers
  const handleCreate = () => {
    setFormModalState({ open: true, item: null, mode: 'create' });
  };

  const handleEdit = (item) => {
    setFormModalState({ open: true, item, mode: 'edit' });
  };

  const handleDelete = (item) => {
    setDeleteModal({ open: true, item });
  };

  const handleDrop = async (itemId, newStatus, oldStatus) => {
    const success = await handleStatusChange(itemId, newStatus, oldStatus);

    if (!success && error) {
      console.error('Drop failed:', error);
    }
  };

  const handleExport = (format) => {
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `${title.toLowerCase().replace(/\s+/g, '_')}_${timestamp}`;

    if (format === 'csv') {
      exportToCSV(data, fields, `${filename}.csv`);
    } else if (format === 'excel') {
      exportToExcel(data, fields, `${filename}.xlsx`);
    }
  };

  // Po úspěšném create/edit/delete zavolej refresh
  const handleFormSubmit = async () => {
    await refreshData();
  };

  const handleDeleteConfirm = async () => {
    await refreshData();
  };

  // Handler pro vymazání filtrů
  const handleClearFilters = () => {
    onApplyFilters?.(defaultFilters);
  };

  // Kontrola, zda jsou aktivní nějaké filtry (kromě výchozích)
  const hasActiveFilters = Object.keys(currentFilters).some(key => {
    const value = currentFilters[key];
    const defaultValue = defaultFilters[key];
    return value !== undefined && value !== '' && value !== defaultValue;
  });

  return (
    <div className="flex h-full">
      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Toolbar */}
        <SharedToolbar
          title={title}
          itemCount={data.length}
          onRefresh={refreshData}
          onCreate={actions.create !== false ? handleCreate : null}
          onExport={handleExport}
          onToggleFilters={() => setShowFilters(!showFilters)}
          showFilters={showFilters}
          onClearFilters={handleClearFilters}
          hasActiveFilters={hasActiveFilters}
          actions={actions}
          viewType="kanban"
        />

        {/* Filtry - samostatně pod toolbarem */}
        {filters.length > 0 && onApplyFilters && (
          <SharedFilters
            filters={filters}
            show={showFilters}
          />
        )}

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Kanban columns - FULLSCREEN s scrollem */}
        <div className="flex gap-4 overflow-x-auto flex-1 pb-4">
          {columns.map((column) => (
            <KanbanColumn
              key={column.key}
              column={column}
              items={groupedData[column.key] || []}
              fields={fields}
              cardConfig={cardConfig}
              onEdit={actions.edit !== false ? handleEdit : null}
              onDelete={actions.delete !== false ? handleDelete : null}
              onDrop={handleDrop}
              selectedCard={selectedCard}
              onCardClick={handleCardClick}
            />
          ))}
        </div>

        {/* Modals */}
        <DeleteModal
          open={deleteModal.open}
          item={deleteModal.item}
          onClose={() => setDeleteModal({ open: false, item: null })}
          onConfirm={handleDeleteConfirm}
          endpoint={endpoints.delete}
        />

        {/* ✅ FormModal / TabbedFormModal s formSections */}
        {config.modalConfig?.useTabbedModal ? (
          <TabbedFormModal
            open={formModalState.open}
            item={formModalState.item}
            mode={formModalState.mode}
            columns={fields}
            formSections={formSections}
            formModalConfig={formModal}
            onClose={() => setFormModalState({ open: false, item: null, mode: 'create' })}
            onSubmit={handleFormSubmit}
            endpoints={endpoints}
            entityType={config.modalConfig?.entityType || 'deal'}
            tabs={config.modalConfig?.tabs}
            enableNotes={config.modalConfig?.enableNotes !== false}
            enableActivities={config.modalConfig?.enableActivities !== false}
          />
        ) : (
          <FormModal
            open={formModalState.open}
            item={formModalState.item}
            mode={formModalState.mode}
            columns={fields}
            formSections={formSections}
            formModal={formModal}
            onClose={() => setFormModalState({ open: false, item: null, mode: 'create' })}
            onSubmit={handleFormSubmit}
            endpoints={endpoints}
          />
        )}
      </div>

      {/* ActionBar - rychlé akce */}
      {contextActions.length > 0 && (
        <ActionBarKanban
          selectedItem={selectedCard}
          actions={contextActions}
        />
      )}
    </div>
  );
};