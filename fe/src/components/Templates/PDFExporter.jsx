// src/components/Templates/PDFExporter.jsx
import { Document, Page, Text, View, Image, StyleSheet, pdf } from '@react-pdf/renderer';
import { Button, Spinner } from 'flowbite-react';
import { HiDownload } from 'react-icons/hi';
import { useState } from 'react';

// Styles pro PDF
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 12,
    fontFamily: 'Helvetica',
  },
  section: {
    marginBottom: 10,
  },
  text: {
    marginBottom: 5,
  },
  header: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  table: {
    display: 'table',
    width: 'auto',
    marginBottom: 15,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  tableHeader: {
    backgroundColor: '#f5f5f5',
    fontWeight: 'bold',
  },
  tableCell: {
    padding: 8,
    fontSize: 10,
    borderRightWidth: 1,
    borderRightColor: '#ddd',
  },
  footer: {
    marginTop: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    fontSize: 10,
    textAlign: 'center',
  },
  bold: {
    fontWeight: 'bold',
  },
  calculated: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'right',
    marginTop: 10,
  },
});

export const PDFExporter = ({ template, data, filename = 'document.pdf' }) => {
  const [generating, setGenerating] = useState(false);

  // Helper funkce (stejné jako v DocumentRenderer)
  const resolveDataPath = (path, sourceData) => {
    if (!path) return '';
    const cleanPath = path.replace(/{{|}}/g, '').trim();
    return cleanPath.split('.').reduce((obj, key) => obj?.[key], sourceData);
  };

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
        return String(value);
    }
  };

  const calculateFormula = (formula, sourceData) => {
    const sumMatch = formula.match(/SUM\((.*?)\)/);
    if (sumMatch) {
      const array = resolveDataPath(sumMatch[1], sourceData);
      if (Array.isArray(array)) {
        return array.reduce((sum, item) => sum + (Number(item) || 0), 0);
      }
    }
    return 0;
  };

  // Renderování komponent pro PDF
  const renderPDFComponent = (component) => {
    switch (component.type) {
      case 'text':
        return (
          <View style={styles.section} key={component.id}>
            <Text
              style={{
                ...styles.text,
                fontSize: component.props.fontSize || 12,
                fontWeight: component.props.bold ? 'bold' : 'normal',
              }}
            >
              {component.props.content}
            </Text>
          </View>
        );

      case 'dynamicField':
        const fieldValue = resolveDataPath(component.props.dataPath, data);
        const formatted = formatValue(fieldValue, component.props.format);
        return (
          <View style={styles.section} key={component.id}>
            <Text style={styles.text}>
              <Text style={styles.bold}>{component.props.label}: </Text>
              {formatted}
            </Text>
          </View>
        );

      case 'table':
        const tableData = resolveDataPath(component.props.dataSource, data);
        if (!Array.isArray(tableData)) return null;

        return (
          <View style={styles.table} key={component.id}>
            {/* Header */}
            <View style={[styles.tableRow, styles.tableHeader]}>
              {component.props.columns?.map((col, idx) => (
                <Text
                  key={idx}
                  style={[styles.tableCell, { width: col.width || 'auto' }]}
                >
                  {col.header}
                </Text>
              ))}
            </View>

            {/* Rows */}
            {tableData.map((row, rowIdx) => (
              <View style={styles.tableRow} key={rowIdx}>
                {component.props.columns?.map((col, colIdx) => {
                  let cellValue = row[col.field];
                  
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
                    <Text
                      key={colIdx}
                      style={[styles.tableCell, { width: col.width || 'auto' }]}
                    >
                      {formatValue(cellValue, col.format)}
                    </Text>
                  );
                })}
              </View>
            ))}
          </View>
        );

      case 'image':
        const imgSrc = resolveDataPath(component.props.src, data);
        if (!imgSrc) return null;

        return (
          <View style={styles.section} key={component.id}>
            <Image
              src={imgSrc}
              style={{
                width: component.props.width || 200,
                height: component.props.height || 200,
              }}
            />
          </View>
        );

      case 'header':
        const companyName = resolveDataPath(component.props.companyName, data);
        return (
          <View style={styles.header} key={component.id}>
            <Text style={{ fontSize: 18, fontWeight: 'bold' }}>
              {companyName || 'Název společnosti'}
            </Text>
          </View>
        );

      case 'footer':
        return (
          <View style={styles.footer} key={component.id}>
            <Text>{component.props.content || 'Patička dokumentu'}</Text>
          </View>
        );

      case 'calculatedField':
        const calcValue = calculateFormula(component.props.formula, data);
        const formattedCalc = formatValue(calcValue, component.props.format);
        return (
          <View style={styles.section} key={component.id}>
            <Text style={styles.calculated}>
              {component.props.label}: {formattedCalc}
            </Text>
          </View>
        );

      default:
        return null;
    }
  };

  // PDF Document
  const PDFDocument = () => (
    <Document>
      <Page size="A4" style={styles.page}>
        {template.template_json?.components?.map(renderPDFComponent)}
      </Page>
    </Document>
  );

  // Generate a download PDF
  const handleDownload = async () => {
    setGenerating(true);
    try {
      const blob = await pdf(<PDFDocument />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Chyba při generování PDF');
    } finally {
      setGenerating(false);
    }
  };

  // Generate PDF as URL (pro sdílení)
  const generatePDFUrl = async () => {
    const blob = await pdf(<PDFDocument />).toBlob();
    return URL.createObjectURL(blob);
  };

  return (
    <div className="flex gap-2">
      <Button
        color="blue"
        onClick={handleDownload}
        disabled={generating}
      >
        {generating ? (
          <>
            <Spinner size="sm" className="mr-2" />
            Generuji...
          </>
        ) : (
          <>
            <HiDownload className="mr-2 h-5 w-5" />
            Stáhnout PDF
          </>
        )}
      </Button>
    </div>
  );
};

// Export také helper pro generování URL
export const generatePDFBlobUrl = async (template, data) => {
  // ... stejná logika jako výše
};