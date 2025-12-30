// TimelineView.jsx - Main timeline container (follows KanbanBoard pattern)
import React, { useState } from 'react';
import { exportToCSV, exportToExcel } from '../../utils/exportUtils';
import { DeleteModal } from '../Modals/DeleteModal';
import { FormModal } from '../Modals/FormModal';
import { TabbedFormModal } from '../Modals/TabbedFormModal';
import { SharedToolbar, SharedFilters } from '../Shared';
import { TimelineCanvas } from './TimelineCanvas';
import { useTimeline } from './useTimeline';
import { useTimelineLayout } from './useTimelineLayout';
import { useTimelineDrag } from './useTimelineDrag';
import { useToast } from '../../contexts/ToastContext';

export const TimelineView = ({ config }) => {
  const {
    title = 'Timeline',
    data = [],
    fields = [],
    columns = [],
    formSections = [],
    formModal = {},
    endpoints = {},
    actions = {},
    filters = [],
    onDataChange,
  } = config;

  const { showToast } = useToast();

  // Timeline logic hook
  const { data: timelineData, loading, updateDealDates, refreshData } = useTimeline(
    data,
    config,
    onDataChange
  );

  // Layout calculations
  const {
    dateRange,
    getDurationBarStyle,
    getEffectiveDates,
    monthHeaders,
    weekHeaders,
    totalWidth,
  } = useTimelineLayout(timelineData, config);

  // Drag-and-drop logic
  const { draggingDealId, handleDragStart, handleDrag, handleDragEnd } = useTimelineDrag(
    config,
    updateDealDates,
    getEffectiveDates
  );

  // UI state
  const [showFilters, setShowFilters] = useState(false);
  const [formModalState, setFormModalState] = useState({ open: false, item: null, mode: 'create' });
  const [deleteModalState, setDeleteModalState] = useState({ open: false, item: null });

  // Handlers
  const handleDealClick = (deal) => {
    setFormModalState({ open: true, item: deal, mode: 'edit' });
  };

  const handleCreate = () => {
    setFormModalState({ open: true, item: null, mode: 'create' });
  };

  const handleRefresh = async () => {
    await refreshData();
    showToast('success', 'Data obnovena');
  };

  const handleExport = (format) => {
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `deals_timeline_${timestamp}`;

    if (format === 'csv') {
      exportToCSV(timelineData, columns, `${filename}.csv`);
    } else {
      exportToExcel(timelineData, columns, `${filename}.xlsx`);
    }

    showToast('success', `Export ${format.toUpperCase()} dokončen`);
  };

  const handleFormSubmit = async () => {
    setFormModalState({ open: false, item: null, mode: 'create' });
    await refreshData();
  };

  const handleFormCancel = () => {
    setFormModalState({ open: false, item: null, mode: 'create' });
  };

  const handleDelete = async () => {
    // Delete handled by DeleteModal
    setDeleteModalState({ open: false, item: null });
    await refreshData();
  };

  return (
    <div className="timeline-view">
      {/* Toolbar */}
      <SharedToolbar
        title={title}
        itemCount={timelineData.length}
        onRefresh={handleRefresh}
        onCreate={handleCreate}
        onExport={handleExport}
        onToggleFilters={() => setShowFilters(!showFilters)}
        showFilters={showFilters}
        actions={actions}
        viewType="timeline"
      />

      {/* Filters */}
      {filters.length > 0 && (
        <SharedFilters filters={filters} show={showFilters} />
      )}

      {/* Timeline Canvas */}
      <TimelineCanvas
        deals={timelineData}
        config={config}
        getDurationBarStyle={getDurationBarStyle}
        monthHeaders={monthHeaders}
        weekHeaders={weekHeaders}
        totalWidth={totalWidth}
        loading={loading}
        onDealClick={handleDealClick}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        draggingDealId={draggingDealId}
      />

      {/* Form Modal / Tabbed Form Modal */}
      {config.modalConfig?.useTabbedModal ? (
        <TabbedFormModal
          open={formModalState.open}
          mode={formModalState.mode}
          item={formModalState.item}
          columns={fields}
          formSections={formSections}
          formModalConfig={config.formModal}
          endpoints={endpoints}
          onSubmit={handleFormSubmit}
          onClose={handleFormCancel}
          entityType={config.modalConfig?.entityType || 'deal'}
          tabs={config.modalConfig?.tabs}
          enableNotes={config.modalConfig?.enableNotes !== false}
          enableActivities={config.modalConfig?.enableActivities !== false}
        />
      ) : (
        <FormModal
          open={formModalState.open}
          mode={formModalState.mode}
          item={formModalState.item}
          columns={fields}
          formSections={formSections}
          endpoints={endpoints}
          onSubmit={handleFormSubmit}
          onClose={handleFormCancel}
        />
      )}

      {/* Delete Modal */}
      <DeleteModal
        open={deleteModalState.open}
        item={deleteModalState.item}
        endpoint={endpoints.delete}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModalState({ open: false, item: null })}
      />
    </div>
  );
};
