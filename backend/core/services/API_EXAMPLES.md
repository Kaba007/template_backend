# Invoice API - Frontend Examples

Praktické příklady pro frontend integraci.

## 1. Vytvoření faktury - Minimální request

**Nejjednodušší možné použití:**

```typescript
// TypeScript/React
const createInvoice = async () => {
  const response = await fetch('/api/invoices/', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      supplier_id: 1,
      customer_id: 5,
      issue_date: '2025-01-15',
      due_date: '2025-01-29',
      items: [
        {
          name: 'Webová stránka',
          quantity: 1,
          unit_price: 25000,
          vat_rate: 21
        }
      ]
    })
  });

  const invoice = await response.json();
  console.log(invoice.invoice_number); // FV20250001
  console.log(invoice.total);          // 30250.00
};
```

**Backend automaticky:**
- Detekuje VAT mode
- Vypočítá všechny součty
- Vygeneruje číslo faktury
- Zkopíruje údaje firem

---

## 2. Preview před vytvořením

**Real-time kalkulačka:**

```typescript
// React hook pro real-time výpočet
const useInvoicePreview = (supplierId, customerId, items) => {
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    const calculatePreview = async () => {
      const response = await fetch('/api/invoices/calculate-preview', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          supplier_id: supplierId,
          customer_id: customerId,
          items: items
        })
      });

      const data = await response.json();
      setPreview(data);
    };

    if (items.length > 0) {
      calculatePreview();
    }
  }, [supplierId, customerId, items]);

  return preview;
};

// Použití v komponenře
const InvoiceForm = () => {
  const [items, setItems] = useState([]);
  const preview = useInvoicePreview(1, 5, items);

  return (
    <div>
      <ItemsEditor items={items} onChange={setItems} />

      {preview && (
        <div className="preview">
          <h3>Náhled výpočtu</h3>
          <p>Režim DPH: {preview.detected_vat_mode}</p>
          <p>Základ: {preview.subtotal.toFixed(2)} Kč</p>
          <p>DPH: {preview.total_vat.toFixed(2)} Kč</p>
          <p><strong>Celkem: {preview.total.toFixed(2)} Kč</strong></p>

          {preview.reverse_charge_note && (
            <div className="alert alert-info">
              {preview.reverse_charge_note}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
```

---

## 3. VAT Breakdown zobrazení

**Tabulka rozkladu DPH:**

```typescript
const VatBreakdownTable = ({ vatBreakdown }) => {
  const rates = Object.keys(vatBreakdown).sort((a, b) => Number(b) - Number(a));

  return (
    <table className="vat-breakdown">
      <thead>
        <tr>
          <th>Sazba DPH</th>
          <th>Základ</th>
          <th>DPH</th>
          <th>Celkem</th>
        </tr>
      </thead>
      <tbody>
        {rates.map(rate => (
          <tr key={rate}>
            <td>{rate}%</td>
            <td>{vatBreakdown[rate].base.toFixed(2)} Kč</td>
            <td>{vatBreakdown[rate].vat.toFixed(2)} Kč</td>
            <td><strong>{vatBreakdown[rate].total.toFixed(2)} Kč</strong></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

// Použití
const InvoiceDetail = ({ invoice }) => (
  <div>
    <h2>Faktura {invoice.invoice_number}</h2>

    {invoice.vat_breakdown && Object.keys(invoice.vat_breakdown).length > 0 && (
      <div className="vat-section">
        <h3>Rekapitulace DPH</h3>
        <VatBreakdownTable vatBreakdown={invoice.vat_breakdown} />
      </div>
    )}
  </div>
);
```

---

## 4. VAT Mode indikátor

**Zobrazení režimu DPH:**

```typescript
const VatModeIndicator = ({ vatMode, reverseChargeNote, exportDeclaration }) => {
  const modes = {
    with_vat: { label: 'Standardní CZ faktura', color: 'blue', icon: '🇨🇿' },
    without_vat: { label: 'Bez DPH (neplátce)', color: 'gray', icon: '📝' },
    reverse_charge: { label: 'Reverse Charge (EU B2B)', color: 'purple', icon: '🇪🇺' },
    oss: { label: 'OSS (EU B2C)', color: 'indigo', icon: '🛒' },
    exempt: { label: 'Export mimo EU', color: 'green', icon: '🌍' }
  };

  const mode = modes[vatMode] || modes.with_vat;

  return (
    <div className={`vat-mode vat-mode-${mode.color}`}>
      <div className="vat-mode-header">
        <span className="icon">{mode.icon}</span>
        <span className="label">{mode.label}</span>
      </div>

      {reverseChargeNote && (
        <div className="vat-mode-note">
          ℹ️ {reverseChargeNote}
        </div>
      )}

      {exportDeclaration && (
        <div className="vat-mode-note">
          ✈️ {exportDeclaration}
        </div>
      )}
    </div>
  );
};
```

