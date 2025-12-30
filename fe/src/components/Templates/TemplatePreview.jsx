// src/components/Templates/TemplatePreview.jsx
import { Card, Alert } from 'flowbite-react';
import { HiInformationCircle } from 'react-icons/hi';

export const TemplatePreview = ({ template, sampleData }) => {
  // Helper pro získání hodnoty z dat pomocí cesty (např. "invoice.number")
  const resolveDataPath = (path, data) => {
    if (!path) return '';
    return path.split('.').reduce((obj, key) => obj?.[key], data);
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
  const calculateFormula = (formula, data) => {
    // Jednoduché SUM
    const sumMatch = formula.match(/SUM\((.*?)\)/);
    if (sumMatch) {
      const path = sumMatch[1];
      const array = resolveDataPath(path, data);
      if (Array.isArray(array)) {
        return array.reduce((sum, item) => sum + (Number(item) || 0), 0);
      }
    }

    // AVG
    const avgMatch = formula.match(/AVG\((.*?)\)/);
    if (avgMatch) {
      const path = avgMatch[1];
      const array = resolveDataPath(path, data);
      if (Array.isArray(array) && array.length > 0) {
        const sum = array.reduce((sum, item) => sum + (Number(item) || 0), 0);
        return sum / array.length;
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
            }}
          >
            {component.props.content || 'Text'}
          </div>
        );

      case 'dynamicField':
        const fieldValue = resolveDataPath(component.props.dataPath, sampleData);
        const formattedValue = formatValue(fieldValue, component.props.format);
        return (
          <div className="flex gap-2">
            <span className="font-semibold">{component.props.label}:</span>
            <span>{formattedValue}</span>
          </div>
        );

      case 'table':
        const tableData = resolveDataPath(component.props.dataSource, sampleData);
        if (!Array.isArray(tableData)) {
          return (
            <div className="text-red-500 text-sm">
              Chyba: Data nejsou pole
            </div>
          );
        }

        return (
          <table className="w-full border-collapse border border-gray-300">
            <thead>
              <tr className="bg-gray-100">
                {component.props.columns?.map((col, idx) => (
                  <th
                    key={idx}
                    className="border border-gray-300 px-4 py-2 text-left"
                    style={{ width: col.width }}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableData.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  {component.props.columns?.map((col, colIdx) => {
                    let cellValue = row[col.field];
                    
                    // Pokud je calculated, vypočítej
                    if (col.calculated) {
                      try {
                        // Nahraď proměnné v calculated formuli hodnotami z row
                        const formula = col.calculated.replace(/(\w+)/g, (match) => {
                          return row[match] !== undefined ? row[match] : match;
                        });
                        cellValue = eval(formula);
                      } catch (err) {
                        cellValue = 'Chyba';
                      }
                    }

                    return (
                      <td
                        key={colIdx}
                        className="border border-gray-300 px-4 py-2"
                      >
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
          ? resolveDataPath(
              component.props.src.replace(/{{|}}/g, ''),
              sampleData
            )
          : component.props.src;

        return imgSrc ? (
          <img
            src={imgSrc}
            alt="Template image"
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
        const logoSrc = component.props.logo?.startsWith('{{')
          ? resolveDataPath(
              component.props.logo.replace(/{{|}}/g, ''),
              sampleData
            )
          : component.props.logo;

        const companyName = component.props.companyName?.startsWith('{{')
          ? resolveDataPath(
              component.props.companyName.replace(/{{|}}/g, ''),
              sampleData
            )
          : component.props.companyName;

        return (
          <div
            className="p-4 rounded"
            style={{ backgroundColor: component.props.backgroundColor || '#f5f5f5' }}
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                {logoSrc && (
                  <img src={logoSrc} alt="Logo" className="h-12 w-12 object-contain" />
                )}
                <strong className="text-lg">{companyName || 'Název společnosti'}</strong>
              </div>
            </div>
          </div>
        );

      case 'footer':
        return (
          <div className="border-t pt-3 mt-4 text-sm text-gray-600">
            <p>Patička dokumentu</p>
          </div>
        );

      case 'calculatedField':
        const calculatedValue = calculateFormula(component.props.formula, sampleData);
        const formattedCalc = formatValue(calculatedValue, component.props.format);
        return (
          <div className="flex gap-2 text-lg font-semibold">
            <span>{component.props.label}:</span>
            <span>{formattedCalc}</span>
          </div>
        );

      default:
        return (
          <div className="text-gray-500 text-sm">
            Neznámý typ komponenty: {component.type}
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      <Alert color="info" icon={HiInformationCircle}>
        <span className="font-medium">Náhled s ukázkovými daty</span>
        <div className="text-sm mt-1">
          Toto je náhled toho, jak bude dokument vypadat s reálnými daty.
        </div>
      </Alert>

      {/* Simulace stránky A4 */}
      <Card>
        <div
          className="bg-white p-8 mx-auto shadow-lg"
          style={{
            width: template.page_settings.size === 'A4' ? '210mm' : '216mm',
            minHeight: template.page_settings.size === 'A4' ? '297mm' : '279mm',
            maxWidth: '100%',
            fontFamily: template.styles.fontFamily || 'Arial',
            fontSize: `${template.styles.fontSize || 12}px`,
          }}
        >
          {/* Komponenty */}
          <div className="space-y-4">
            {template.template_json.components.map((component) => (
              <div key={component.id} className="component-preview">
                {renderComponent(component)}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Ukázková data */}
      <Card>
        <h4 className="text-sm font-semibold mb-2">Ukázková data:</h4>
        <pre className="text-xs bg-gray-50 dark:bg-gray-800 p-3 rounded overflow-auto">
          {JSON.stringify(sampleData, null, 2)}
        </pre>
      </Card>
    </div>
  );
};