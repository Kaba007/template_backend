// src/components/Templates/PropertyPanel.jsx
import { Card, Label, TextInput, Textarea, Select, Button, Badge, ToggleSwitch, RangeSlider } from 'flowbite-react';
import { HiTrash, HiDuplicate, HiColorSwatch } from 'react-icons/hi';
import { useState } from 'react';

export const PropertyPanel = ({ component, onUpdate, onDelete, onDuplicate }) => {
  const [activeTab, setActiveTab] = useState('content'); // content, style, advanced

  if (!component) {
    return (
      <Card>
        <div className="text-center py-8 text-gray-500">
          <p>Vyberte komponentu pro úpravu vlastností</p>
        </div>
      </Card>
    );
  }

  const handlePropChange = (key, value) => {
    onUpdate({
      props: {
        ...component.props,
        [key]: value,
      },
    });
  };

  const handleStyleChange = (key, value) => {
    onUpdate({
      props: {
        ...component.props,
        style: {
          ...component.props.style,
          [key]: value,
        },
      },
    });
  };

  const renderPropsEditor = () => {
    switch (component.type) {
      case 'text':
        return (
          <>
            <div>
              <Label>Obsah</Label>
              <Textarea
                value={component.props.content || ''}
                onChange={(e) => handlePropChange('content', e.target.value)}
                rows={3}
                placeholder="Zadejte text..."
              />
            </div>
            <div>
              <Label>Velikost písma: {component.props.fontSize || 12}px</Label>
              <input
                type="range"
                min="8"
                max="72"
                value={component.props.fontSize || 12}
                onChange={(e) => handlePropChange('fontSize', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Font</Label>
              <Select
                value={component.props.fontFamily || 'Arial'}
                onChange={(e) => handlePropChange('fontFamily', e.target.value)}
              >
                <option value="Arial">Arial</option>
                <option value="Helvetica">Helvetica</option>
                <option value="Times New Roman">Times New Roman</option>
                <option value="Courier New">Courier New</option>
                <option value="Georgia">Georgia</option>
                <option value="Verdana">Verdana</option>
                <option value="'Roboto', sans-serif">Roboto</option>
                <option value="'Open Sans', sans-serif">Open Sans</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Barva textu</Label>
                <div className="flex gap-2">
                  <TextInput
                    type="color"
                    value={component.props.color || '#000000'}
                    onChange={(e) => handlePropChange('color', e.target.value)}
                    className="w-16"
                  />
                  <TextInput
                    value={component.props.color || '#000000'}
                    onChange={(e) => handlePropChange('color', e.target.value)}
                    placeholder="#000000"
                  />
                </div>
              </div>
              <div>
                <Label>Barva pozadí</Label>
                <div className="flex gap-2">
                  <TextInput
                    type="color"
                    value={component.props.backgroundColor || '#ffffff'}
                    onChange={(e) => handlePropChange('backgroundColor', e.target.value)}
                    className="w-16"
                  />
                  <TextInput
                    value={component.props.backgroundColor || '#ffffff'}
                    onChange={(e) => handlePropChange('backgroundColor', e.target.value)}
                    placeholder="#ffffff"
                  />
                </div>
              </div>
            </div>
            <div>
              <Label>Formátování</Label>
              <div className="flex gap-2">
                <Button
                  size="xs"
                  color={component.props.fontWeight === 'bold' ? 'blue' : 'light'}
                  onClick={() => handlePropChange('fontWeight', component.props.fontWeight === 'bold' ? 'normal' : 'bold')}
                >
                  <strong>B</strong>
                </Button>
                <Button
                  size="xs"
                  color={component.props.fontStyle === 'italic' ? 'blue' : 'light'}
                  onClick={() => handlePropChange('fontStyle', component.props.fontStyle === 'italic' ? 'normal' : 'italic')}
                >
                  <em>I</em>
                </Button>
                <Button
                  size="xs"
                  color={component.props.textDecoration === 'underline' ? 'blue' : 'light'}
                  onClick={() => handlePropChange('textDecoration', component.props.textDecoration === 'underline' ? 'none' : 'underline')}
                >
                  <u>U</u>
                </Button>
              </div>
            </div>
            <div>
              <Label>Zarovnání</Label>
              <Select
                value={component.props.textAlign || 'left'}
                onChange={(e) => handlePropChange('textAlign', e.target.value)}
              >
                <option value="left">Vlevo</option>
                <option value="center">Na střed</option>
                <option value="right">Vpravo</option>
                <option value="justify">Do bloku</option>
              </Select>
            </div>
          </>
        );

      case 'dynamicField':
        return (
          <>
            <div>
              <Label>Popisek</Label>
              <TextInput
                value={component.props.label || ''}
                onChange={(e) => handlePropChange('label', e.target.value)}
                placeholder="např. Číslo faktury"
              />
            </div>
            <div>
              <Label>Cesta k datům</Label>
              <TextInput
                value={component.props.dataPath || ''}
                onChange={(e) => handlePropChange('dataPath', e.target.value)}
                placeholder="např. invoice.number"
              />
              <p className="text-xs text-gray-500 mt-1">
                Použijte tečkovou notaci: object.field
              </p>
            </div>
            <div>
              <Label>Formát</Label>
              <Select
                value={component.props.format || 'string'}
                onChange={(e) => handlePropChange('format', e.target.value)}
              >
                <option value="string">Text</option>
                <option value="number">Číslo</option>
                <option value="currency">Měna</option>
                <option value="date">Datum</option>
                <option value="datetime">Datum a čas</option>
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
                value={component.props.dataSource || ''}
                onChange={(e) => handlePropChange('dataSource', e.target.value)}
                placeholder="např. invoice.items"
              />
            </div>
            <div>
              <Label>Sloupce (JSON)</Label>
              <Textarea
                value={JSON.stringify(component.props.columns || [], null, 2)}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    handlePropChange('columns', parsed);
                  } catch (err) {
                    // Invalid JSON
                  }
                }}
                rows={8}
                className="font-mono text-sm"
              />
              <p className="text-xs text-gray-500 mt-1">
                Formát: [{`{"field": "name", "header": "Položka", "width": "50%"}`}, ...]
              </p>
            </div>
          </>
        );

      case 'image':
        return (
          <>
            <div>
              <Label>URL obrázku</Label>
              <TextInput
                value={component.props.src || ''}
                onChange={(e) => handlePropChange('src', e.target.value)}
                placeholder="https://... nebo {{company.logo}}"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Šířka</Label>
                <TextInput
                  type="number"
                  value={component.props.width || 200}
                  onChange={(e) => handlePropChange('width', parseInt(e.target.value))}
                />
              </div>
              <div>
                <Label>Výška</Label>
                <TextInput
                  type="number"
                  value={component.props.height || 200}
                  onChange={(e) => handlePropChange('height', parseInt(e.target.value))}
                />
              </div>
            </div>
          </>
        );

      case 'header':
        return (
          <>
            <div>
              <Label>Logo URL</Label>
              <TextInput
                value={component.props.logo || ''}
                onChange={(e) => handlePropChange('logo', e.target.value)}
                placeholder="{{company.logo}}"
              />
            </div>
            <div>
              <Label>Název společnosti</Label>
              <TextInput
                value={component.props.companyName || ''}
                onChange={(e) => handlePropChange('companyName', e.target.value)}
                placeholder="{{company.name}}"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Barva pozadí</Label>
                <div className="flex gap-2">
                  <TextInput
                    type="color"
                    value={component.props.backgroundColor || '#f5f5f5'}
                    onChange={(e) => handlePropChange('backgroundColor', e.target.value)}
                    className="w-16"
                  />
                  <TextInput
                    value={component.props.backgroundColor || '#f5f5f5'}
                    onChange={(e) => handlePropChange('backgroundColor', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>Barva textu</Label>
                <div className="flex gap-2">
                  <TextInput
                    type="color"
                    value={component.props.textColor || '#000000'}
                    onChange={(e) => handlePropChange('textColor', e.target.value)}
                    className="w-16"
                  />
                  <TextInput
                    value={component.props.textColor || '#000000'}
                    onChange={(e) => handlePropChange('textColor', e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div>
              <Label>Velikost loga: {component.props.logoSize || 60}px</Label>
              <input
                type="range"
                min="20"
                max="200"
                value={component.props.logoSize || 60}
                onChange={(e) => handlePropChange('logoSize', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Padding: {component.props.padding || 20}px</Label>
              <input
                type="range"
                min="0"
                max="50"
                value={component.props.padding || 20}
                onChange={(e) => handlePropChange('padding', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Ohraničení</Label>
              <Select
                value={component.props.borderStyle || 'none'}
                onChange={(e) => handlePropChange('borderStyle', e.target.value)}
              >
                <option value="none">Bez ohraničení</option>
                <option value="solid">Plná čára</option>
                <option value="dashed">Přerušovaná</option>
                <option value="dotted">Tečkovaná</option>
              </Select>
            </div>
            {component.props.borderStyle !== 'none' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Šířka ohraničení</Label>
                  <TextInput
                    type="number"
                    value={component.props.borderWidth || 1}
                    onChange={(e) => handlePropChange('borderWidth', parseInt(e.target.value))}
                  />
                </div>
                <div>
                  <Label>Barva ohraničení</Label>
                  <TextInput
                    type="color"
                    value={component.props.borderColor || '#000000'}
                    onChange={(e) => handlePropChange('borderColor', e.target.value)}
                  />
                </div>
              </div>
            )}
          </>
        );

      case 'calculatedField':
        return (
          <>
            <div>
              <Label>Popisek</Label>
              <TextInput
                value={component.props.label || ''}
                onChange={(e) => handlePropChange('label', e.target.value)}
                placeholder="např. Celkem"
              />
            </div>
            <div>
              <Label>Vzorec</Label>
              <TextInput
                value={component.props.formula || ''}
                onChange={(e) => handlePropChange('formula', e.target.value)}
                placeholder="např. SUM(invoice.items.total)"
              />
              <p className="text-xs text-gray-500 mt-1">
                Podporované: SUM, AVG, MIN, MAX
              </p>
            </div>
            <div>
              <Label>Formát</Label>
              <Select
                value={component.props.format || 'number'}
                onChange={(e) => handlePropChange('format', e.target.value)}
              >
                <option value="number">Číslo</option>
                <option value="currency">Měna</option>
                <option value="percentage">Procenta</option>
              </Select>
            </div>
          </>
        );

      case 'divider':
        return (
          <>
            <div>
              <Label>Výška: {component.props.height || 2}px</Label>
              <input
                type="range"
                min="1"
                max="10"
                value={component.props.height || 2}
                onChange={(e) => handlePropChange('height', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Barva</Label>
              <div className="flex gap-2">
                <TextInput
                  type="color"
                  value={component.props.color || '#000000'}
                  onChange={(e) => handlePropChange('color', e.target.value)}
                  className="w-16"
                />
                <TextInput
                  value={component.props.color || '#000000'}
                  onChange={(e) => handlePropChange('color', e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Styl</Label>
              <Select
                value={component.props.style || 'solid'}
                onChange={(e) => handlePropChange('style', e.target.value)}
              >
                <option value="solid">Plná čára</option>
                <option value="dashed">Přerušovaná</option>
                <option value="dotted">Tečkovaná</option>
                <option value="double">Dvojitá</option>
              </Select>
            </div>
            <div>
              <Label>Okraje: {component.props.margin || 10}px</Label>
              <input
                type="range"
                min="0"
                max="50"
                value={component.props.margin || 10}
                onChange={(e) => handlePropChange('margin', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </>
        );

      case 'box':
        return (
          <>
            <div>
              <Label>Obsah</Label>
              <Textarea
                value={component.props.content || ''}
                onChange={(e) => handlePropChange('content', e.target.value)}
                rows={3}
                placeholder="Text v boxu..."
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Barva pozadí</Label>
                <div className="flex gap-2">
                  <TextInput
                    type="color"
                    value={component.props.backgroundColor || '#f0f0f0'}
                    onChange={(e) => handlePropChange('backgroundColor', e.target.value)}
                    className="w-16"
                  />
                  <TextInput
                    value={component.props.backgroundColor || '#f0f0f0'}
                    onChange={(e) => handlePropChange('backgroundColor', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>Barva ohraničení</Label>
                <div className="flex gap-2">
                  <TextInput
                    type="color"
                    value={component.props.borderColor || '#cccccc'}
                    onChange={(e) => handlePropChange('borderColor', e.target.value)}
                    className="w-16"
                  />
                  <TextInput
                    value={component.props.borderColor || '#cccccc'}
                    onChange={(e) => handlePropChange('borderColor', e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div>
              <Label>Šířka ohraničení: {component.props.borderWidth || 1}px</Label>
              <input
                type="range"
                min="0"
                max="10"
                value={component.props.borderWidth || 1}
                onChange={(e) => handlePropChange('borderWidth', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Zaoblení: {component.props.borderRadius || 5}px</Label>
              <input
                type="range"
                min="0"
                max="30"
                value={component.props.borderRadius || 5}
                onChange={(e) => handlePropChange('borderRadius', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Padding: {component.props.padding || 15}px</Label>
              <input
                type="range"
                min="0"
                max="50"
                value={component.props.padding || 15}
                onChange={(e) => handlePropChange('padding', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </>
        );

      case 'qrCode':
        return (
          <>
            <div>
              <Label>Data</Label>
              <TextInput
                value={component.props.data || ''}
                onChange={(e) => handlePropChange('data', e.target.value)}
                placeholder="{{invoice.qr_code}}"
              />
              <p className="text-xs text-gray-500 mt-1">
                Použijte dynamická data nebo pevný text
              </p>
            </div>
            <div>
              <Label>Velikost: {component.props.size || 150}px</Label>
              <input
                type="range"
                min="50"
                max="300"
                value={component.props.size || 150}
                onChange={(e) => handlePropChange('size', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Oprava chyb</Label>
              <Select
                value={component.props.errorCorrection || 'M'}
                onChange={(e) => handlePropChange('errorCorrection', e.target.value)}
              >
                <option value="L">Nízká (7%)</option>
                <option value="M">Střední (15%)</option>
                <option value="Q">Vysoká (25%)</option>
                <option value="H">Velmi vysoká (30%)</option>
              </Select>
            </div>
          </>
        );

      case 'htmlBlock':
        return (
          <>
            <div>
              <Label>HTML kód</Label>
              <Textarea
                value={component.props.html || ''}
                onChange={(e) => handlePropChange('html', e.target.value)}
                rows={10}
                className="font-mono text-sm"
                placeholder="<div>Vlastní HTML</div>"
              />
              <p className="text-xs text-gray-500 mt-1">
                Pozor: Buďte opatrní s vlastním HTML kódem
              </p>
            </div>
          </>
        );

      default:
        return (
          <div className="text-sm text-gray-500">
            Pro tento typ komponenty nejsou dostupné vlastnosti
          </div>
        );
    }
  };

  return (
    <Card>
      <div className="space-y-4">
        {/* Header */}
        <div className="pb-3 border-b">
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3 className="text-lg font-semibold">Vlastnosti</h3>
              <Badge color="info" size="sm" className="mt-1">
                {component.type}
              </Badge>
            </div>
            <div className="flex gap-2">
              {onDuplicate && (
                <Button
                  size="xs"
                  color="light"
                  onClick={onDuplicate}
                  title="Duplikovat komponentu"
                >
                  <HiDuplicate className="h-4 w-4" />
                </Button>
              )}
              <Button
                size="xs"
                color="failure"
                onClick={onDelete}
                title="Smazat komponentu"
              >
                <HiTrash className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 text-sm">
            <button
              onClick={() => setActiveTab('content')}
              className={`px-3 py-1 rounded ${
                activeTab === 'content'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Obsah
            </button>
            <button
              onClick={() => setActiveTab('style')}
              className={`px-3 py-1 rounded ${
                activeTab === 'style'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Styl
            </button>
            <button
              onClick={() => setActiveTab('advanced')}
              className={`px-3 py-1 rounded ${
                activeTab === 'advanced'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Pokročilé
            </button>
          </div>
        </div>

        {/* Content based on active tab */}
        {activeTab === 'content' && renderPropsEditor()}

        {activeTab === 'style' && (
          <div className="space-y-4">
            <div>
              <Label>Padding (vnitřní okraje): {component.props.padding || 0}px</Label>
              <input
                type="range"
                min="0"
                max="50"
                value={component.props.padding || 0}
                onChange={(e) => handlePropChange('padding', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Margin (vnější okraje): {component.props.margin || 0}px</Label>
              <input
                type="range"
                min="0"
                max="50"
                value={component.props.margin || 0}
                onChange={(e) => handlePropChange('margin', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Zaoblení rohů: {component.props.borderRadius || 0}px</Label>
              <input
                type="range"
                min="0"
                max="30"
                value={component.props.borderRadius || 0}
                onChange={(e) => handlePropChange('borderRadius', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Průhlednost: {Math.round((component.props.opacity || 1) * 100)}%</Label>
              <input
                type="range"
                min="0"
                max="100"
                value={(component.props.opacity || 1) * 100}
                onChange={(e) => handlePropChange('opacity', parseInt(e.target.value) / 100)}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <Label>Stín</Label>
              <Select
                value={component.props.boxShadow || 'none'}
                onChange={(e) => handlePropChange('boxShadow', e.target.value)}
              >
                <option value="none">Bez stínu</option>
                <option value="0 1px 2px rgba(0,0,0,0.1)">Malý</option>
                <option value="0 4px 6px rgba(0,0,0,0.1)">Střední</option>
                <option value="0 10px 15px rgba(0,0,0,0.1)">Velký</option>
                <option value="0 20px 25px rgba(0,0,0,0.15)">Extra velký</option>
              </Select>
            </div>
          </div>
        )}

        {activeTab === 'advanced' && (
          <div className="space-y-4">
            <div>
              <Label>ID komponenty</Label>
              <TextInput
                value={component.id}
                disabled
                readOnly
                className="text-xs font-mono"
              />
            </div>
            <div>
              <Label>Šířka</Label>
              <div className="flex gap-2">
                <TextInput
                  type="number"
                  value={component.props.width || ''}
                  onChange={(e) => handlePropChange('width', e.target.value)}
                  placeholder="auto"
                />
                <Select
                  value={component.props.widthUnit || 'px'}
                  onChange={(e) => handlePropChange('widthUnit', e.target.value)}
                >
                  <option value="px">px</option>
                  <option value="%">%</option>
                  <option value="auto">auto</option>
                </Select>
              </div>
            </div>
            <div>
              <Label>Výška</Label>
              <div className="flex gap-2">
                <TextInput
                  type="number"
                  value={component.props.height || ''}
                  onChange={(e) => handlePropChange('height', e.target.value)}
                  placeholder="auto"
                />
                <Select
                  value={component.props.heightUnit || 'px'}
                  onChange={(e) => handlePropChange('heightUnit', e.target.value)}
                >
                  <option value="px">px</option>
                  <option value="%">%</option>
                  <option value="auto">auto</option>
                </Select>
              </div>
            </div>
            <div>
              <Label>Pozice</Label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">X: {component.position?.x || 0}</Label>
                  <TextInput
                    type="number"
                    value={component.position?.x || 0}
                    onChange={(e) => onUpdate({
                      position: { ...component.position, x: parseInt(e.target.value) }
                    })}
                  />
                </div>
                <div>
                  <Label className="text-xs">Y: {component.position?.y || 0}</Label>
                  <TextInput
                    type="number"
                    value={component.position?.y || 0}
                    onChange={(e) => onUpdate({
                      position: { ...component.position, y: parseInt(e.target.value) }
                    })}
                  />
                </div>
              </div>
            </div>
            <div>
              <Label>CSS vlastní třídy</Label>
              <TextInput
                value={component.props.customClass || ''}
                onChange={(e) => handlePropChange('customClass', e.target.value)}
                placeholder="my-custom-class"
              />
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};