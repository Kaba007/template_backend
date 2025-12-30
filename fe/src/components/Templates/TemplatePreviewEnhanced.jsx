// src/components/Templates/TemplatePreviewEnhanced.jsx
import { Card, Alert, Button, Spinner, Badge, ToggleSwitch } from 'flowbite-react';
import { HiInformationCircle, HiDownload, HiEye, HiCode } from 'react-icons/hi';
import { useState, useEffect } from 'react';
import api from '../../api/client';

export const TemplatePreviewEnhanced = ({ template, templateId }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [previewHtml, setPreviewHtml] = useState(null);
  const [previewPdf, setPreviewPdf] = useState(null);
  const [outputFormat, setOutputFormat] = useState('html'); // 'html' or 'pdf'
  const [showRawHtml, setShowRawHtml] = useState(false);

  useEffect(() => {
    if (templateId) {
      fetchPreview();
    }
  }, [templateId, outputFormat]);

  const fetchPreview = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post(
        `/api/v1/document-management/templates/${templateId}/preview`,
        { output_format: outputFormat }
      );

      if (outputFormat === 'html') {
        setPreviewHtml(response.data.html);
        setPreviewPdf(null);
      } else {
        setPreviewPdf(response.data.pdf_base64);
        setPreviewHtml(null);
      }
    } catch (err) {
      console.error('Preview error:', err);
      setError(err.response?.data?.detail || 'Chyba při načítání náhledu');
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = () => {
    if (!previewPdf) return;

    // Dekódovat base64 a vytvořit blob
    const byteCharacters = atob(previewPdf);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'application/pdf' });

    // Vytvořit odkaz pro stažení
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `preview_${template?.name || 'template'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <Button
            size="sm"
            color={outputFormat === 'html' ? 'blue' : 'light'}
            onClick={() => setOutputFormat('html')}
          >
            <HiEye className="mr-2 h-4 w-4" />
            HTML Náhled
          </Button>
          <Button
            size="sm"
            color={outputFormat === 'pdf' ? 'blue' : 'light'}
            onClick={() => setOutputFormat('pdf')}
          >
            <HiDownload className="mr-2 h-4 w-4" />
            PDF Náhled
          </Button>
        </div>

        {outputFormat === 'html' && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-700 dark:text-gray-300">Zobrazit HTML kód</label>
            <ToggleSwitch
              checked={showRawHtml}
              onChange={setShowRawHtml}
            />
          </div>
        )}

        {previewPdf && (
          <Button size="sm" color="success" onClick={downloadPdf}>
            <HiDownload className="mr-2 h-4 w-4" />
            Stáhnout PDF
          </Button>
        )}
      </div>

      {/* Info Alert */}
      <Alert color="info" icon={HiInformationCircle}>
        <div className="flex items-center justify-between">
          <div>
            <span className="font-medium">Náhled s ukázkovými daty</span>
            <div className="text-sm mt-1">
              Náhled je generován na backendu s automaticky vygenerovanými daty podle kategorie šablony.
            </div>
          </div>
          <Badge color="purple">
            {template?.category?.name || 'Bez kategorie'}
          </Badge>
        </div>
      </Alert>

      {/* Loading state */}
      {loading && (
        <Card>
          <div className="flex flex-col items-center justify-center py-12">
            <Spinner size="xl" />
            <p className="mt-4 text-gray-600 dark:text-gray-400">
              Generuji {outputFormat === 'html' ? 'HTML' : 'PDF'} náhled...
            </p>
          </div>
        </Card>
      )}

      {/* Error state */}
      {error && (
        <Alert color="failure">
          <span className="font-medium">Chyba!</span> {error}
        </Alert>
      )}

      {/* HTML Preview */}
      {!loading && previewHtml && outputFormat === 'html' && (
        <>
          {showRawHtml ? (
            <Card>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold">HTML Kód</h4>
                <Button
                  size="xs"
                  color="light"
                  onClick={() => {
                    navigator.clipboard.writeText(previewHtml);
                  }}
                >
                  <HiCode className="mr-1" />
                  Kopírovat
                </Button>
              </div>
              <pre className="text-xs bg-gray-50 dark:bg-gray-800 p-4 rounded overflow-auto max-h-[600px] border border-gray-200 dark:border-gray-700">
                <code>{previewHtml}</code>
              </pre>
            </Card>
          ) : (
            <Card>
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg overflow-auto max-h-[800px]">
                {/* Render HTML in iframe for isolation */}
                <iframe
                  srcDoc={previewHtml}
                  className="w-full min-h-[600px] border-0"
                  title="Template Preview"
                  sandbox="allow-same-origin"
                />
              </div>
            </Card>
          )}
        </>
      )}

      {/* PDF Preview */}
      {!loading && previewPdf && outputFormat === 'pdf' && (
        <Card>
          <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg">
            <object
              data={`data:application/pdf;base64,${previewPdf}`}
              type="application/pdf"
              className="w-full h-[800px] rounded border border-gray-300 dark:border-gray-600"
            >
              <div className="text-center py-12">
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Váš prohlížeč nepodporuje zobrazení PDF.
                </p>
                <Button color="blue" onClick={downloadPdf}>
                  <HiDownload className="mr-2 h-4 w-4" />
                  Stáhnout PDF
                </Button>
              </div>
            </object>
          </div>
        </Card>
      )}

      {/* No preview yet */}
      {!loading && !previewHtml && !previewPdf && !error && (
        <Card>
          <div className="text-center py-12 text-gray-500">
            <p>Uložte šablonu pro zobrazení náhledu</p>
          </div>
        </Card>
      )}
    </div>
  );
};
