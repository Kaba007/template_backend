// src/pages/DocumentTemplatesPage.jsx
import { useState, useEffect } from 'react';
import { Button, Card, Modal, ModalHeader, ModalBody, ModalFooter, Label, TextInput, Textarea, Select, Badge, Tabs, TabItem, Alert, Spinner } from 'flowbite-react';
import { HiDocument, HiPlus, HiPencil, HiTrash, HiEye, HiDownload, HiDuplicate, HiInformationCircle } from 'react-icons/hi';
import api from '../api/client';
import { useTemplates } from '../hooks/useTemplates';
import { useCategories } from '../hooks/useCategories';

export const DocumentTemplatesPage = () => {
  const { templates, loading, fetchTemplates } = useTemplates();
  const { categories } = useCategories();

  // Modals
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Current template
  const [currentTemplate, setCurrentTemplate] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form data
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category_id: null,
    template_json: { components: [] },
    page_settings: {
      size: 'A4',
      orientation: 'portrait',
      margins: { top: 20, right: 20, bottom: 20, left: 20 }
    },
    styles: {
      primaryColor: '#2563eb',
      fontFamily: 'Arial',
      fontSize: 12
    }
  });

  // Component being edited
  const [editingComponent, setEditingComponent] = useState(null);
  const [componentForm, setComponentForm] = useState({});

  // Preview
  const [previewHtml, setPreviewHtml] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Create new template
  const handleCreate = () => {
    setIsEditing(false);
    setCurrentTemplate(null);
    setFormData({
      name: '',
      description: '',
      category_id: categories[0]?.id || null,
      template_json: { components: [] },
      page_settings: {
        size: 'A4',
        orientation: 'portrait',
        margins: { top: 20, right: 20, bottom: 20, left: 20 }
      },
      styles: {
        primaryColor: '#2563eb',
        fontFamily: 'Arial',
        fontSize: 12
      }
    });
    setEditorOpen(true);
  };

  // Edit existing template
  const handleEdit = (template) => {
    setIsEditing(true);
    setCurrentTemplate(template);
    setFormData({
      name: template.name,
      description: template.description || '',
      category_id: template.category_id,
      template_json: template.template_json || { components: [] },
      page_settings: template.page_settings || {
        size: 'A4',
        orientation: 'portrait',
        margins: { top: 20, right: 20, bottom: 20, left: 20 }
      },
      styles: template.styles || {
        primaryColor: '#2563eb',
        fontFamily: 'Arial',
        fontSize: 12
      }
    });
    setEditorOpen(true);
  };

  // Save template
  const handleSave = async () => {
    try {
      if (isEditing && currentTemplate) {
        await api.put(`/api/v1/document-management/templates/${currentTemplate.id}`, formData);
      } else {
        await api.post('/api/v1/document-management/templates', formData);
      }
      await fetchTemplates();
      setEditorOpen(false);
    } catch (err) {
      alert('Chyba při ukládání: ' + (err.response?.data?.detail || err.message));
    }
  };

  // Delete template
  const handleDelete = async () => {
    try {
      await api.delete(`/api/v1/document-management/templates/${currentTemplate.id}`);
      await fetchTemplates();
      setDeleteConfirmOpen(false);
      setCurrentTemplate(null);
    } catch (err) {
      alert('Chyba při mazání: ' + (err.response?.data?.detail || err.message));
    }
  };

  // Duplicate template
  const handleDuplicate = async (template) => {
    try {
      await api.post(`/api/v1/document-management/templates/${template.id}/duplicate`, {
        new_name: `${template.name} (kopie)`
      });
      await fetchTemplates();
    } catch (err) {
      alert('Chyba při duplikaci: ' + (err.response?.data?.detail || err.message));
    }
  };

  // Preview template
  const handlePreview = async (template) => {
    setCurrentTemplate(template);
    setPreviewOpen(true);
    setPreviewLoading(true);
    try {
      const response = await api.post(
        `/api/v1/document-management/templates/${template.id}/preview`,
        { output_format: 'html' }
      );
      setPreviewHtml(response.data.html);
    } catch (err) {
      alert('Chyba při načítání náhledu: ' + (err.response?.data?.detail || err.message));
    } finally {
      setPreviewLoading(false);
    }
  };

  // Download PDF
  const handleDownloadPDF = async (template) => {
    try {
      const response = await api.post(
        `/api/v1/document-management/templates/${template.id}/preview`,
        { output_format: 'pdf' }
      );

      // Decode base64 and download
      const byteCharacters = atob(response.data.pdf_base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${template.name}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Chyba při stahování PDF: ' + (err.response?.data?.detail || err.message));
    }
  };

  // Add component
  const handleAddComponent = (type) => {
    const newComponent = {
      id: `comp-${Date.now()}`,
      type: type,
      props: getDefaultProps(type),
      position: { x: 0, y: 0 },
      size: { width: 100, height: 50 }
    };

    setFormData({
      ...formData,
      template_json: {
        ...formData.template_json,
        components: [...formData.template_json.components, newComponent]
      }
    });

    setEditingComponent(newComponent);
    setComponentForm(newComponent.props);
  };

  // Update component
  const handleUpdateComponent = () => {
    if (!editingComponent) return;

    const updatedComponents = formData.template_json.components.map(comp =>
      comp.id === editingComponent.id
        ? { ...comp, props: componentForm }
        : comp
    );

    setFormData({
      ...formData,
      template_json: {
        ...formData.template_json,
        components: updatedComponents
      }
    });

    setEditingComponent(null);
    setComponentForm({});
  };

  // Delete component
  const handleDeleteComponent = (componentId) => {
    setFormData({
      ...formData,
      template_json: {
        ...formData.template_json,
        components: formData.template_json.components.filter(c => c.id !== componentId)
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Šablony dokumentů
        </h1>
        <Button color="blue" onClick={handleCreate}>
          <HiPlus className="mr-2 h-5 w-5" />
          Nová šablona
        </Button>
      </div>

      {/* Templates List */}
      <Card>
        {loading ? (
          <div className="text-center py-12">
            <Spinner size="xl" />
            <p className="mt-4 text-gray-500">Načítání šablon...</p>
          </div>
        ) : templates.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <HiDocument className="mx-auto h-12 w-12 mb-4 text-gray-400" />
            <p>Zatím nemáte žádné šablony</p>
            <p className="text-sm mt-2">Klikněte na "Nová šablona" pro vytvoření</p>
          </div>
        ) : (
          <div className="space-y-3">
            {templates.map((template) => {
              const category = categories.find(c => c.id === template.category_id);
              const componentCount = template.template_json?.components?.length || 0;

              return (
                <div
                  key={template.id}
                  className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold">{template.name}</h3>
                        <Badge color="purple">{category?.name || 'Bez kategorie'}</Badge>
                        <Badge color="success">v{template.version}</Badge>
                        {template.is_default && <Badge color="warning">Výchozí</Badge>}
                        {!template.is_active && <Badge color="gray">Neaktivní</Badge>}
                      </div>
                      {template.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          {template.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span>{componentCount} komponent</span>
                        <span>•</span>
                        <span>{template.page_settings?.size || 'A4'}</span>
                        <span>•</span>
                        <span>
                          Aktualizováno: {new Date(template.updated_at).toLocaleDateString('cs-CZ')}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button size="xs" color="light" onClick={() => handlePreview(template)}>
                        <HiEye className="h-4 w-4" />
                      </Button>
                      <Button size="xs" color="light" onClick={() => handleDownloadPDF(template)}>
                        <HiDownload className="h-4 w-4" />
                      </Button>
                      <Button size="xs" color="light" onClick={() => handleDuplicate(template)}>
                        <HiDuplicate className="h-4 w-4" />
                      </Button>
                      <Button size="xs" color="blue" onClick={() => handleEdit(template)}>
                        <HiPencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="xs"
                        color="failure"
                        onClick={() => {
                          setCurrentTemplate(template);
                          setDeleteConfirmOpen(true);
                        }}
                      >
                        <HiTrash className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Editor Modal */}
      <Modal show={editorOpen} onClose={() => setEditorOpen(false)} size="7xl">
        <ModalHeader>
          {isEditing ? 'Upravit šablonu' : 'Nová šablona'}
        </ModalHeader>
        <ModalBody>
          <Tabs>
            <TabItem active title="Základní" icon={HiDocument}>
              <div className="space-y-4">
                <div>
                  <Label>Název šablony *</Label>
                  <TextInput
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="např. Faktura - Standard"
                    required
                  />
                </div>

                <div>
                  <Label>Kategorie *</Label>
                  <Select
                    value={formData.category_id || ''}
                    onChange={(e) => setFormData({ ...formData, category_id: parseInt(e.target.value) })}
                    required
                  >
                    <option value="">Vyberte kategorii</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </Select>
                </div>

                <div>
                  <Label>Popis</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Formát stránky</Label>
                    <Select
                      value={formData.page_settings.size}
                      onChange={(e) => setFormData({
                        ...formData,
                        page_settings: { ...formData.page_settings, size: e.target.value }
                      })}
                    >
                      <option value="A4">A4</option>
                      <option value="A5">A5</option>
                      <option value="Letter">Letter</option>
                    </Select>
                  </div>

                  <div>
                    <Label>Orientace</Label>
                    <Select
                      value={formData.page_settings.orientation}
                      onChange={(e) => setFormData({
                        ...formData,
                        page_settings: { ...formData.page_settings, orientation: e.target.value }
                      })}
                    >
                      <option value="portrait">Na výšku</option>
                      <option value="landscape">Na šířku</option>
                    </Select>
                  </div>

                  <div>
                    <Label>Primární barva</Label>
                    <TextInput
                      type="color"
                      value={formData.styles.primaryColor}
                      onChange={(e) => setFormData({
                        ...formData,
                        styles: { ...formData.styles, primaryColor: e.target.value }
                      })}
                    />
                  </div>
                </div>
              </div>
            </TabItem>

            <TabItem title="Komponenty" icon={HiPlus}>
              <div className="grid grid-cols-3 gap-4 h-[500px]">
                {/* Component Palette */}
                <Card>
                  <h3 className="font-semibold mb-3">Přidat komponentu</h3>
                  <div className="space-y-2">
                    <Button size="xs" color="light" className="w-full" onClick={() => handleAddComponent('header')}>
                      Hlavička
                    </Button>
                    <Button size="xs" color="light" className="w-full" onClick={() => handleAddComponent('text')}>
                      Text
                    </Button>
                    <Button size="xs" color="light" className="w-full" onClick={() => handleAddComponent('dynamicField')}>
                      Dynamické pole
                    </Button>
                    <Button size="xs" color="light" className="w-full" onClick={() => handleAddComponent('table')}>
                      Tabulka
                    </Button>
                    <Button size="xs" color="light" className="w-full" onClick={() => handleAddComponent('line')}>
                      Oddělovač
                    </Button>
                    <Button size="xs" color="light" className="w-full" onClick={() => handleAddComponent('footer')}>
                      Patička
                    </Button>
                  </div>

                  <Alert color="info" className="mt-4">
                    <span className="text-xs">
                      <strong>Proměnné:</strong> Použijte syntaxi {`{{ variable }}`} v textu
                    </span>
                  </Alert>
                </Card>

                {/* Component List */}
                <Card>
                  <h3 className="font-semibold mb-3">
                    Komponenty ({formData.template_json.components.length})
                  </h3>
                  <div className="space-y-2 overflow-y-auto max-h-[400px]">
                    {formData.template_json.components.map((comp, idx) => (
                      <div
                        key={comp.id}
                        className="p-2 border rounded cursor-pointer hover:bg-gray-50"
                        onClick={() => {
                          setEditingComponent(comp);
                          setComponentForm(comp.props);
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <Badge color="purple" size="xs">#{idx + 1}</Badge>
                            <span className="ml-2 text-sm font-medium">{comp.type}</span>
                          </div>
                          <Button
                            size="xs"
                            color="failure"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteComponent(comp.id);
                            }}
                          >
                            <HiTrash className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Component Editor */}
                <Card>
                  <h3 className="font-semibold mb-3">
                    {editingComponent ? `Upravit: ${editingComponent.type}` : 'Vlastnosti'}
                  </h3>
                  {editingComponent ? (
                    <div className="space-y-3">
                      {renderComponentEditor(editingComponent.type, componentForm, setComponentForm)}
                      <Button size="xs" color="blue" onClick={handleUpdateComponent} className="w-full">
                        Uložit změny
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">Vyberte komponentu k úpravě</p>
                  )}
                </Card>
              </div>
            </TabItem>
          </Tabs>
        </ModalBody>
        <ModalFooter>
          <Button color="gray" onClick={() => setEditorOpen(false)}>
            Zrušit
          </Button>
          <Button color="blue" onClick={handleSave}>
            {isEditing ? 'Uložit změny' : 'Vytvořit šablonu'}
          </Button>
        </ModalFooter>
      </Modal>

      {/* Preview Modal */}
      <Modal show={previewOpen} onClose={() => setPreviewOpen(false)} size="6xl">
        <ModalHeader>
          Náhled: {currentTemplate?.name}
        </ModalHeader>
        <ModalBody>
          {previewLoading ? (
            <div className="text-center py-12">
              <Spinner size="xl" />
              <p className="mt-4">Generuji náhled...</p>
            </div>
          ) : previewHtml ? (
            <iframe
              srcDoc={previewHtml}
              className="w-full h-[600px] border rounded"
              title="Template Preview"
            />
          ) : (
            <p className="text-center py-12 text-gray-500">Náhled není dostupný</p>
          )}
        </ModalBody>
        <ModalFooter>
          <Button color="gray" onClick={() => setPreviewOpen(false)}>
            Zavřít
          </Button>
          <Button color="blue" onClick={() => handleDownloadPDF(currentTemplate)}>
            <HiDownload className="mr-2" />
            Stáhnout PDF
          </Button>
        </ModalFooter>
      </Modal>

      {/* Delete Confirm */}
      <Modal show={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)} size="md">
        <ModalHeader>Potvrdit smazání</ModalHeader>
        <ModalBody>
          <p>Opravdu chcete smazat šablonu <strong>{currentTemplate?.name}</strong>?</p>
          <p className="text-sm text-gray-500 mt-2">
            Tato akce šablonu deaktivuje (soft delete).
          </p>
        </ModalBody>
        <ModalFooter>
          <Button color="gray" onClick={() => setDeleteConfirmOpen(false)}>
            Zrušit
          </Button>
          <Button color="failure" onClick={handleDelete}>
            Smazat
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

// Helper function for component default props
function getDefaultProps(type) {
  const defaults = {
    header: { content: 'Hlavička dokumentu', align: 'center' },
    footer: { content: 'Patička dokumentu', align: 'center' },
    text: { content: 'Text', fontSize: 12, color: '#000000' },
    dynamicField: { field: 'invoice_number', label: 'Číslo faktury', format: 'text' },
    table: {
      dataSource: 'items',
      showHeader: true,
      columns: [
        { title: 'Položka', dataIndex: 'name' },
        { title: 'Množství', dataIndex: 'quantity' },
        { title: 'Cena', dataIndex: 'unit_price' }
      ]
    },
    line: { color: '#000000', thickness: 1 },
    box: { content: 'Obsah boxu', backgroundColor: '#f0f0f0', padding: 10 }
  };
  return defaults[type] || {};
}

// Render component editor
function renderComponentEditor(type, form, setForm) {
  switch (type) {
    case 'text':
      return (
        <>
          <div>
            <Label>Obsah</Label>
            <Textarea
              value={form.content || ''}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={3}
            />
            <p className="text-xs text-gray-500 mt-1">
              Použijte {`{{ variable }}`} pro proměnné
            </p>
          </div>
          <div>
            <Label>Velikost písma: {form.fontSize || 12}px</Label>
            <input
              type="range"
              min="8"
              max="48"
              value={form.fontSize || 12}
              onChange={(e) => setForm({ ...form, fontSize: parseInt(e.target.value) })}
              className="w-full"
            />
          </div>
        </>
      );

    case 'dynamicField':
      return (
        <>
          <div>
            <Label>Název pole</Label>
            <TextInput
              value={form.field || ''}
              onChange={(e) => setForm({ ...form, field: e.target.value })}
              placeholder="např. invoice_number"
            />
          </div>
          <div>
            <Label>Popisek</Label>
            <TextInput
              value={form.label || ''}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="např. Číslo faktury"
            />
          </div>
          <div>
            <Label>Formát</Label>
            <Select
              value={form.format || 'text'}
              onChange={(e) => setForm({ ...form, format: e.target.value })}
            >
              <option value="text">Text</option>
              <option value="currency">Měna</option>
              <option value="date">Datum</option>
              <option value="number">Číslo</option>
            </Select>
          </div>
        </>
      );

    case 'table':
      return (
        <>
          <div>
            <Label>Zdroj dat</Label>
            <TextInput
              value={form.dataSource || 'items'}
              onChange={(e) => setForm({ ...form, dataSource: e.target.value })}
              placeholder="např. items"
            />
          </div>
          <div>
            <Label>Sloupce (JSON)</Label>
            <Textarea
              value={JSON.stringify(form.columns || [], null, 2)}
              onChange={(e) => {
                try {
                  setForm({ ...form, columns: JSON.parse(e.target.value) });
                } catch (err) {
                  // Invalid JSON
                }
              }}
              rows={6}
              className="font-mono text-xs"
            />
            <p className="text-xs text-gray-500 mt-1">
              Formát: [{`{"title": "Položka", "dataIndex": "name"}`}]
            </p>
          </div>
        </>
      );

    default:
      return (
        <div>
          <Label>Obsah</Label>
          <Textarea
            value={form.content || ''}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            rows={3}
          />
        </div>
      );
  }
}