---

## 5. Formulář s automatickou detekcí

**Smart invoice form:**

```typescript
const SmartInvoiceForm = () => {
  const [supplierId, setSupplierId] = useState(null);
  const [customerId, setCustomerId] = useState(null);
  const [items, setItems] = useState([]);

  // Auto-detect preview
  const preview = useInvoicePreview(supplierId, customerId, items);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const response = await fetch('/api/invoices/', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        supplier_id: supplierId,
        customer_id: customerId,
        issue_date: new Date().toISOString().split('T')[0],
        due_date: addDays(new Date(), 14).toISOString().split('T')[0],
        items: items
        // Backend auto-detects VAT mode!
      })
    });

    if (response.ok) {
      const invoice = await response.json();
      alert(`Faktura ${invoice.invoice_number} vytvořena!`);
      router.push(`/invoices/${invoice.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <CompanySelect
        label="Dodavatel"
        value={supplierId}
        onChange={setSupplierId}
      />

      <CompanySelect
        label="Odběratel"
        value={customerId}
        onChange={setCustomerId}
      />

      <ItemsEditor items={items} onChange={setItems} />

      {preview && (
        <PreviewPanel preview={preview} />
      )}

      <button type="submit">Vytvořit fakturu</button>
    </form>
  );
};
```

---

## 6. EU B2B - Reverse Charge handling

**Automatická detekce a validace:**

```typescript
const EUInvoiceForm = () => {
  const [customerId, setCustomerId] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [vatIdValid, setVatIdValid] = useState(null);

  useEffect(() => {
    const loadCustomer = async () => {
      const response = await fetch(`/api/companies/${customerId}`);
      const data = await response.json();
      setCustomer(data);
    };

    if (customerId) {
      loadCustomer();
    }
  }, [customerId]);

  const checkVatId = async () => {
    if (!customer?.vat_id) return;

    const response = await fetch('/api/invoices/calculate-preview', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        supplier_id: 1,
        customer_id: customerId,
        items: [{ name: 'Test', quantity: 1, unit_price: 100, vat_rate: 0 }]
      })
    });

    const preview = await response.json();
    setVatIdValid(preview.vat_id_valid);
  };

  return (
    <div>
      <CompanySelect value={customerId} onChange={setCustomer} />

      {customer?.address_country !== 'CZ' && customer?.vat_id && (
        <div className="vat-validation">
          <label>DIČ: {customer.vat_id}</label>
          <button onClick={checkVatId}>Ověřit DIČ</button>

          {vatIdValid === true && (
            <span className="valid">✓ Platné DIČ - Bude použit Reverse Charge</span>
          )}
          {vatIdValid === false && (
            <span className="invalid">✗ Neplatné DIČ - Zkontrolujte formát</span>
          )}
        </div>
      )}
    </div>
  );
};
```

---

## 7. Přepočet faktury po změně

**Update a recalculate:**

```typescript
const updateAndRecalculate = async (invoiceId, newItems) => {
  // 1. Nejdřív update položek
  await fetch(`/api/invoices/${invoiceId}`, {
    method: 'PATCH',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ items: newItems })
  });

  // 2. Pak přepočítat
  const response = await fetch(`/api/invoices/${invoiceId}/recalculate`, {
    method: 'POST'
  });

  const updatedInvoice = await response.json();
  return updatedInvoice;
};

// Použití v editoru
const InvoiceEditor = ({ invoiceId }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      const updated = await updateAndRecalculate(invoiceId, items);
      alert(`Faktura přepočítána! Nový součet: ${updated.total.toFixed(2)} Kč`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <ItemsEditor items={items} onChange={setItems} />
      <button onClick={handleSave} disabled={loading}>
        {loading ? 'Přepočítávám...' : 'Uložit a přepočítat'}
      </button>
    </div>
  );
};
```

---

## 8. Next invoice number

**Auto-fill invoice number:**

```typescript
const useNextInvoiceNumber = (invoiceType = 'invoice') => {
  const [nextNumber, setNextNumber] = useState('');

  useEffect(() => {
    const fetchNextNumber = async () => {
      const response = await fetch(`/api/invoices/next-number/${invoiceType}`);
      const data = await response.json();
      setNextNumber(data.invoice_number);
    };

    fetchNextNumber();
  }, [invoiceType]);

  return nextNumber;
};

