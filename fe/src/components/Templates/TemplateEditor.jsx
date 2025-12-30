// src/components/Templates/TemplateEditor.jsx
import { useState, useEffect } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter, Button, Label, TextInput, Textarea, Select, Tabs, TabItem, Alert, Badge, ToggleSwitch } from 'flowbite-react';
import { HiSave, HiX, HiEye, HiCode, HiColorSwatch, HiVariable, HiDocumentText, HiCheckCircle } from 'react-icons/hi';
import api from '../../api/client';
import { ComponentPalette } from './ComponentPalette';
import { TemplateCanvas } from './TemplateCanvas';
import { PropertyPanel } from './PropertyPanel';
import { TemplatePreviewEnhanced } from './TemplatePreviewEnhanced';
import { StylePanel } from './StylePanel';
import { VariableReferencePanel } from './VariableReferencePanel';
import { CodeEditor } from './CodeEditor';

export const TemplateEditor = ({ open, template, categories, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category_id: null,
    template_json: { components: [] },
    page_settings: {
      size: 'A4',
      orientation: 'portrait',
      margins: { top: 20, right: 20, bottom: 20, left: 20 },
    },
    styles: {
      primaryColor: '#2563eb',
      secondaryColor: '#64748b',
      accentColor: '#10b981',
      textColor: '#1f2937',
      backgroundColor: '#ffffff',
      fontFamily: 'Arial',
      fontSize: 12,
    },
  });

  const [selectedComponent, setSelectedComponent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [savedTemplateId, setSavedTemplateId] = useState(template?.id || null);
  const [activeTab, setActiveTab] = useState('editor'); // editor, preview, json, variables
  const [showVariablePanel, setShowVariablePanel] = useState(true);

  useEffect(() => {
    if (template) {
      setFormData({
        name: template.name,
        description: template.description || '',
        category_id: template.category_id,
        template_json: template.template_json,
        page_settings: template.page_settings,
        styles: template.styles,
      });
    } else {
      setFormData({
        name: '',
        description: '',
        category_id: null,
        template_json: { components: [] },
        page_settings: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 20, right: 20, bottom: 20, left: 20 },
        },
        styles: {
          primaryColor: '#2563eb',
          secondaryColor: '#64748b',
          accentColor: '#10b981',
          textColor: '#1f2937',
          backgroundColor: '#ffffff',
          fontFamily: 'Arial',
          fontSize: 12,
        },
      });
    }
  }, [template, open]);

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      let response;
      if (template) {
        response = await api.put(`/api/v1/document-management/templates/${template.id}`, formData);
      } else {
        response = await api.post('/api/v1/document-management/templates', formData);
      }
      setSavedTemplateId(response.data.id);
      setSaveSuccess(true);

      // Show success for 3 seconds
      setTimeout(() => setSaveSuccess(false), 3000);

      // Call onSave to refresh parent
      if (onSave) {
        await onSave();
      }
    } catch (error) {
      console.error('Error saving template:', error);
      const errorMsg = error.response?.data?.detail || error.message || 'Chyba při ukládání šablony';
      alert(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleAddComponent = (componentType) => {
    const newComponent = {
      id: `comp-${Date.now()}`,
      type: componentType,
      position: { x: 0, y: formData.template_json.components.length * 100 },
      props: getDefaultProps(componentType),
    };

    setFormData(prev => ({
      ...prev,
      template_json: {
        ...prev.template_json,
        components: [...prev.template_json.components, newComponent],
      },
    }));
  };

  const handleUpdateComponent = (componentId, updates) => {
    setFormData(prev => ({
      ...prev,
      template_json: {
        ...prev.template_json,
        components: prev.template_json.components.map(comp =>
          comp.id === componentId ? { ...comp, ...updates } : comp
        ),
      },
    }));
  };

  const handleDeleteComponent = (componentId) => {
    setFormData(prev => ({
      ...prev,
      template_json: {
        ...prev.template_json,
        components: prev.template_json.components.filter(comp => comp.id !== componentId),
      },
    }));
    setSelectedComponent(null);
  };

  const handleDuplicateComponent = (component) => {
    const newComponent = {
      ...component,
      id: `comp-${Date.now()}`,
      position: {
        x: component.position.x + 20,
        y: component.position.y + 20,
      },
    };

    setFormData(prev => ({
      ...prev,
      template_json: {
        ...prev.template_json,
        components: [...prev.template_json.components, newComponent],
      },
    }));
    setSelectedComponent(newComponent);
  };

  // Get category slug for variable panel
  const getCategorySlug = () => {
    if (!formData.category_id || !categories.length) return 'invoices';
    const cat = categories.find(c => c.id === formData.category_id);
    return cat?.slug || 'invoices';
  };

  return (
    <Modal show={open} onClose={onClose} size="7xl">
      <ModalHeader>
        <div className="flex items-center justify-between w-full pr-8">
          <div>
            {template ? 'Upravit šablonu' : 'Nová šablona'}
            {formData.category_id && (
              <Badge color="purple" className="ml-3">
                {categories.find(c => c.id === formData.category_id)?.name}
              </Badge>
            )}
          </div>
          {saveSuccess && (
            <div className="flex items-center gap-2 text-green-600">
              <HiCheckCircle className="h-5 w-5" />
              <span className="text-sm">Uloženo</span>
            </div>
          )}
        </div>
      </ModalHeader>

      <ModalBody>
        {/* Základní info */}
        <div className="grid grid-cols-3 gap-4 mb-4">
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
              onChange={(e) => setFormData({ ...formData, category_id: parseInt(e.target.value) || null })}
              required
            >
              <option value="">Vyberte kategorii</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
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
            <div className="flex-1">
              <Label>Orientace</Label>
              <Select
                value={formData.page_settings.orientation}
                onChange={(e) => setFormData({
                  ...formData,
                  page_settings: { ...formData.page_settings, orientation: e.target.value }
                })}
              >
                <option value="portrait">Výška</option>
                <option value="landscape">Šířka</option>
              </Select>
            </div>
          </div>
        </div>

        <div className="mb-4">
          <Label>Popis</Label>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={2}
            placeholder="Stručný popis účelu šablony..."
          />
        </div>

        {/* Save reminder */}
        {!savedTemplateId && !template && (
          <Alert color="warning" className="mb-4">
            <span className="font-medium">Tip:</span> Uložte šablonu před náhledem PDF, abyste viděli aktuální výsledek.
          </Alert>
        )}

        {/* Tabs */}
        <Tabs aria-label="Template editor tabs" onActiveTabChange={(tab) => setActiveTab(tab)}>
          <TabItem active title="Editor" icon={HiCode}>
            <div className="flex gap-4 h-[600px]">
              {/* Paleta komponent */}
              <div className="w-64 flex-shrink-0">
                <ComponentPalette onAddComponent={handleAddComponent} />
              </div>

              {/* Canvas */}
              <div className="flex-1 border rounded-lg overflow-auto bg-gray-50 dark:bg-gray-800">
                <TemplateCanvas
                  components={formData.template_json.components}
                  selectedComponent={selectedComponent}
                  onSelectComponent={setSelectedComponent}
                  onUpdateComponent={handleUpdateComponent}
                  onDeleteComponent={handleDeleteComponent}
                  pageSettings={formData.page_settings}
                />
              </div>

              {/* Property panel */}
              <div className="w-80 flex-shrink-0">
                <PropertyPanel
                  component={selectedComponent}
                  onUpdate={(updates) => handleUpdateComponent(selectedComponent?.id, updates)}
                  onDelete={() => handleDeleteComponent(selectedComponent?.id)}
                  onDuplicate={selectedComponent ? () => handleDuplicateComponent(selectedComponent) : null}
                />
              </div>
            </div>
          </TabItem>

          <TabItem title="Proměnné" icon={HiVariable}>
            <div className="grid grid-cols-2 gap-4 h-[600px]">
              <div className="overflow-auto">
                <VariableReferencePanel
                  categorySlug={getCategorySlug()}
                  onInsertVariable={(variable) => {
                    // Copy to clipboard for now
                    navigator.clipboard.writeText(variable);
                  }}
                />
              </div>
              <div>
                <Card>
                  <h3 className="text-lg font-semibold mb-3">Jak používat proměnné</h3>
                  <div className="space-y-3 text-sm">
                    <div>
                      <h4 className="font-semibold mb-1">1. V textových komponentách</h4>
                      <p className="text-gray-600 dark:text-gray-400 mb-2">
                        Klikněte na proměnnou pro zkopírování a vložte do textového pole komponenty.
                      </p>
                      <code className="block bg-gray-100 dark:bg-gray-800 p-2 rounded">
                        {'Číslo faktury: {{ invoice_number }}'}
                      </code>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-1">2. V dynamických polích</h4>
                      <p className="text-gray-600 dark:text-gray-400 mb-2">
                        Použijte cestu k datům bez složených závorek.
                      </p>
                      <code className="block bg-gray-100 dark:bg-gray-800 p-2 rounded">
                        invoice_number
                      </code>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-1">3. V tabulkách</h4>
                      <p className="text-gray-600 dark:text-gray-400 mb-2">
                        Pro pole položek použijte <code>items</code> jako zdroj dat.
                      </p>
                      <code className="block bg-gray-100 dark:bg-gray-800 p-2 rounded text-xs">
                        {`[
  {"field": "name", "header": "Položka"},
  {"field": "quantity", "header": "Množství"}
]`}
                      </code>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-1">4. Filtry</h4>
                      <p className="text-gray-600 dark:text-gray-400 mb-2">
                        Použijte filtry pro formátování hodnot.
                      </p>
                      <div className="space-y-1">
                        <code className="block bg-gray-100 dark:bg-gray-800 p-2 rounded text-xs">
                          {'{{ total | currency }}'} → 85 668 Kč
                        </code>
                        <code className="block bg-gray-100 dark:bg-gray-800 p-2 rounded text-xs">
                          {'{{ issue_date | date }}'} → 15.01.2024
                        </code>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </TabItem>

          <TabItem title="Styly" icon={HiColorSwatch}>
            <div className="max-w-2xl mx-auto">
              <StylePanel
                styles={formData.styles}
                pageSettings={formData.page_settings}
                onUpdate={(styles) => setFormData({ ...formData, styles })}
                onUpdatePageSettings={(pageSettings) => setFormData({ ...formData, page_settings: pageSettings })}
              />
            </div>
          </TabItem>

          <TabItem title="Náhled" icon={HiEye}>
            {savedTemplateId || template ? (
              <TemplatePreviewEnhanced
                template={formData}
                templateId={savedTemplateId || template?.id}
              />
            ) : (
              <Card>
                <div className="text-center py-12">
                  <HiDocumentText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    Nejprve uložte šablonu pro zobrazení náhledu
                  </p>
                  <Button color="blue" onClick={handleSave} disabled={saving || !formData.name || !formData.category_id}>
                    <HiSave className="mr-2" />
                    Uložit šablonu
                  </Button>
                </div>
              </Card>
            )}
          </TabItem>

          <TabItem title="JSON/HTML" icon={HiCode}>
            <div className="space-y-4">
              <Alert color="info">
                Editace surového JSON pro pokročilé uživatele. Neplatný JSON nebude uložen.
              </Alert>

              <CodeEditor
                value={JSON.stringify(formData.template_json, null, 2)}
                onChange={(value) => {
                  try {
                    const parsed = JSON.parse(value);
                    setFormData({ ...formData, template_json: parsed });
                  } catch (err) {
                    // Invalid JSON, don't update
                  }
                }}
                language="json"
                height="500px"
              />
            </div>
          </TabItem>
        </Tabs>
      </ModalBody>

      <ModalFooter>
        <div className="flex justify-between w-full">
          <div>
            {formData.template_json.components.length > 0 && (
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {formData.template_json.components.length} komponent{formData.template_json.components.length === 1 ? 'a' : 'y'}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <Button color="gray" onClick={onClose}>
              <HiX className="mr-2" />
              Zavřít
            </Button>
            <Button
              color="blue"
              onClick={handleSave}
              disabled={saving || !formData.name || !formData.category_id}
            >
              <HiSave className="mr-2" />
              {saving ? 'Ukládám...' : template ? 'Uložit změny' : 'Vytvořit šablonu'}
            </Button>
          </div>
        </div>
      </ModalFooter>
    </Modal>
  );
};

// Helper funkce
function getDefaultProps(componentType) {
  const defaults = {
    text: {
      content: 'Text',
      fontSize: 12,
      color: '#000000',
      fontFamily: 'Arial',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textAlign: 'left',
      backgroundColor: '#ffffff',
    },
    header: {
      logo: '',
      companyName: '{{company.name}}',
      backgroundColor: '#f5f5f5',
      textColor: '#000000',
      logoSize: 60,
      padding: 20,
      borderStyle: 'none',
    },
    dynamicField: { label: 'Pole', dataPath: '', format: 'string' },
    table: { dataSource: '', columns: [] },
    image: { src: '', width: 200, height: 200 },
    footer: { content: 'Patička dokumentu' },
    calculatedField: { label: 'Celkem', formula: '', format: 'currency' },
    divider: {
      height: 2,
      color: '#000000',
      style: 'solid',
      margin: 10,
    },
    box: {
      content: 'Box obsah',
      backgroundColor: '#f0f0f0',
      borderColor: '#cccccc',
      borderWidth: 1,
      borderRadius: 5,
      padding: 15,
    },
    qrCode: {
      data: '{{invoice.qr_code}}',
      size: 150,
      errorCorrection: 'M',
    },
    htmlBlock: {
      html: '<div>Vlastní HTML</div>',
    },
  };
  return defaults[componentType] || {};
}

function getSampleData() {
  return {
    company: { 
      name: 'Moje Firma s.r.o.',
      logo: 'https://via.placeholder.com/100',
    },
    invoice: { 
      number: '2024001', 
      date: '2024-12-08',
      items: [
        { name: 'Produkt A', quantity: 2, price: 1000, total: 2000 },
        { name: 'Produkt B', quantity: 1, price: 2500, total: 2500 },
      ],
    },
  };
}