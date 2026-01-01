// fe/src/components/Dashboard/SavedFiltersManager.jsx
import { useState } from 'react';
import { Card, Button, Modal, ModalHeader, ModalBody, ModalFooter, TextInput, Label, Select, Badge, Spinner, ToggleSwitch } from 'flowbite-react';
import { HiPlus, HiPencil, HiTrash, HiFilter, HiCheck } from 'react-icons/hi';
import { useSavedFilters } from '../../hooks/useSavedFilters';
import { useToast } from '../../contexts/ToastContext';

/**
 * Saved Filters Manager Component
 * Allows users to create, edit, delete, and apply saved filters
 */
export const SavedFiltersManager = ({ entityType = null, onApplyFilter }) => {
  const { showToast } = useToast();
  const { data: filters, loading, createFilter, updateFilter, deleteFilter } = useSavedFilters(entityType, true);

  const [showModal, setShowModal] = useState(false);
  const [editingFilter, setEditingFilter] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    entity_type: entityType || 'LEAD',
    filters: {},
    is_public: false,
  });

  const entityTypes = [
    { value: 'LEAD', label: 'Leady' },
    { value: 'DEAL', label: 'Dealy' },
    { value: 'INVOICE', label: 'Faktury' },
    { value: 'COMPANY', label: 'Firmy' },
    { value: 'CONTACT', label: 'Kontakty' },
  ];

  const handleOpenModal = (filter = null) => {
    if (filter) {
      setEditingFilter(filter);
      setFormData({
        name: filter.name,
        entity_type: filter.entity_type,
        filters: filter.filters || {},
        is_public: filter.is_public || false,
      });
    } else {
      setEditingFilter(null);
      setFormData({
        name: '',
        entity_type: entityType || 'LEAD',
        filters: {},
        is_public: false,
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingFilter(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Convert entity_type to lowercase for API
      const dataToSubmit = {
        ...formData,
        entity_type: formData.entity_type?.toLowerCase(),
      };

      if (editingFilter) {
        await updateFilter(editingFilter.id, dataToSubmit);
        showToast('success', 'Filtr byl aktualizován');
      } else {
        await createFilter(dataToSubmit);
        showToast('success', 'Filtr byl vytvořen');
      }
      handleCloseModal();
    } catch (error) {
      showToast('error', 'Chyba při ukládání filtru');
    }
  };

  const handleDelete = async (filterId) => {
    if (window.confirm('Opravdu chcete smazat tento filtr?')) {
      try {
        await deleteFilter(filterId);
        showToast('success', 'Filtr byl smazán');
      } catch (error) {
        showToast('error', 'Chyba při mazání filtru');
      }
    }
  };

  const handleApply = (filter) => {
    if (onApplyFilter) {
      onApplyFilter(filter);
      showToast('success', `Filtr "${filter.name}" byl aplikován`);
    }
  };

  if (loading) {
    return (
      <Card>
        <div className="flex items-center justify-center py-8">
          <Spinner size="lg" />
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <HiFilter className="h-5 w-5" />
            Uložené filtry
          </h3>
          <Button size="xs" color="blue" onClick={() => handleOpenModal()}>
            <HiPlus className="mr-2 h-4 w-4" />
            Nový filtr
          </Button>
        </div>

        {filters.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
              Zatím nemáte žádné uložené filtry
            </p>
            <Button size="sm" color="blue" onClick={() => handleOpenModal()}>
              <HiPlus className="mr-2 h-4 w-4" />
              Vytvořit filtr
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {filters.map((filter) => (
              <div
                key={filter.id}
                className="group p-3 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        {filter.name}
                      </h4>
                      {filter.is_public && (
                        <Badge color="green" size="xs">
                          Veřejný
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {entityTypes.find(t => t.value === filter.entity_type)?.label || filter.entity_type}
                    </p>
                    {Object.keys(filter.filters || {}).length > 0 && (
                      <p className="text-xs text-gray-400 mt-1">
                        {Object.keys(filter.filters).length} filtrů
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {onApplyFilter && (
                      <Button
                        size="xs"
                        color="blue"
                        onClick={() => handleApply(filter)}
                      >
                        <HiCheck className="h-3 w-3" />
                      </Button>
                    )}
                    <button
                      onClick={() => handleOpenModal(filter)}
                      className="p-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <HiPencil className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => handleDelete(filter.id)}
                      className="p-1.5 bg-red-600 text-white rounded hover:bg-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <HiTrash className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Add/Edit Modal */}
      <Modal show={showModal} onClose={handleCloseModal} size="md">
        <ModalHeader>
          {editingFilter ? 'Upravit filtr' : 'Nový filtr'}
        </ModalHeader>
        <ModalBody>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name" value="Název filtru *" />
              <TextInput
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="např. Aktivní leady tento měsíc"
                required
              />
            </div>

            {!entityType && (
              <div>
                <Label htmlFor="entity_type" value="Typ entity" />
                <Select
                  id="entity_type"
                  value={formData.entity_type}
                  onChange={(e) => setFormData({ ...formData, entity_type: e.target.value })}
                >
                  {entityTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div>
              <Label htmlFor="filters" value="Filtry (JSON)" />
              <textarea
                id="filters"
                className="w-full p-2 text-sm border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                rows="4"
                value={JSON.stringify(formData.filters, null, 2)}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    setFormData({ ...formData, filters: parsed });
                  } catch (err) {
                    // Invalid JSON, don't update
                  }
                }}
                placeholder='{"status": "active", "assigned_to": "me"}'
              />
              <p className="mt-1 text-xs text-gray-500">
                Formát: JSON objekt s filtry
              </p>
            </div>

            <div className="flex items-center gap-2">
              <ToggleSwitch
                id="is_public"
                checked={formData.is_public}
                onChange={(checked) => setFormData({ ...formData, is_public: checked })}
              />
              <Label htmlFor="is_public" value="Veřejný filtr (viditelný pro všechny)" />
            </div>
          </form>
        </ModalBody>
        <ModalFooter>
          <Button onClick={handleSubmit} color="blue">
            {editingFilter ? 'Uložit změny' : 'Vytvořit filtr'}
          </Button>
          <Button color="gray" onClick={handleCloseModal}>
            Zrušit
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
};
