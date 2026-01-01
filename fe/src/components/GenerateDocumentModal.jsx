// src/components/GenerateDocumentModal.jsx
import { useState, useEffect } from 'react';
import { Modal, ModalHeader, ModalBody, ModalFooter, Button, Label, Select, Alert, Spinner, Badge } from 'flowbite-react';
import { HiDownload, HiDocument, HiCheckCircle, HiExclamation } from 'react-icons/hi';
import api from '../api/client';

export const GenerateDocumentModal = ({ open, onClose, entity, entityId, entityType }) => {
  const [templates, setTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [generatedPdf, setGeneratedPdf] = useState(null);

  // Map entity types to category slugs
  const getCategorySlug = () => {
    switch (entityType) {
      case 'invoice':
        return 'invoices';
      case 'deal':
        return 'quotes';
      case 'contract':
        return 'contracts';
      default:
        return null;
    }
  };

  // Load templates for this entity type
  useEffect(() => {
    if (open) {
      loadTemplates();
    } else {
      // Reset state when modal closes
      setSelectedTemplateId(null);
      setError(null);
      setSuccess(false);
      setGeneratedPdf(null);
    }
  }, [open]);

  const loadTemplates = async () => {
    setLoading(true);
    setError(null);
    try {
      // Get category first
      const categoriesResponse = await api.get('/api/v1/document-management/categories');
      const categorySlug = getCategorySlug();
      const category = categoriesResponse.data.find(c => c.slug === categorySlug);

      if (!category) {
        setError(`Kategorie "${categorySlug}" nebyla nalezena`);
        setLoading(false);
        return;
      }

      // Get templates for this category
      const response = await api.get('/api/v1/document-management/templates', {
        params: {
          category_id: category.id,
          is_active: true
        }
      });

      setTemplates(response.data);

      // Auto-select default template
      const defaultTemplate = response.data.find(t => t.is_default);
      if (defaultTemplate) {
        setSelectedTemplateId(defaultTemplate.id);
      } else if (response.data.length > 0) {
        setSelectedTemplateId(response.data[0].id);
      }
    } catch (err) {
      console.error('Error loading templates:', err);
      setError('Chyba při načítání šablon: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedTemplateId) {
      setError('Vyberte šablonu');
      return;
    }

    setGenerating(true);
    setError(null);
    setSuccess(false);
    setGeneratedPdf(null);

    try {
      let endpoint;
      let requestData = {
        template_id: selectedTemplateId,
        save_to_storage: true
      };

      // Select correct endpoint based on entity type
      if (entityType === 'invoice') {
        endpoint = `/api/v1/document-management/invoices/${entityId}/generate-pdf`;
      } else if (entityType === 'deal') {
        endpoint = `/api/v1/document-management/deals/${entityId}/generate-quote`;
      } else {
        throw new Error(`Nepodporovaný typ entity: ${entityType}`);
      }

      const response = await api.post(endpoint, requestData);

      setGeneratedPdf(response.data);
      setSuccess(true);

      // Auto-download PDF
      if (response.data.pdf_base64) {
        downloadPdf(response.data.pdf_base64, response.data.filename);
      }
    } catch (err) {
      console.error('Error generating document:', err);
      setError('Chyba při generování dokumentu: ' + (err.response?.data?.detail || err.message));
    } finally {
      setGenerating(false);
    }
  };

  const downloadPdf = (base64Data, filename) => {
    try {
      // Decode base64 and create blob
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || 'document.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading PDF:', err);
      setError('Chyba při stahování PDF');
    }
  };

  const getEntityTitle = () => {
    switch (entityType) {
      case 'invoice':
        return `Faktura ${entity?.invoice_number || ''}`;
      case 'deal':
        return `Nabídka ${entity?.deal_number || entity?.title || ''}`;
      case 'contract':
        return `Smlouva ${entity?.contract_number || ''}`;
      default:
        return 'Dokument';
    }
  };

  const getDocumentType = () => {
    switch (entityType) {
      case 'invoice':
        return 'faktury';
      case 'deal':
        return 'cenové nabídky';
      case 'contract':
        return 'smlouvy';
      default:
        return 'dokumentu';
    }
  };

  return (
    <Modal show={open} onClose={onClose} size="lg">
      <ModalHeader>
        Generovat {getDocumentType()}
      </ModalHeader>
      <ModalBody>
        <div className="space-y-4">
          {/* Entity Info */}
          <Alert color="info">
            <div className="flex items-center gap-2">
              <HiDocument className="h-5 w-5" />
              <div>
                <span className="font-medium">{getEntityTitle()}</span>
                <p className="text-xs mt-1">
                  Vyberte šablonu a vygenerujte PDF dokument
                </p>
              </div>
            </div>
          </Alert>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-8">
              <Spinner size="lg" />
              <p className="mt-2 text-sm text-gray-500">Načítání šablon...</p>
            </div>
          )}

          {/* Template Selection */}
          {!loading && templates.length > 0 && (
            <div>
              <Label>Vyberte šablonu *</Label>
              <Select
                value={selectedTemplateId || ''}
                onChange={(e) => setSelectedTemplateId(parseInt(e.target.value))}
                required
              >
                <option value="">-- Vyberte šablonu --</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name} {template.is_default ? '(Výchozí)' : ''} - v{template.version}
                  </option>
                ))}
              </Select>

              {selectedTemplateId && (
                <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                  {templates.find(t => t.id === selectedTemplateId)?.description}
                </div>
              )}
            </div>
          )}

          {/* No Templates */}
          {!loading && templates.length === 0 && (
            <Alert color="warning">
              <HiExclamation className="h-5 w-5" />
              <div>
                <span className="font-medium">Žádné šablony</span>
                <p className="text-sm mt-1">
                  Pro kategorii "{getCategorySlug()}" nejsou k dispozici žádné aktivní šablony.
                  Vytvořte šablonu v sekci "Šablony dokumentů".
                </p>
              </div>
            </Alert>
          )}

          {/* Error */}
          {error && (
            <Alert color="failure">
              <span className="font-medium">Chyba!</span> {error}
            </Alert>
          )}

          {/* Success */}
          {success && generatedPdf && (
            <Alert color="success">
              <div className="flex items-start gap-2">
                <HiCheckCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="font-medium">Dokument úspěšně vygenerován!</span>
                  <div className="mt-2 space-y-1 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-600">Šablona:</span>
                      <Badge color="purple">#{generatedPdf.template_id}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-600">Velikost:</span>
                      <Badge color="info">
                        {(generatedPdf.size_bytes / 1024).toFixed(2)} KB
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-600">Soubor:</span>
                      <code className="text-xs bg-gray-100 dark:bg-gray-700 px-1 rounded">
                        {generatedPdf.filename}
                      </code>
                    </div>
                    {generatedPdf.document_id && (
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">Uloženo v databázi:</span>
                        <Badge color="success">ID: {generatedPdf.document_id}</Badge>
                      </div>
                    )}
                  </div>
                  <Button
                    size="xs"
                    color="success"
                    className="mt-3"
                    onClick={() => downloadPdf(generatedPdf.pdf_base64, generatedPdf.filename)}
                  >
                    <HiDownload className="mr-1 h-4 w-4" />
                    Stáhnout znovu
                  </Button>
                </div>
              </div>
            </Alert>
          )}
        </div>
      </ModalBody>
      <ModalFooter>
        <Button color="gray" onClick={onClose}>
          {success ? 'Zavřít' : 'Zrušit'}
        </Button>
        {!success && (
          <Button
            color="blue"
            onClick={handleGenerate}
            disabled={!selectedTemplateId || generating || loading}
          >
            {generating ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Generuji...
              </>
            ) : (
              <>
                <HiDownload className="mr-2 h-5 w-5" />
                Generovat PDF
              </>
            )}
          </Button>
        )}
      </ModalFooter>
    </Modal>
  );
};
