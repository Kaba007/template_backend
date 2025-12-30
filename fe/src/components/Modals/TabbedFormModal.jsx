// TabbedFormModal.jsx - Generic Modal with configurable tabs
import React, { useState, useEffect } from 'react';
import { Modal, ModalHeader, ModalBody, Tabs, TabItem, Button } from 'flowbite-react';
import { HiDocumentText, HiChatAlt, HiLightningBolt, HiClock } from 'react-icons/hi';
import { useSearchParams } from 'react-router-dom';
import { FormModal } from './FormModal';
import { NotesPanel } from '../Notes/NotesPanel';
import { ActivityPanel } from '../Activity/ActivityPanel';
import { DynamicForm } from '../Forms/DynamicForm';
import api from '../../api/client';
import { useToast } from '../../contexts/ToastContext';

/**
 * TabbedFormModal - Generic modal with configurable tabs
 *
 * Props:
 * - All FormModal props (open, mode, item, columns, formSections, endpoints, onClose, onSubmit, etc.)
 * - entityType: Entity type for tabs (e.g., 'deal', 'lead', 'company')
 * - tabs: Array of tab configurations (optional, see example below)
 * - enableNotes: (DEPRECATED - use tabs config) Show Notes tab (default: true)
 * - enableActivities: (DEPRECATED - use tabs config) Show Activities tab (default: true)
 *
 * Tab Configuration Example:
 * tabs: [
 *   {
 *     key: 'form',
 *     label: 'Detail',
 *     icon: HiDocumentText,
 *     type: 'form', // Built-in type for the main form
 *     alwaysShow: true, // Show even in create mode
 *   },
 *   {
 *     key: 'notes',
 *     label: 'Poznámky',
 *     icon: HiChatAlt,
 *     component: NotesPanel,
 *     requiresId: true, // Only show when record has been saved
 *   },
 *   {
 *     key: 'activities',
 *     label: 'Aktivity',
 *     icon: HiLightningBolt,
 *     component: ActivityPanel,
 *     requiresId: true,
 *   },
 *   {
 *     key: 'timeline',
 *     label: 'Historie',
 *     icon: HiClock,
 *     component: TimelinePanel,
 *     requiresId: true,
 *   },
 * ]
 */
