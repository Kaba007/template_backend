// fe/src/components/Dashboard/QuickLinksSection.jsx
import { useState, useEffect } from 'react';
import { Card, Button, Modal, ModalHeader, ModalBody, ModalFooter, Label, Select, Spinner } from 'flowbite-react';
import {
  HiPlus, HiPencil, HiTrash, HiMenu,
  HiLink, HiStar, HiFolder, HiChartBar, HiDocument, HiUser
} from 'react-icons/hi';
import { useNavigate } from 'react-router-dom';
import { useQuickLinks } from '../../hooks/useQuickLinks';
import { useSavedFilters } from '../../hooks/useSavedFilters';
import { useToast } from '../../contexts/ToastContext';
import api from '../../api/client';

export const QuickLinksSection = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data: links, loading, createQuickLink, updateQuickLink, deleteQuickLink, refetch } = useQuickLinks();
  const { data: savedFilters, loading: filtersLoading } = useSavedFilters(null, true);

  const [showModal, setShowModal] = useState(false);
  const [editingLink, setEditingLink] = useState(null);
  const [draggedItem, setDraggedItem] = useState(null);
  const [formData, setFormData] = useState({
    saved_filter_id: '',
    icon: 'link',
  });

  // Icon mapping
  const getIcon = (iconName) => {
    const icons = {
      link: HiLink,
      star: HiStar,
      folder: HiFolder,
      chart: HiChartBar,
      document: HiDocument,
      user: HiUser,
    };
    return icons[iconName] || HiLink;
  };


  const iconOptions = [
    { value: 'link', label: 'Odkaz', Icon: HiLink },
    { value: 'star', label: 'Hvězda', Icon: HiStar },
    { value: 'folder', label: 'Složka', Icon: HiFolder },
    { value: 'chart', label: 'Graf', Icon: HiChartBar },
    { value: 'document', label: 'Dokument', Icon: HiDocument },
    { value: 'user', label: 'Uživatel', Icon: HiUser },
  ];

  const handleOpenModal = (link = null) => {
    if (link) {
      setEditingLink(link);
      setFormData({
        saved_filter_id: link.saved_filter_id || '',
        icon: link.icon || 'link',
      });
    } else {
      setEditingLink(null);
      setFormData({
        saved_filter_id: '',
        icon: 'link',
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingLink(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.saved_filter_id) {
      showToast('warning', 'Vyberte uložený filtr');
      return;
    }

    try {
      const dataToSubmit = {
        saved_filter_id: parseInt(formData.saved_filter_id),
        icon: formData.icon,
      };

      if (editingLink) {
        await updateQuickLink(editingLink.id, dataToSubmit);
        showToast('success', 'Odkaz byl aktualizován');
      } else {
        await createQuickLink(dataToSubmit);
        showToast('success', 'Odkaz byl vytvořen');
      }
      handleCloseModal();
    } catch (error) {
      showToast('error', 'Chyba při ukládání odkazu');
      console.error('Error saving quick link:', error);
    }
  };

  const handleDelete = async (linkId) => {
    if (window.confirm('Opravdu chcete smazat tento odkaz?')) {
      try {
        await deleteQuickLink(linkId);
        showToast('success', 'Odkaz byl smazán');
      } catch (error) {
        showToast('error', 'Chyba při mazání odkazu');
      }
    }
  };

  const handleLinkClick = (link) => {
    // Find the saved filter
    const savedFilter = savedFilters.find(f => f.id === link.saved_filter_id);

    if (!savedFilter) {
      showToast('error', 'Uložený filtr nebyl nalezen');
      return;
    }

    // Navigate to the appropriate entity page
    const entityPath = savedFilter.entity_type.toLowerCase();
    const filterConfig = savedFilter.filter_config || savedFilter.filters || {};

    // Build query params from filter config
    const queryParams = new URLSearchParams(filterConfig);

    navigate(`/${entityPath}s?${queryParams.toString()}`);
  };

  // Drag and drop handlers
  const handleDragStart = (e, link) => {
    setDraggedItem(link);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e, targetLink) => {
    e.preventDefault();

    if (!draggedItem || draggedItem.id === targetLink.id) {
      setDraggedItem(null);
      return;
    }

    const draggedIndex = links.findIndex(l => l.id === draggedItem.id);
    const targetIndex = links.findIndex(l => l.id === targetLink.id);

    // Create new order
    const newOrder = [...links];
    newOrder.splice(draggedIndex, 1);
    newOrder.splice(targetIndex, 0, draggedItem);

    // Update sort_order for all items
    const reorderedLinks = newOrder.map((link, index) => ({
      id: link.id,
      sort_order: index,
    }));

    try {
      await api.post('/api/v1/quick-links/reorder', { links: reorderedLinks });
      await refetch();
      showToast('success', 'Pořadí bylo změněno');
    } catch (error) {
      showToast('error', 'Chyba při změně pořadí');
      console.error('Reorder error:', error);
    }

    setDraggedItem(null);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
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
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Rychlé odkazy
          </h3>
          <Button size="sm" color="blue" onClick={() => handleOpenModal()}>
            <HiPlus className="mr-2 h-4 w-4" />
            Přidat odkaz
          </Button>
        </div>

        {links.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
              Zatím nemáte žádné rychlé odkazy
            </p>
            <Button size="sm" color="blue" onClick={() => handleOpenModal()}>
              <HiPlus className="mr-2 h-4 w-4" />
              Vytvořit odkaz
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {links.map((link) => {
              const Icon = getIcon(link.icon);
              const savedFilter = savedFilters.find(f => f.id === link.saved_filter_id);
              const linkTitle = savedFilter?.name || 'Neznámý filtr';

              return (
                <div
                  key={link.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, link)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, link)}
                  onDragEnd={handleDragEnd}
                  className={`group relative flex flex-col items-center gap-2 p-4 rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 hover:from-blue-50 hover:to-blue-100 dark:hover:from-blue-900 dark:hover:to-blue-800 cursor-pointer transition-all shadow-sm hover:shadow-md ${
                    draggedItem?.id === link.id ? 'opacity-50' : ''
                  }`}
                  onClick={() => handleLinkClick(link)}
                >
                  <HiMenu className="absolute top-2 left-2 h-3 w-3 text-gray-400 cursor-move opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div className="p-3 bg-blue-600 dark:bg-blue-500 rounded-full">
                    <Icon className="h-6 w-6 text-white" />
                  </div>

                  <span className="text-sm font-medium text-gray-900 dark:text-white text-center line-clamp-2">
                    {linkTitle}
                  </span>

                  {/* Edit/Delete buttons on hover */}
                  <div className="absolute top-2 right-2 hidden group-hover:flex gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenModal(link);
                      }}
                      className="p-1 bg-blue-600 text-white rounded hover:bg-blue-700 shadow-sm"
                    >
                      <HiPencil className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(link.id);
                      }}
                      className="p-1 bg-red-600 text-white rounded hover:bg-red-700 shadow-sm"
                    >
                      <HiTrash className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Add/Edit Modal */}
      <Modal show={showModal} onClose={handleCloseModal} size="md">
        <ModalHeader>
          {editingLink ? 'Upravit rychlý odkaz' : 'Nový rychlý odkaz'}
        </ModalHeader>
        <ModalBody>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="saved_filter_id" value="Vyberte uložený filtr *" />
              <Select
                id="saved_filter_id"
                value={formData.saved_filter_id}
                onChange={(e) => setFormData({ ...formData, saved_filter_id: e.target.value })}
                required
                disabled={filtersLoading}
              >
                <option value="">-- Vyberte filtr --</option>
                {savedFilters.map((filter) => (
                  <option key={filter.id} value={filter.id}>
                    {filter.name} ({filter.entity_type.toUpperCase()})
                  </option>
                ))}
              </Select>
              {savedFilters.length === 0 && !filtersLoading && (
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                  Nemáte žádné uložené filtry. Nejprve si uložte filtr v tabulkovém zobrazení.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="icon" value="Ikona" />
              <Select
                id="icon"
                value={formData.icon}
                onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
              >
                {iconOptions.map((icon) => (
                  <option key={icon.value} value={icon.value}>
                    {icon.label}
                  </option>
                ))}
              </Select>
            </div>
          </form>
        </ModalBody>
        <ModalFooter>
          <Button onClick={handleSubmit} color="blue">
            {editingLink ? 'Uložit změny' : 'Vytvořit odkaz'}
          </Button>
          <Button color="gray" onClick={handleCloseModal}>
            Zrušit
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
};
