// src/components/Templates/CategoryManager.jsx
import { useState } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter, Button, Label, TextInput, Textarea, Card } from 'flowbite-react';
import { HiPlus, HiPencil, HiTrash, HiX } from 'react-icons/hi';
import { useCategories } from '../../hooks/useCategories';

export const CategoryManager = ({ open, onClose, onSave }) => {
  const { categories, createCategory, updateCategory, deleteCategory } = useCategories();
  
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    icon: '',
    sort_order: 0,
  });

  const handleOpenForm = (category = null) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name,
        slug: category.slug,
        description: category.description || '',
        icon: category.icon || '',
        sort_order: category.sort_order || 0,
      });
    } else {
      setEditingCategory(null);
      setFormData({
        name: '',
        slug: '',
        description: '',
        icon: '',
        sort_order: 0,
      });
    }
    setFormOpen(true);
  };

  const handleSaveCategory = async () => {
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, formData);
      } else {
        await createCategory(formData);
      }
      setFormOpen(false);
      onSave?.();
    } catch (error) {
      alert('Chyba při ukládání kategorie');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!confirm('Opravdu chcete smazat tuto kategorii?')) return;
    
    try {
      await deleteCategory(id);
      onSave?.();
    } catch (error) {
      alert('Chyba při mazání kategorie. Možná obsahuje šablony.');
    }
  };

  // Auto-generate slug z názvu
  const handleNameChange = (name) => {
    setFormData({
      ...formData,
      name,
      slug: name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, ''),
    });
  };

  return (
    <>
      <Modal show={open} onClose={onClose} size="4xl">
        <ModalHeader>Správa kategorií</ModalHeader>

        <ModalBody>
          <div className="mb-4">
            <Button color="blue" onClick={() => handleOpenForm()}>
              <HiPlus className="mr-2 h-5 w-5" />
              Nová kategorie
            </Button>
          </div>

          <div className="space-y-3">
            {categories.length === 0 ? (
              <Card>
                <div className="text-center py-8 text-gray-500">
                  Zatím žádné kategorie
                </div>
              </Card>
            ) : (
              categories.map((category) => (
                <Card key={category.id}>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        {category.icon && (
                          <span className="text-2xl">{category.icon}</span>
                        )}
                        <div>
                          <h4 className="font-semibold">{category.name}</h4>
                          <p className="text-sm text-gray-500">
                            slug: {category.slug}
                          </p>
                          {category.description && (
                            <p className="text-sm text-gray-600 mt-1">
                              {category.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500">
                        {category.template_count || 0} šablon
                      </span>
                      <Button
                        size="xs"
                        color="blue"
                        onClick={() => handleOpenForm(category)}
                      >
                        <HiPencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="xs"
                        color="failure"
                        onClick={() => handleDeleteCategory(category.id)}
                      >
                        <HiTrash className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </ModalBody>

        <ModalFooter>
          <Button color="gray" onClick={onClose}>
            Zavřít
          </Button>
        </ModalFooter>
      </Modal>

      {/* Form modal */}
      <Modal show={formOpen} onClose={() => setFormOpen(false)}>
        <ModalHeader>
          {editingCategory ? 'Upravit kategorii' : 'Nová kategorie'}
        </ModalHeader>

        <ModalBody>
          <div className="space-y-4">
            <div>
              <Label>Název *</Label>
              <TextInput
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="např. Faktury"
              />
            </div>

            <div>
              <Label>Slug *</Label>
              <TextInput
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                placeholder="faktury"
              />
              <p className="text-xs text-gray-500 mt-1">
                Automaticky generováno z názvu
              </p>
            </div>

            <div>
              <Label>Popis</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>

            <div>
              <Label>Ikona (emoji)</Label>
              <TextInput
                value={formData.icon}
                onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                placeholder="📄"
              />
            </div>

            <div>
              <Label>Pořadí</Label>
              <TextInput
                type="number"
                value={formData.sort_order}
                onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) })}
              />
            </div>
          </div>
        </ModalBody>

        <ModalFooter>
          <Button color="gray" onClick={() => setFormOpen(false)}>
            <HiX className="mr-2" />
            Zrušit
          </Button>
          <Button color="blue" onClick={handleSaveCategory}>
            Uložit
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
};