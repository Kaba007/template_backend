// src/components/Templates/StylePanel.jsx
import { Card, Label, TextInput, Select, Button } from 'flowbite-react';
import { HiColorSwatch, HiRefresh } from 'react-icons/hi';

const COLOR_PRESETS = {
  default: {
    name: 'Výchozí',
    primary: '#2563eb',
    secondary: '#64748b',
    accent: '#10b981',
    text: '#1f2937',
    background: '#ffffff',
  },
  professional: {
    name: 'Profesionální',
    primary: '#1e40af',
    secondary: '#475569',
    accent: '#059669',
    text: '#111827',
    background: '#f9fafb',
  },
  modern: {
    name: 'Moderní',
    primary: '#8b5cf6',
    secondary: '#ec4899',
    accent: '#06b6d4',
    text: '#0f172a',
    background: '#ffffff',
  },
  warm: {
    name: 'Teplé',
    primary: '#ea580c',
    secondary: '#dc2626',
    accent: '#f59e0b',
    text: '#292524',
    background: '#fef3c7',
  },
  cool: {
    name: 'Chladné',
    primary: '#0284c7',
    secondary: '#0e7490',
    accent: '#06b6d4',
    text: '#0c4a6e',
    background: '#e0f2fe',
  },
};

export const StylePanel = ({ styles, onUpdate }) => {
  const handleColorChange = (key, value) => {
    onUpdate({
      ...styles,
      [key]: value,
    });
  };

  const applyPreset = (presetKey) => {
    const preset = COLOR_PRESETS[presetKey];
    onUpdate({
      ...styles,
      primaryColor: preset.primary,
      secondaryColor: preset.secondary,
      accentColor: preset.accent,
      textColor: preset.text,
      backgroundColor: preset.background,
    });
  };

  const resetToDefaults = () => {
    onUpdate({
      primaryColor: '#2563eb',
      secondaryColor: '#64748b',
      accentColor: '#10b981',
      textColor: '#1f2937',
      backgroundColor: '#ffffff',
      fontFamily: 'Arial',
      fontSize: 12,
    });
  };

  return (
    <Card>
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b">
          <div className="flex items-center gap-2">
            <HiColorSwatch className="h-5 w-5 text-blue-600" />
            <h3 className="text-lg font-semibold">Globální styly</h3>
          </div>
          <Button size="xs" color="light" onClick={resetToDefaults}>
            <HiRefresh className="mr-1 h-4 w-4" />
            Reset
          </Button>
        </div>

        {/* Color Presets */}
        <div>
          <Label className="mb-2">Barevná předvolba</Label>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(COLOR_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                onClick={() => applyPreset(key)}
                className="p-2 border rounded hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: preset.primary }}
                  />
                  <span className="text-sm font-medium">{preset.name}</span>
                </div>
                <div className="flex gap-1">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: preset.primary }}
                  />
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: preset.secondary }}
                  />
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: preset.accent }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Primary Colors */}
        <div>
          <Label>Primární barva</Label>
          <div className="flex gap-2">
            <TextInput
              type="color"
              value={styles?.primaryColor || '#2563eb'}
              onChange={(e) => handleColorChange('primaryColor', e.target.value)}
              className="w-16"
            />
            <TextInput
              value={styles?.primaryColor || '#2563eb'}
              onChange={(e) => handleColorChange('primaryColor', e.target.value)}
              placeholder="#2563eb"
            />
          </div>
        </div>

        <div>
          <Label>Sekundární barva</Label>
          <div className="flex gap-2">
            <TextInput
              type="color"
              value={styles?.secondaryColor || '#64748b'}
              onChange={(e) => handleColorChange('secondaryColor', e.target.value)}
              className="w-16"
            />
            <TextInput
              value={styles?.secondaryColor || '#64748b'}
              onChange={(e) => handleColorChange('secondaryColor', e.target.value)}
              placeholder="#64748b"
            />
          </div>
        </div>

        <div>
          <Label>Akcentová barva</Label>
          <div className="flex gap-2">
            <TextInput
              type="color"
              value={styles?.accentColor || '#10b981'}
              onChange={(e) => handleColorChange('accentColor', e.target.value)}
              className="w-16"
            />
            <TextInput
              value={styles?.accentColor || '#10b981'}
              onChange={(e) => handleColorChange('accentColor', e.target.value)}
              placeholder="#10b981"
            />
          </div>
        </div>

        {/* Text & Background */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>Barva textu</Label>
            <div className="flex gap-2">
              <TextInput
                type="color"
                value={styles?.textColor || '#1f2937'}
                onChange={(e) => handleColorChange('textColor', e.target.value)}
                className="w-12"
              />
              <TextInput
                value={styles?.textColor || '#1f2937'}
                onChange={(e) => handleColorChange('textColor', e.target.value)}
                className="flex-1"
              />
            </div>
          </div>
          <div>
            <Label>Pozadí</Label>
            <div className="flex gap-2">
              <TextInput
                type="color"
                value={styles?.backgroundColor || '#ffffff'}
                onChange={(e) => handleColorChange('backgroundColor', e.target.value)}
                className="w-12"
              />
              <TextInput
                value={styles?.backgroundColor || '#ffffff'}
                onChange={(e) => handleColorChange('backgroundColor', e.target.value)}
                className="flex-1"
              />
            </div>
          </div>
        </div>

        {/* Typography */}
        <div className="pt-3 border-t">
          <Label>Font rodina</Label>
          <Select
            value={styles?.fontFamily || 'Arial'}
            onChange={(e) => handleColorChange('fontFamily', e.target.value)}
          >
            <option value="Arial">Arial</option>
            <option value="Helvetica">Helvetica</option>
            <option value="Times New Roman">Times New Roman</option>
            <option value="Courier New">Courier New</option>
            <option value="Georgia">Georgia</option>
            <option value="Verdana">Verdana</option>
            <option value="'Roboto', sans-serif">Roboto</option>
            <option value="'Open Sans', sans-serif">Open Sans</option>
            <option value="'Lato', sans-serif">Lato</option>
            <option value="'Montserrat', sans-serif">Montserrat</option>
          </Select>
        </div>

        <div>
          <Label>Výchozí velikost písma: {styles?.fontSize || 12}px</Label>
          <input
            type="range"
            min="8"
            max="24"
            value={styles?.fontSize || 12}
            onChange={(e) => handleColorChange('fontSize', parseInt(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        {/* Preview */}
        <div className="pt-3 border-t">
          <Label className="mb-2">Náhled</Label>
          <div
            className="p-4 rounded border"
            style={{
              backgroundColor: styles?.backgroundColor || '#ffffff',
              color: styles?.textColor || '#1f2937',
              fontFamily: styles?.fontFamily || 'Arial',
            }}
          >
            <div
              className="text-lg font-bold mb-2"
              style={{ color: styles?.primaryColor || '#2563eb' }}
            >
              Hlavní nadpis
            </div>
            <div
              className="text-sm mb-2"
              style={{ color: styles?.secondaryColor || '#64748b' }}
            >
              Sekundární text s informacemi
            </div>
            <button
              className="px-3 py-1 rounded text-white text-sm"
              style={{ backgroundColor: styles?.accentColor || '#10b981' }}
            >
              Akční tlačítko
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
};