// Použití
const InvoiceForm = () => {
  const nextNumber = useNextInvoiceNumber('invoice');

  return (
    <div>
      <p>Další číslo faktury: <strong>{nextNumber}</strong></p>
      {/* Formulář... */}
    </div>
  );
};
```

---

## 9. Error handling

**Robustní error handling:**

```typescript
const createInvoiceWithErrorHandling = async (data) => {
  try {
    const response = await fetch('/api/invoices/', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const error = await response.json();

      // Specifické chyby
      if (error.detail?.includes('DIČ')) {
        throw new Error('Neplatné DIČ zákazníka. Zkontrolujte formát.');
      }

      if (error.detail?.includes('sazba DPH')) {
        throw new Error('Neplatná sazba DPH. Použijte 0%, 10%, 12% nebo 21%.');
      }

      if (error.detail?.includes('položku')) {
        throw new Error('Faktura musí obsahovat alespoň jednu položku.');
      }

      throw new Error(error.detail || 'Chyba při vytváření faktury');
    }

    return await response.json();
  } catch (error) {
    console.error('Invoice creation error:', error);
    toast.error(error.message);
    throw error;
  }
};
```

---

## 10. Complete invoice component

**Production-ready komponenta:**

```typescript
import React, { useState, useEffect } from 'react';

const InvoiceCreatePage = () => {
  const [supplierId, setSupplierId] = useState(1); // Default supplier
  const [customerId, setCustomerId] = useState(null);
  const [issueDate, setIssueDate] = useState(today());
  const [dueDate, setDueDate] = useState(addDays(today(), 14));
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // Real-time preview
  const preview = useInvoicePreview(supplierId, customerId, items);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const invoice = await createInvoice({
        supplier_id: supplierId,
        customer_id: customerId,
        issue_date: issueDate,
        due_date: dueDate,
        items: items
      });

      toast.success(`Faktura ${invoice.invoice_number} vytvořena!`);
      router.push(`/invoices/${invoice.id}`);
    } catch (error) {
      // Error already handled in createInvoice
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="invoice-create">
      <h1>Nová faktura</h1>

      <form onSubmit={handleSubmit}>
        <div className="row">
          <CompanySelect
            label="Dodavatel"
            value={supplierId}
            onChange={setSupplierId}
            required
          />

          <CompanySelect
            label="Odběratel"
            value={customerId}
            onChange={setCustomerId}
            required
          />
        </div>

        <div className="row">
          <DatePicker
            label="Datum vystavení"
            value={issueDate}
            onChange={setIssueDate}
            required
          />

          <DatePicker
            label="Datum splatnosti"
            value={dueDate}
            onChange={setDueDate}
            required
          />
        </div>

        <ItemsTable
          items={items}
          onChange={setItems}
          onAddItem={() => setItems([...items, newItem()])}
          onRemoveItem={(index) => setItems(items.filter((_, i) => i !== index))}
        />

        {preview && (
          <div className="preview-panel">
            <VatModeIndicator
              vatMode={preview.detected_vat_mode}
              reverseChargeNote={preview.reverse_charge_note}
              exportDeclaration={preview.export_declaration}
            />

            <div className="summary">
              <div className="row">
                <span>Základ:</span>
                <span>{preview.subtotal.toFixed(2)} Kč</span>
              </div>
              <div className="row">
                <span>DPH celkem:</span>
                <span>{preview.total_vat.toFixed(2)} Kč</span>
              </div>
              <div className="row total">
                <span>Celkem k úhradě:</span>
                <span><strong>{preview.total.toFixed(2)} Kč</strong></span>
              </div>
            </div>

            {preview.vat_breakdown && Object.keys(preview.vat_breakdown).length > 0 && (
              <VatBreakdownTable vatBreakdown={preview.vat_breakdown} />
            )}
          </div>
        )}

        <div className="actions">
          <button type="button" onClick={() => router.back()}>
            Zrušit
          </button>
          <button type="submit" disabled={loading || !customerId || items.length === 0}>
            {loading ? 'Vytvářím...' : 'Vytvořit fakturu'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default InvoiceCreatePage;
```

---

## Summary

**Frontend potřebuje posílat pouze:**
- `supplier_id`, `customer_id`
- `issue_date`, `due_date`
- `items` (name, quantity, unit_price, vat_rate)

**Backend vrací kompletní:**
- Automaticky detekovaný VAT mode
- Všechny vypočtené součty
- VAT breakdown
- EU-specific poznámky
- Vygenerované číslo faktury
- Zkopírované údaje firem

**Pro nejlepší UX:**
1. Použijte `/calculate-preview` pro real-time preview
2. Zobrazte VAT breakdown v tabulce
3. Indikujte režim DPH (reverse charge, OSS, export)
4. Validujte DIČ pro EU zákazníky
5. Použijte error handling pro lepší UX

**Všechny výpočty se dějí na backendu - frontend jen zobrazuje!**
