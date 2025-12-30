// src/components/Templates/TemplateCanvas.jsx
import { Card, Button, Badge } from 'flowbite-react';
import { HiTrash, HiArrowUp, HiArrowDown } from 'react-icons/hi';

export const TemplateCanvas = ({
  components,
  selectedComponent,
  onSelectComponent,
  onUpdateComponent,
  onDeleteComponent,
  pageSettings,
}) => {
  const handleMoveUp = (index) => {
    if (index === 0) return;
    const newComponents = [...components];
    [newComponents[index - 1], newComponents[index]] = 
    [newComponents[index], newComponents[index - 1]];
    
    // Volitelně: aktualizuj pozice
    onUpdateComponent(newComponents[index].id, { 
      position: { ...newComponents[index].position, y: index * 100 } 
    });
    onUpdateComponent(newComponents[index - 1].id, { 
      position: { ...newComponents[index - 1].position, y: (index - 1) * 100 } 
    });
  };

  const handleMoveDown = (index) => {
    if (index === components.length - 1) return;
    const newComponents = [...components];
    [newComponents[index], newComponents[index + 1]] = 
    [newComponents[index + 1], newComponents[index]];
    
    onUpdateComponent(newComponents[index].id, { 
      position: { ...newComponents[index].position, y: index * 100 } 
    });
    onUpdateComponent(newComponents[index + 1].id, { 
      position: { ...newComponents[index + 1].position, y: (index + 1) * 100 } 
    });
  };

  const getComponentTypeLabel = (type) => {
    const labels = {
      text: 'Text',
      dynamicField: 'Dynamické pole',
      table: 'Tabulka',
      image: 'Obrázek',
      header: 'Hlavička',
      footer: 'Patička',
      calculatedField: 'Vypočítané pole',
      divider: 'Oddělovač',
      box: 'Box',
      qrCode: 'QR kód',
      htmlBlock: 'HTML blok',
    };
    return labels[type] || type;
  };

  const renderComponentPreview = (component) => {
    switch (component.type) {
      case 'text':
        return (
          <div style={{ fontSize: component.props.fontSize }}>
            {component.props.content || 'Text'}
          </div>
        );

      case 'dynamicField':
        return (
          <div className="flex gap-2">
            <span className="font-semibold">{component.props.label}:</span>
            <Badge color="purple">{component.props.dataPath || 'data.field'}</Badge>
          </div>
        );

      case 'table':
        return (
          <div className="border rounded p-2">
            <div className="text-sm text-gray-600">
              📊 Tabulka: {component.props.dataSource || 'data.items'}
            </div>
            {component.props.columns?.length > 0 && (
              <div className="text-xs text-gray-500 mt-1">
                Sloupce: {component.props.columns.map(c => c.header).join(', ')}
              </div>
            )}
          </div>
        );

      case 'image':
        return (
          <div className="border-2 border-dashed rounded p-4 text-center">
            🖼️ Obrázek
            {component.props.src && (
              <div className="text-xs text-gray-500 mt-1">
                {component.props.src}
              </div>
            )}
          </div>
        );

      case 'header':
        return (
          <div 
            className="border rounded p-3"
            style={{ backgroundColor: component.props.backgroundColor }}
          >
            <div className="flex justify-between items-center">
              <div>
                {component.props.logo && '🏢 '}
                <strong>{component.props.companyName || 'Název společnosti'}</strong>
              </div>
            </div>
          </div>
        );

      case 'footer':
        return (
          <div className="border-t pt-2 text-sm text-gray-600">
            Patička dokumentu
          </div>
        );

      case 'calculatedField':
        return (
          <div className="flex gap-2">
            <span className="font-semibold">{component.props.label}:</span>
            <Badge color="green">
              {component.props.formula || 'SUM(...)'}
            </Badge>
          </div>
        );

      case 'divider':
        return (
          <div
            style={{
              height: `${component.props.height || 2}px`,
              backgroundColor: component.props.color || '#000000',
              borderStyle: component.props.style || 'solid',
              margin: `${component.props.margin || 10}px 0`,
            }}
          />
        );

      case 'box':
        return (
          <div
            className="p-3 border rounded"
            style={{
              backgroundColor: component.props.backgroundColor || '#f0f0f0',
              borderColor: component.props.borderColor || '#cccccc',
              borderWidth: `${component.props.borderWidth || 1}px`,
              borderRadius: `${component.props.borderRadius || 5}px`,
              padding: `${component.props.padding || 15}px`,
            }}
          >
            {component.props.content || 'Box obsah'}
          </div>
        );

      case 'qrCode':
        return (
          <div className="border-2 border-dashed rounded p-4 text-center">
            <div className="text-4xl mb-2">⚡</div>
            <div className="text-sm font-semibold">QR kód</div>
            <div className="text-xs text-gray-500 mt-1">
              {component.props.size || 150}x{component.props.size || 150}px
            </div>
            <div className="text-xs text-gray-500">
              {component.props.data || 'data'}
            </div>
          </div>
        );

      case 'htmlBlock':
        return (
          <div className="border-2 border-orange-300 rounded p-3 bg-orange-50">
            <div className="flex items-center gap-2 text-orange-700 mb-2">
              <span className="text-lg">{'</>'}</span>
              <span className="text-sm font-semibold">HTML blok</span>
            </div>
            <div className="text-xs text-gray-600 font-mono">
              {component.props.html?.substring(0, 50) || 'Vlastní HTML...'}
            </div>
          </div>
        );

      default:
        return <div>Komponenta: {component.type}</div>;
    }
  };

  return (
    <div className="p-6">
      {/* Page info */}
      <div className="mb-4 flex justify-between items-center">
        <div className="text-sm text-gray-600">
          Stránka: {pageSettings.size} ({pageSettings.orientation})
        </div>
        <div className="text-sm text-gray-600">
          Komponenty: {components.length}
        </div>
      </div>

      {/* Components list */}
      <div className="space-y-3">
        {components.length === 0 ? (
          <Card>
            <div className="text-center py-12 text-gray-500">
              <p className="text-lg mb-2">Žádné komponenty</p>
              <p className="text-sm">Přidejte komponenty z palety vlevo</p>
            </div>
          </Card>
        ) : (
          components.map((component, index) => (
            <Card
              key={component.id}
              className={`cursor-pointer transition-all ${
                selectedComponent?.id === component.id
                  ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
              onClick={() => onSelectComponent(component)}
            >
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  {/* Type badge */}
                  <div className="flex items-center gap-2 mb-2">
                    <Badge color="info" size="sm">
                      {getComponentTypeLabel(component.type)}
                    </Badge>
                    <span className="text-xs text-gray-500">
                      #{component.id}
                    </span>
                  </div>

                  {/* Preview */}
                  <div className="mt-2">
                    {renderComponentPreview(component)}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-1">
                  <Button
                    size="xs"
                    color="light"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveUp(index);
                    }}
                    disabled={index === 0}
                  >
                    <HiArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    size="xs"
                    color="light"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveDown(index);
                    }}
                    disabled={index === components.length - 1}
                  >
                    <HiArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    size="xs"
                    color="failure"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteComponent(component.id);
                    }}
                  >
                    <HiTrash className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};