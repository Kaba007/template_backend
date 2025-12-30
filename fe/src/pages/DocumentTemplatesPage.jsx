// src/pages/DocumentTemplatesPage.jsx
import { useState } from 'react';
import { Button, Tabs, TabItem } from 'flowbite-react';
import { HiDocument, HiFolder, HiPlus } from 'react-icons/hi';
import { DataTable } from '../components/DataTable';
import { useTemplates } from '../hooks/useTemplates';
import { useCategories } from '../hooks/useCategories';
import { TemplateEditor } from '../components/Templates/TemplateEditor';
import { CategoryManager } from '../components/Templates/CategoryManager';

export const DocumentTemplatesPage = () => {
  const { templates, loading, fetchTemplates } = useTemplates();
  const { categories, fetchCategories } = useCategories();
  
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);

  // Konfigurace pro šablony
  const templatesConfig = {
    title: 'Šablony dokumentů',
    columns: [
      {
        key: 'id',
        label: 'ID',
        type: 'number',
        showInTable: true,
        sortable: true,
      },
      {
        key: 'name',
        label: 'Název',
        type: 'text',
        sortable: true,
      },
      {
        key: 'category_id',
        label: 'Kategorie',
        type: 'badge',
        formatValue: (value) => {
          const cat = categories.find(c => c.id === value);
          return cat?.name || 'Bez kategorie';
        },
        getBadgeColor: () => 'info',
      },
      {
        key: 'version',
        label: 'Verze',
        type: 'badge',
        getBadgeColor: () => 'success',
      },
      {
        key: 'is_active',
        label: 'Aktivní',
        type: 'boolean',
      },
      {
        key: 'is_default',
        label: 'Výchozí',
        type: 'boolean',
      },
      {
        key: 'updated_at',
        label: 'Aktualizováno',
        type: 'datetime',
        sortable: true,
      },
    ],
    data: templates,
    endpoints: {
      delete: '/api/v1/document-management/templates',
      bulkDelete: '/api/v1/document-management/templates/bulk-delete',
    },
    filters: [
      {
        key: 'category_id',
        label: 'Kategorie',
        type: 'select',
        options: categories.map(cat => ({
          value: cat.id,
          label: cat.name,
        })),
      },
      {
        key: 'is_active',
        label: 'Stav',
        type: 'boolean',
      },
      {
        key: 'name',
        label: 'Hledat podle názvu',
        type: 'text',
      },
    ],
    actions: {
      create: false,
      edit: true,
      delete: true,
      bulkDelete: true,
      export: false,
    },
    onDataChange: fetchTemplates,
  };

  // Konfigurace pro kategorie
  const categoriesConfig = {
    title: 'Kategorie šablon',
    columns: [
      {
        key: 'id',
        label: 'ID',
        type: 'number',
      },
      {
        key: 'name',
        label: 'Název',
        type: 'text',
        sortable: true,
      },
      {
        key: 'slug',
        label: 'Slug',
        type: 'text',
      },
      {
        key: 'icon',
        label: 'Ikona',
        type: 'text',
      },
      {
        key: 'sort_order',
        label: 'Pořadí',
        type: 'number',
      },
    ],
    data: categories,
    endpoints: {
      delete: '/api/v1/document-management/categories',
    },
    actions: {
      create: true,
      edit: true,
      delete: true,
      bulkDelete: false,
      export: false,
    },
    formSections: [
      {
        title: 'Základní informace',
        fields: ['name', 'slug', 'description', 'icon', 'sort_order'],
      },
    ],
    onDataChange: fetchCategories,
  };

  const handleCreateTemplate = () => {
    setEditingTemplate(null);
    setEditorOpen(true);
  };

  const handleEditTemplate = (template) => {
    setEditingTemplate(template);
    setEditorOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Header s akcemi */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Správa dokumentů
        </h1>
        <div className="flex gap-2">
          <Button
            color="light"
            onClick={() => setCategoryManagerOpen(true)}
          >
            <HiFolder className="mr-2 h-5 w-5" />
            Spravovat kategorie
          </Button>
          <Button
            color="blue"
            onClick={handleCreateTemplate}
          >
            <HiPlus className="mr-2 h-5 w-5" />
            Nová šablona
          </Button>
        </div>
      </div>

      {/* Tabs - SPRÁVNÁ SYNTAX */}
      <Tabs aria-label="Document management">
        <TabItem active title="Šablony" icon={HiDocument}>
          <DataTable config={templatesConfig} />
        </TabItem>

        <TabItem title="Kategorie" icon={HiFolder}>
          <DataTable config={categoriesConfig} />
        </TabItem>
      </Tabs>

      {/* Modals */}
      <TemplateEditor
        open={editorOpen}
        template={editingTemplate}
        categories={categories}
        onClose={() => {
          setEditorOpen(false);
          setEditingTemplate(null);
        }}
        onSave={async () => {
          await fetchTemplates();
          setEditorOpen(false);
          setEditingTemplate(null);
        }}
      />

      <CategoryManager
        open={categoryManagerOpen}
        onClose={() => setCategoryManagerOpen(false)}
        onSave={fetchCategories}
      />
    </div>
  );
};