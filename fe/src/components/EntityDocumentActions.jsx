// src/components/EntityDocumentActions.jsx
// Example component showing how to add document generation to your invoice/deal pages

import { useState } from 'react';
import { Button, Dropdown } from 'flowbite-react';
import { HiDocument, HiDownload, HiEye } from 'react-icons/hi';
import { GenerateDocumentModal } from './GenerateDocumentModal';

/**
 * Component for document generation actions on invoices, deals, etc.
 *
 * Usage in your Invoice/Deal page:
 *
 * import { EntityDocumentActions } from '../components/EntityDocumentActions';
 *
 * // In your component:
 * <EntityDocumentActions
 *   entity={invoice}
 *   entityId={invoice.id}
 *   entityType="invoice"
 * />
 */
export const EntityDocumentActions = ({ entity, entityId, entityType }) => {
  const [generateModalOpen, setGenerateModalOpen] = useState(false);

  return (
    <>
      {/* Simple Button Version */}
      <Button
        size="sm"
        color="blue"
        onClick={() => setGenerateModalOpen(true)}
      >
        <HiDownload className="mr-2 h-4 w-4" />
        Generovat PDF
      </Button>

      {/* Or Dropdown Version (for more options) */}
      {/*
      <Dropdown
        label={
          <div className="flex items-center">
            <HiDocument className="mr-2 h-4 w-4" />
            Dokumenty
          </div>
        }
        dismissOnClick={false}
      >
        <Dropdown.Item onClick={() => setGenerateModalOpen(true)}>
          <HiDownload className="mr-2 h-4 w-4" />
          Generovat PDF
        </Dropdown.Item>
        <Dropdown.Item>
          <HiEye className="mr-2 h-4 w-4" />
          Zobrazit historii
        </Dropdown.Item>
      </Dropdown>
      */}

      {/* Modal */}
      <GenerateDocumentModal
        open={generateModalOpen}
        onClose={() => setGenerateModalOpen(false)}
        entity={entity}
        entityId={entityId}
        entityType={entityType}
      />
    </>
  );
};

/**
 * INTEGRATION EXAMPLES:
 *
 * 1. In Invoice Detail Page:
 * ============================
 * import { EntityDocumentActions } from '../components/EntityDocumentActions';
 *
 * function InvoiceDetailPage({ invoice }) {
 *   return (
 *     <div>
 *       <div className="flex justify-between items-center">
 *         <h1>Faktura {invoice.invoice_number}</h1>
 *         <EntityDocumentActions
 *           entity={invoice}
 *           entityId={invoice.id}
 *           entityType="invoice"
 *         />
 *       </div>
 *       // ... rest of invoice details
 *     </div>
 *   );
 * }
 *
 *
 * 2. In Deal Detail Page:
 * =======================
 * import { EntityDocumentActions } from '../components/EntityDocumentActions';
 *
 * function DealDetailPage({ deal }) {
 *   return (
 *     <div>
 *       <div className="flex justify-between items-center">
 *         <h1>Objednávka {deal.deal_number}</h1>
 *         <EntityDocumentActions
 *           entity={deal}
 *           entityId={deal.id}
 *           entityType="deal"
 *         />
 *       </div>
 *       // ... rest of deal details
 *     </div>
 *   );
 * }
 *
 *
 * 3. In DataTable Custom Actions:
 * ================================
 * const tableConfig = {
 *   // ... your config
 *   customActions: [
 *     {
 *       label: 'Generovat PDF',
 *       icon: HiDownload,
 *       onClick: (row) => {
 *         // Open modal for this row
 *         setSelectedInvoice(row);
 *         setGenerateModalOpen(true);
 *       }
 *     }
 *   ]
 * };
 *
 * // Then in your component:
 * <GenerateDocumentModal
 *   open={generateModalOpen}
 *   onClose={() => setGenerateModalOpen(false)}
 *   entity={selectedInvoice}
 *   entityId={selectedInvoice?.id}
 *   entityType="invoice"
 * />
 *
 *
 * 4. In TabbedFormModal (Edit Modal):
 * ====================================
 * // Add button in modal footer
 * <ModalFooter>
 *   <EntityDocumentActions
 *     entity={formData}
 *     entityId={currentId}
 *     entityType="invoice"
 *   />
 *   <Button onClick={handleSave}>Uložit</Button>
 * </ModalFooter>
 */