export const TabbedFormModal = ({
  open,
  mode,
  item,
  columns,
  formSections,
  endpoints,
  onClose,
  onSubmit,
  formModalConfig,
  entityType = 'deal',
  tabs, // New configurable tabs
  // DEPRECATED: Kept for backward compatibility
  enableNotes = true,
  enableActivities = true,
  ...otherProps
}) => {
  const [activeTab, setActiveTab] = useState(0);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const isEdit = mode === 'edit';
  const isEditing = isEdit && item && item.id;

  // Build tabs configuration - support both new tabs array and old enableNotes/enableActivities props
  const tabsConfig = React.useMemo(() => {
    // If tabs are explicitly provided, use them
    if (tabs && Array.isArray(tabs) && tabs.length > 0) {
      return tabs;
    }

    // Otherwise, build from legacy props for backward compatibility
    const legacyTabs = [
      {
        key: 'form',
        label: 'Detail',
        icon: HiDocumentText,
        type: 'form',
        alwaysShow: true,
      },
    ];

    if (enableNotes) {
      legacyTabs.push({
        key: 'notes',
        label: 'Poznámky',
        icon: HiChatAlt,
        component: NotesPanel,
        requiresId: true,
      });
    }

    if (enableActivities) {
      legacyTabs.push({
        key: 'activities',
        label: 'Aktivity',
        icon: HiLightningBolt,
        component: ActivityPanel,
        requiresId: true,
      });
    }

    return legacyTabs;
  }, [tabs, enableNotes, enableActivities]);

  // Filter tabs based on whether we have an ID (create vs edit mode)
  const visibleTabs = React.useMemo(() => {
    return tabsConfig.filter(tab => {
      // Always show tabs with alwaysShow flag
      if (tab.alwaysShow) return true;
      // Only show tabs with requiresId when we have an item ID
      if (tab.requiresId) return isEditing;
      // Show all other tabs
      return true;
    });
  }, [tabsConfig, isEditing]);

  // Check if we should show tabs at all (more than just the form tab)
  const showTabs = visibleTabs.length > 1;

  // Předvyplnit data při otevření modálu - only when modal transitions to open
  useEffect(() => {
    if (!open) return;

    if (isEdit && item) {
      setFormData(item);
    } else {
      const emptyData = {};
      columns.forEach(col => {
        if (col.defaultValue !== undefined) {
          emptyData[col.key] = col.defaultValue;
        }
      });
      searchParams.forEach((value, key) => {
        const column = columns.find(col => col.key === key);
        if (column) {
          switch (column.type) {
            case 'number':
            case 'currency':
            case 'percentage':
              emptyData[key] = parseFloat(value) || value;
              break;
            case 'boolean':
              emptyData[key] = value === 'true' || value === '1';
              break;
            default:
              emptyData[key] = value;
          }
        }
      });
      setFormData(emptyData);
    }
    setError(null);
    // Only re-run when modal opens, mode changes, or item ID changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, item?.id]);

  const handleSubmit = async (data) => {
    setLoading(true);
    setError(null);

    try {
      if (isEdit && item && item.id) {
        await api.put(`${endpoints.update}/${item.id}`, data);
        showToast('success', 'Záznam byl úspěšně upraven');
      } else {
        await api.post(endpoints.create, data);
        showToast('success', 'Záznam byl úspěšně vytvořen');
      }
      onSubmit?.(data);
      onClose();
    } catch (err) {
      console.error('Form submit error:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Chyba při ukládání';
      setError(errorMsg);
      showToast('error', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (!showTabs) {
    // For create mode or when tabs are disabled, just show the regular FormModal
    return (
      <FormModal
        open={open}
        mode={mode}
        item={item}
        columns={columns}
        formSections={formSections}
        endpoints={endpoints}
        onClose={onClose}
        onSubmit={onSubmit}
        formModalConfig={formModalConfig}
        {...otherProps}
      />
    );
  }

  // Render tab content based on configuration
  const renderTabContent = (tab) => {
    // Handle built-in form type
    if (tab.type === 'form') {
      return (
        <div className="py-4">
          <DynamicForm
            formData={formData}
            setFormData={setFormData}
            columns={columns}
            formSections={formSections}
            formModalConfig={formModalConfig}
            onSubmit={handleSubmit}
            onCancel={onClose}
            loading={loading}
            error={error}
            mode={mode}
          />
        </div>
      );
    }

    // Handle custom component tabs
    if (tab.component) {
      const TabComponent = tab.component;
      return (
        <div className="py-4">
          <TabComponent
            entityType={entityType}
            entityId={item?.id}
            item={item}
            {...(tab.props || {})}
          />
        </div>
      );
    }

    // Fallback for unknown tab types
    return (
      <div className="py-4 text-center text-gray-500">
        Tab type not supported
      </div>
    );
  };

  // For edit mode with tabs
  return (
    <Modal show={open} onClose={onClose} size="4xl">
      <ModalHeader>
        {mode === 'edit' ? 'Upravit' : 'Vytvořit'} {item?.deal_number || item?.title || 'Záznam'}
      </ModalHeader>
      <ModalBody>
        <Tabs
          aria-label="Entity tabs"
          variant="underline"
          onActiveTabChange={(tab) => setActiveTab(tab)}
        >
          {visibleTabs.map((tab, index) => (
            <TabItem
              key={tab.key}
              active={index === 0}
              title={tab.label}
              icon={tab.icon}
            >
              {renderTabContent(tab)}
            </TabItem>
          ))}
        </Tabs>
      </ModalBody>
    </Modal>
  );
};
