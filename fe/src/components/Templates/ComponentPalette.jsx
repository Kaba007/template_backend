import React, { useState } from 'react';
import { Card, Button } from 'flowbite-react';
import {
  HiDocumentText,
  HiPhotograph,
  HiTable,
  HiTag,
  HiViewBoards,
  HiCube,
  HiMinusCircle,
  HiCollection,
  HiCode,
  HiQrcode
} from 'react-icons/hi';

const AVAILABLE_COMPONENTS = [
  {
    type: 'text',
    label: 'Text',
    icon: HiDocumentText,
    description: 'Statický text nebo nadpis',
    category: 'basic',
  },
  {
    type: 'dynamicField',
    label: 'Dynamické pole',
    icon: HiTag,
    description: 'Pole s daty z backendu',
    category: 'data',
  },
  {
    type: 'table',
    label: 'Tabulka',
    icon: HiTable,
    description: 'Tabulka s daty',
    category: 'data',
  },
  {
    type: 'image',
    label: 'Obrázek',
    icon: HiPhotograph,
    description: 'Obrázek nebo logo',
    category: 'media',
  },
  {
    type: 'header',
    label: 'Hlavička',
    icon: HiViewBoards,
    description: 'Hlavička dokumentu',
    category: 'layout',
  },
  {
    type: 'footer',
    label: 'Patička',
    icon: HiViewBoards,
    description: 'Patička dokumentu',
    category: 'layout',
  },
  {
    type: 'calculatedField',
    label: 'Vypočítané pole',
    icon: HiCube,
    description: 'Pole s výpočtem (suma, atd.)',
    category: 'data',
  },
  {
    type: 'divider',
    label: 'Oddělovač',
    icon: HiMinusCircle,
    description: 'Horizontální čára',
    category: 'layout',
  },
  {
    type: 'box',
    label: 'Box / Kontejner',
    icon: HiCollection,
    description: 'Barevný box s obsahem',
    category: 'layout',
  },
  {
    type: 'qrCode',
    label: 'QR kód',
    icon: HiQrcode,
    description: 'QR kód z dat',
    category: 'media',
  },
  {
    type: 'htmlBlock',
    label: 'HTML blok',
    icon: HiCode,
    description: 'Vlastní HTML obsah',
    category: 'advanced',
  },
];

const CATEGORIES = {
  basic: { label: 'Základní', color: 'blue' },
  layout: { label: 'Layout', color: 'purple' },
  data: { label: 'Datové', color: 'green' },
  media: { label: 'Média', color: 'pink' },
  advanced: { label: 'Pokročilé', color: 'orange' },
};

export const ComponentPalette = ({ onAddComponent }) => {
  const [activeCategory, setActiveCategory] = useState('all');

  const filteredComponents = activeCategory === 'all'
    ? AVAILABLE_COMPONENTS
    : AVAILABLE_COMPONENTS.filter(c => c.category === activeCategory);

  return (
    <Card>
      <h3 className="text-lg font-semibold mb-4">Komponenty</h3>

      {/* Category filter */}
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => setActiveCategory('all')}
          className={`px-3 py-1 text-xs rounded ${
            activeCategory === 'all'
              ? 'bg-blue-500 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Vše
        </button>
        {Object.entries(CATEGORIES).map(([key, cat]) => (
          <button
            key={key}
            onClick={() => setActiveCategory(key)}
            className={`px-3 py-1 text-xs rounded ${
              activeCategory === key
                ? 'bg-blue-500 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Components */}
      <div className="space-y-2 max-h-[500px] overflow-y-auto">
        {filteredComponents.map((component) => {
          const Icon = component.icon;
          return (
            <Button
              key={component.type}
              color="light"
              className="w-full justify-start"
              onClick={() => onAddComponent(component.type)}
            >
              <Icon className="mr-3 h-5 w-5" />
              <div className="text-left flex-1">
                <div className="font-medium">{component.label}</div>
                <div className="text-xs text-gray-500">
                  {component.description}
                </div>
              </div>
            </Button>
          );
        })}
      </div>

      <div className="mt-6 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <p className="text-sm text-blue-900 dark:text-blue-100">
          <strong>Tip:</strong> Klikněte na komponentu pro přidání na canvas
        </p>
      </div>
    </Card>
  );
};