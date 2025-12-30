# API Examples - Document Templates

Tento soubor obsahuje příklady volání API pro práci s šablonami dokumentů a generování PDF.

## Obsah
1. [Vytvoření kategorie](#1-vytvoření-kategorie)
2. [Vytvoření šablony](#2-vytvoření-šablony)
3. [Renderování šablony s daty](#3-renderování-šablony-s-daty)
4. [Náhled šablony](#4-náhled-šablony)
5. [Generování PDF faktury](#5-generování-pdf-faktury)
6. [Generování PDF nabídky](#6-generování-pdf-nabídky)

---

## 1. Vytvoření kategorie

### Request
```http
POST /api/templates/categories
Content-Type: application/json
Authorization: Bearer {token}
```

```json
{
  "name": "Faktury",
  "slug": "invoices",
  "description": "Šablony pro faktury",
  "icon": "Receipt",
  "sort_order": 1,
  "default_page_settings": {
    "size": "A4",
    "orientation": "portrait",
    "margins": {
      "top": 20,
      "right": 20,
      "bottom": 20,
      "left": 20
    }
  }
}
```

### Response
```json
{
  "id": 1,
  "name": "Faktury",
  "slug": "invoices",
  "description": "Šablony pro faktury",
  "icon": "Receipt",
  "parent_id": null,
  "sort_order": 1,
  "default_page_settings": {
    "size": "A4",
    "orientation": "portrait",
    "margins": {
      "top": 20,
      "right": 20,
      "bottom": 20,
      "left": 20
    }
  },
  "created_at": "2024-01-15T10:30:00Z",
  "template_count": 0
}
```

---

## 2. Vytvoření šablony

### Request
```http
POST /api/templates/templates
Content-Type: application/json
Authorization: Bearer {token}
```

```json
{
  "name": "Základní faktura",
  "description": "Profesionální šablona faktury",
  "category_id": 1,
  "is_default": true,
  "template_json": {
    "components": [
      {
        "id": "header-title",
        "type": "text",
        "position": { "x": 0, "y": 0 },
        "props": {
          "content": "<h1>FAKTURA</h1>",
          "fontSize": 32,
          "fontWeight": "bold",
          "color": "#2563eb"
        }
      },
      {
        "id": "invoice-number",
        "type": "dynamicField",
        "position": { "x": 0, "y": 60 },
        "props": {
          "field": "invoice_number",
          "label": "Číslo faktury",
          "format": "text"
        }
      },
      {
        "id": "items-table",
        "type": "table",
        "position": { "x": 0, "y": 200 },
        "props": {
          "dataSource": "items",
          "showHeader": true,
          "columns": [
            {
              "title": "Položka",
              "dataIndex": "name",
              "width": "40%"
            },
            {
              "title": "Množství",
              "dataIndex": "quantity",
              "width": "15%"
            },
            {
              "title": "Cena",
              "dataIndex": "unit_price",
              "width": "20%"
            },
            {
              "title": "Celkem",
              "dataIndex": "item.quantity * item.unit_price",
              "width": "25%"
            }
          ]
        }
      }
    ]
  },
  "page_settings": {
    "size": "A4",
    "orientation": "portrait",
    "margins": {
      "top": 20,
      "right": 20,
      "bottom": 20,
      "left": 20
    }
  },
  "styles": {
    "primaryColor": "#2563eb",
    "fontFamily": "Arial",
    "fontSize": 12
  }
}
```

### Response
```json
{
  "id": 1,
  "name": "Základní faktura",
  "description": "Profesionální šablona faktury",
  "category_id": 1,
  "is_active": true,
  "is_default": true,
  "version": 1,
  "created_at": "2024-01-15T10:35:00Z",
  "updated_at": "2024-01-15T10:35:00Z",
  "created_by": 1,
  "template_json": { ... },
  "page_settings": { ... },
  "styles": { ... }
}
```

---

## 3. Renderování šablony s daty

### Request (HTML)
```http
POST /api/templates/templates/1/render
Content-Type: application/json
Authorization: Bearer {token}
```

```json
{
  "output_format": "html",
  "data": {
    "invoice_number": "FV2024001234",
    "issue_date": "2024-01-15",
    "due_date": "2024-01-29",
    "supplier_name": "Vaše Firma s.r.o.",
    "supplier_ico": "12345678",
    "supplier_address": "Hlavní 123, Praha 1",
    "customer_name": "Zákazník s.r.o.",
    "customer_ico": "87654321",
    "items": [
      {
        "name": "Webová aplikace - vývoj",
        "quantity": 40,
        "unit": "hod",
        "unit_price": 1500,
        "vat_rate": 21
      },
      {
        "name": "Hosting - 1 rok",
        "quantity": 1,
        "unit": "rok",
        "unit_price": 12000,
        "vat_rate": 21
      }
    ],
    "subtotal": 72000,
    "total_vat": 15120,
    "total": 87120,
    "currency": "CZK"
  }
}
```

### Response
```json
{
  "success": true,
  "format": "html",
  "template_id": 1,
  "html": "<!DOCTYPE html><html>... rendered HTML content ...</html>"
}
```

### Request (PDF)
```http
POST /api/templates/templates/1/render
Content-Type: application/json
Authorization: Bearer {token}
```

```json
{
  "output_format": "pdf",
  "data": {
    "invoice_number": "FV2024001234",
    "issue_date": "2024-01-15",
    "due_date": "2024-01-29",
    "supplier_name": "Vaše Firma s.r.o.",
    "customer_name": "Zákazník s.r.o.",
    "items": [ ... ],
    "total": 87120
  }
}
```

### Response
```json
{
  "success": true,
  "format": "pdf",
  "template_id": 1,
  "pdf_base64": "JVBERi0xLjQKJeLjz9MKMyAwIG9iaiA8PC9UeXBlL...",
  "size_bytes": 45678
}
```

---

## 4. Náhled šablony

Vygeneruje náhled s ukázkovými daty podle kategorie.

### Request
```http
POST /api/templates/templates/1/preview
Content-Type: application/json
Authorization: Bearer {token}
```

```json
{
  "output_format": "html"
}
```

### Response
```json
{
  "success": true,
  "format": "html",
  "template_id": 1,
  "html": "<!DOCTYPE html><html>... preview with sample data ...</html>"
}
```

---

## 5. Generování PDF faktury

Vygeneruje PDF z existující faktury v databázi.

### Request
```http
POST /api/templates/invoices/123/generate-pdf
Content-Type: application/json
Authorization: Bearer {token}
```

```json
{
  "template_id": 1,
  "save_to_storage": true
}
```

**Poznámka:** Pokud `template_id` není zadáno, použije se defaultní šablona pro kategorii "invoices".

### Response
```json
{
  "success": true,
  "format": "pdf",
  "template_id": 1,
  "pdf_base64": "JVBERi0xLjQKJeLjz9MKMyAwIG9iaiA8PC9UeXBlL...",
  "size_bytes": 52341,
  "filename": "invoice_FV2024001234.pdf",
  "document_id": 456
}
```

**Popis polí:**
- `pdf_base64`: Base64 encoded PDF soubor (lze rovnou stáhnout/zobrazit)
- `document_id`: ID uloženého dokumentu v MinIO (pro pozdější přístup)
- `filename`: Doporučený název souboru

---

## 6. Generování PDF nabídky

Vygeneruje PDF cenové nabídky z dealu.

### Request
```http
POST /api/templates/deals/789/generate-quote
Content-Type: application/json
Authorization: Bearer {token}
```

```json
{
  "template_id": 2,
  "save_to_storage": true
}
```

### Response
```json
{
  "success": true,
  "format": "pdf",
  "template_id": 2,
  "pdf_base64": "JVBERi0xLjQKJeLjz9MKMyAwIG9iaiA8PC9UeXBlL...",
  "size_bytes": 48912,
  "filename": "quote_OBJ2024-001.pdf",
  "document_id": 457
}
```

---

## Práce s PDF v JavaScriptu

### Stažení PDF ze base64

```javascript
// Funkce pro stažení PDF z base64 stringu
function downloadPDF(base64String, filename) {
  // Dekóduj base64
  const binaryString = window.atob(base64String);
  const bytes = new Uint8Array(binaryString.length);

  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  // Vytvoř Blob
  const blob = new Blob([bytes], { type: 'application/pdf' });

  // Vytvoř download link
  const link = document.createElement('a');
  link.href = window.URL.createObjectURL(blob);
  link.download = filename;
  link.click();

  // Uvolni paměť
  window.URL.revokeObjectURL(link.href);
}

// Použití
const response = await fetch('/api/templates/invoices/123/generate-pdf', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    template_id: 1,
    save_to_storage: true
  })
});

const data = await response.json();
downloadPDF(data.pdf_base64, data.filename);
```

### Zobrazení PDF v browseru

```javascript
// Zobraz PDF v novém okně
function showPDF(base64String) {
  const binaryString = window.atob(base64String);
  const bytes = new Uint8Array(binaryString.length);

  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);

  window.open(url, '_blank');
}

// Nebo zobraz v iframe
function showPDFInIframe(base64String, iframeId) {
  const iframe = document.getElementById(iframeId);
  iframe.src = `data:application/pdf;base64,${base64String}`;
}
```

### React hook pro generování PDF

```jsx
import { useState } from 'react';

export function useGeneratePDF() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const generateInvoicePDF = async (invoiceId, templateId = null) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/templates/invoices/${invoiceId}/generate-pdf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          template_id: templateId,
          save_to_storage: true
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }

      const data = await response.json();

      // Automaticky stáhni
      downloadPDF(data.pdf_base64, data.filename);

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { generateInvoicePDF, loading, error };
}

// Použití v komponentě
function InvoiceDetail({ invoiceId }) {
  const { generateInvoicePDF, loading } = useGeneratePDF();

  const handleDownload = async () => {
    await generateInvoicePDF(invoiceId);
  };

  return (
    <button onClick={handleDownload} disabled={loading}>
      {loading ? 'Generuji PDF...' : 'Stáhnout PDF'}
    </button>
  );
}
```

---

## Error Handling

### Error Response Format
```json
{
  "detail": "Template not found"
}
```

### Běžné chyby

**404 - Not Found**
```json
{
  "detail": "Template not found"
}
```

**400 - Bad Request**
```json
{
  "detail": "Template JSON is empty"
}
```

**500 - Internal Server Error**
```json
{
  "detail": "PDF generation failed: [error message]"
}
```

### Příklad error handlingu v JavaScriptu

```javascript
async function generatePDF(invoiceId) {
  try {
    const response = await fetch(`/api/templates/invoices/${invoiceId}/generate-pdf`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ save_to_storage: true })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to generate PDF');
    }

    const data = await response.json();
    downloadPDF(data.pdf_base64, data.filename);

  } catch (error) {
    console.error('PDF generation failed:', error);
    alert(`Chyba: ${error.message}`);
  }
}
```
