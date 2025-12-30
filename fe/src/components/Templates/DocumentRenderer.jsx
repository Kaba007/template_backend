// src/components/Templates/DocumentRenderer.jsx
import { Card } from 'flowbite-react';

export const DocumentRenderer = ({ template, data }) => {
  // Helper pro získání hodnoty z dat
  const resolveDataPath = (path, sourceData) => {
    if (!path) return '';
    
    // Pokud je to {{something}}, odstraň složené závorky
    const cleanPath = path.replace(/{{|}}/g, '').trim();
    
    return cleanPath.split('.').reduce((obj, key) => obj?.[key], sourceData);
  };

  // Helper pro formátování hodnoty
  const formatValue = (value, format) => {
    if (value === null || value === undefined) return '-';

    switch (format) {
      case 'currency':
        return `${Number(value).toLocaleString('cs-CZ')} Kč`;
      case 'date':
        return new Date(value).toLocaleDateString('cs-CZ');
      case 'datetime':
        return new Date(value).toLocaleString('cs-CZ');
      case 'number':
        return Number(value).toLocaleString('cs-CZ');
      case 'percentage':
        return `${value}%`;
      default:
        return value;
    }
  };

  // Helper pro výpočet vzorců
  const calculateFormula = (formula, sourceData) => {
    // SUM
    const sumMatch = formula.match(/SUM\((.*?)\)/);
    if (sumMatch) {
      const path = sumMatch[1];
      const array = resolveDataPath(path, sourceData);
      if (Array.isArray(array)) {
        return array.reduce((sum, item) => sum + (Number(item) || 0), 0);
      }
    }

    // AVG
    const avgMatch = formula.match(/AVG\((.*?)\)/);
    if (avgMatch) {
      const path = avgMatch[1];
      const array = resolveDataPath(path, sourceData);
      if (Array.isArray(array) && array.length > 0) {
        const sum = array.reduce((s, item) => s + (Number(item) || 0), 0);
        return sum / array.length;
      }
    }

    // MIN
    const minMatch = formula.match(/MIN\((.*?)\)/);
    if (minMatch) {
      const path = minMatch[1];
      const array = resolveDataPath(path, sourceData);
      if (Array.isArray(array) && array.length > 0) {
        return Math.min(...array.map(x => Number(x) || 0));
      }
    }

    // MAX
    const maxMatch = formula.match(/MAX\((.*?)\)/);
    if (maxMatch) {
      const path = maxMatch[1];
      const array = resolveDataPath(path, sourceData);
      if (Array.isArray(array) && array.length > 0) {
        return Math.max(...array.map(x => Number(x) || 0));
      }
    }

    return 0;
  };

  const renderComponent = (component) => {
    switch (component.type) {
      case 'text':
        return (
          <div
            style={{
              fontSize: `${component.props.fontSize || 12}px`,
              color: component.props.color || '#000',
              fontWeight: component.props.bold ? 'bold' : 'normal',
              textAlign: component.props.align || 'left',
            }}
          >
            {component.props.content || 'Text'}
          </div>
        );

      case 'dynamicField':
        const fieldValue = resolveDataPath(component.props.dataPath, data);
        const formattedValue = formatValue(fieldValue, component.props.format);
        return (
          <div className="flex gap-2">
            <span className="font-semibold">{component.props.label}:</span>
            <span>{formattedValue}</span>
          </div>
        );

      case 'table':
        const tableData = resolveDataPath(component.props.dataSource, data);
        if (!Array.isArray(tableData)) {
          return <div className="text-red-500 text-sm">Chyba: Data nejsou pole</div>;
        }

        return (
          <table className="w-full border-collapse border border-gray-300 text-sm">
            <thead>
              <tr className="bg-gray-100">
                {component.props.columns?.map((col, idx) => (
                  <th
                    key={idx}
                    className="border border-gray-300 px-3 py-2 text-left font-semibold"
                    style={{ width: col.width }}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableData.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-gray-50">
                  {component.props.columns?.map((col, colIdx) => {
                    let cellValue = row[col.field];
                    
                    // Vypočítané sloupce
                    if (col.calculated) {
                      try {
                        const formula = col.calculated.replace(/(\w+)/g, (match) => {
                          return row[match] !== undefined ? row[match] : match;
                        });
                        cellValue = eval(formula);
                      } catch (err) {
                        cellValue = 'Chyba';
                      }
                    }

                    return (
                      <td key={colIdx} className="border border-gray-300 px-3 py-2">
                        {formatValue(cellValue, col.format)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'image':
        const imgSrc = component.props.src?.startsWith('{{')
          ? resolveDataPath(component.props.src, data)
          : component.props.src;

        return imgSrc ? (
          <img
            src={imgSrc}
            alt="Document image"
            style={{
              width: `${component.props.width || 200}px`,
              height: `${component.props.height || 200}px`,
              objectFit: 'contain',
            }}
          />
        ) : (
          <div
            className="border-2 border-dashed border-gray-300 flex items-center justify-center"
            style={{
              width: `${component.props.width || 200}px`,
              height: `${component.props.height || 200}px`,
            }}
          >
            <span className="text-gray-400">Bez obrázku</span>
          </div>
        );

      case 'header':
        const logoSrc = resolveDataPath(component.props.logo, data);
        const companyName = resolveDataPath(component.props.companyName, data);

        return (
          <div
            className="p-4 rounded mb-4"
            style={{ backgroundColor: component.props.backgroundColor || '#f5f5f5' }}
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                {logoSrc && (
                  <img src={logoSrc} alt="Logo" className="h-16 w-16 object-contain" />
                )}
                <div>
                  <strong className="text-xl">{companyName || 'Název společnosti'}</strong>
                </div>
              </div>
            </div>
          </div>
        );

      case 'footer':
        return (
          <div className="border-t pt-3 mt-6 text-sm text-gray-600 text-center">
            {component.props.content || 'Patička dokumentu'}
          </div>
        );

      case 'calculatedField':
        const calculatedValue = calculateFormula(component.props.formula, data);
        const formattedCalc = formatValue(calculatedValue, component.props.format);
        return (
          <div className="flex gap-2 text-lg font-semibold justify-end">
            <span>{component.props.label}:</span>
            <span>{formattedCalc}</span>
          </div>
        );

      default:
        return (
          <div className="text-gray-500 text-sm">
            Neznámý typ: {component.type}
          </div>
        );
    }
  };

  if (!template || !data) {
    return (
      <Card>
        <div className="text-center py-8 text-gray-500">
          Načítání...
        </div>
      </Card>
    );
  }

  return (
    <div
      className="bg-white shadow-lg mx-auto"
      style={{
        width: template.page_settings?.size === 'A4' ? '210mm' : '216mm',
        minHeight: template.page_settings?.size === 'A4' ? '297mm' : '279mm',
        padding: `${template.page_settings?.margins?.top || 20}mm ${template.page_settings?.margins?.right || 20}mm ${template.page_settings?.margins?.bottom || 20}mm ${template.page_settings?.margins?.left || 20}mm`,
        fontFamily: template.styles?.fontFamily || 'Arial',
        fontSize: `${template.styles?.fontSize || 12}px`,
        maxWidth: '100%',
      }}
    >
      <div className="space-y-4">
        {template.template_json?.components?.map((component) => (
          <div key={component.id}>{renderComponent(component)}</div>
        ))}
      </div>
    </div>
  );
};