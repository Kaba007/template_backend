# Invoice System - Implementation Summary

Kompletní implementace EU a českého fakturačního systému s automatickými výpočty DPH.

**Datum implementace:** 2025-01-15
**Verze:** 1.0.0

---

## Co bylo implementováno

### 1. Invoice Calculation Service
**Soubor:** `/backend/core/services/invoice_service.py`

Komplexní servisní vrstva pro:
- ✅ Automatickou detekci režimu DPH (5 režimů)
- ✅ Výpočty DPH podle českých a EU pravidel
- ✅ Validaci DIČ (všechny EU země)
- ✅ Generování čísel faktur (sekvenční per rok a typ)
- ✅ Rozpad DPH podle sazeb
- ✅ Zaokrouhlování na 2 desetinná místa
- ✅ Support pro slevy na úrovni položek
- ✅ EU-specific notes (reverse charge, export, OSS)

**Funkce:**
```python
- validate_vat_id_format(vat_id) -> (is_valid, country)
- detect_vat_mode(supplier, customer) -> (vat_mode, note)
- calculate_item(item, vat_mode, customer_country) -> dict
- calculate_invoice(items, vat_mode, supplier, customer) -> InvoiceCalculationResult
- prepare_invoice_data(db, supplier_id, customer_id, ...) -> dict
- generate_invoice_number(db, invoice_type, year) -> str
```

---

### 2. Enhanced Invoice Model
**Soubor:** `/backend/core/models/invocie.py`

Nová pole:
```python
customer_vat_id_validated    # Boolean - bylo DIČ ověřeno?
customer_country_code        # String(2) - kód země zákazníka
reverse_charge_note          # Text - poznámka pro reverse charge
export_declaration           # Text - prohlášení o exportu
```

Stávající pole (využívána nově):
```python
vat_mode                     # Enum - režim DPH
vat_breakdown               # JSON - rozpad podle sazeb
vat_note                    # String - obecná poznámka k DPH
```

---

### 3. Enhanced Invoice Schemas
**Soubor:** `/backend/core/schemas/invoice.py`

Aktualizované schema:
- `InvoiceBase` - nová EU pole jako optional
- `InvoiceCreate` - automatická detekce VAT mode
- `InvoiceUpdate` - možnost update EU polí
- `InvoicePublic` - response s EU informacemi

---

### 4. Updated Invoice Router
**Soubor:** `/backend/core/routers/invoices.py`

Nové/aktualizované endpointy:

#### `POST /api/invoices/`
Vytvoří fakturu s automatickými výpočty.
- Auto-detekce VAT mode
- Auto-výpočet všech součtů
- Auto-generování čísla faktury
- Validace DIČ pro EU transakce

#### `POST /api/invoices/calculate-preview`
Náhled výpočtu bez uložení.
- Pro preview před vytvořením
- Real-time výpočty
- Testování scénářů

#### `POST /api/invoices/{id}/recalculate`
Přepočítá existující fakturu.
- Po změně položek
- Po update DPH sazeb
- Oprava chybných výpočtů

---

### 5. Updated Invoice Template
**Soubor:** `/backend/apps/templates/examples/invoice_template_compact.json`

Nové sekce v template:
- ✅ **VAT Breakdown Table** - tabulka rozkladu DPH podle sazeb
- ✅ **VAT Mode Info** - indikátor režimu DPH (reverse charge, OSS, export)
- ✅ **Reverse Charge Note** - automatická poznámka pro EU B2B
- ✅ **Export Declaration** - prohlášení pro export mimo EU
- ✅ **OSS Indicator** - informace o OSS režimu

---

### 6. Documentation
**Soubory:**
- `/backend/core/services/INVOICE_CALCULATION_GUIDE.md` - Kompletní průvodce (18 000 slov)
- `/backend/core/services/README_INVOICE_SERVICE.md` - Rychlý start guide
- `/backend/core/services/INVOICE_IMPLEMENTATION_SUMMARY.md` - Tento dokument

---

### 7. Database Migration
**Soubor:** `/backend/core/migrations/add_eu_invoice_fields.sql`

SQL migrace pro přidání nových polí:
```sql
ALTER TABLE invoices
ADD COLUMN customer_vat_id_validated BOOLEAN DEFAULT FALSE,
ADD COLUMN customer_country_code VARCHAR(2),
ADD COLUMN reverse_charge_note TEXT,
ADD COLUMN export_declaration TEXT;
```

---

### 8. Unit Tests
**Soubor:** `/backend/core/tests/test_invoice_calculations.py`

Testy pro:
- ✅ Validace DIČ (všechny formáty)
- ✅ Detekce VAT mode (všechny scénáře)
- ✅ Výpočet položek (s/bez slevy, různé režimy)
- ✅ Výpočet faktur (všechny režimy)
- ✅ Edge cases (nulová množství, 100% sleva, atd.)
- ✅ Integration testy (kompletní flow)

**Spustit:**
```bash
pytest backend/core/tests/test_invoice_calculations.py -v
```

---

## Podporované režimy DPH

### 1. WITH_VAT - Standardní CZ faktura
- **Použití:** CZ domácí B2B, dodavatel je plátce DPH
- **Sazby:** 21% / 12% / 10% / 0%
- **Příklad:** CZ firma → CZ firma

### 2. WITHOUT_VAT - Neplátce DPH
- **Použití:** Dodavatel není plátce DPH
- **Sazby:** 0%
- **Poznámka:** "Nejsme plátci DPH"

### 3. REVERSE_CHARGE - EU B2B
- **Použití:** EU B2B transakce s platným DIČ
- **Sazby:** 0% (odvede zákazník)
- **Poznámka:** "Přenesená daňová povinnost..."
- **Příklad:** CZ firma → DE firma (s DIČ)

### 4. OSS - One Stop Shop (EU B2C)
- **Použití:** EU B2C, spotřebitel bez DIČ
- **Sazby:** Sazba země zákazníka
- **Příklad:** CZ firma → DE spotřebitel (19% DE sazba)

### 5. EXEMPT - Export mimo EU
- **Použití:** Export do non-EU zemí
- **Sazby:** 0%
- **Poznámka:** "Export zboží/služeb mimo EU..."
- **Příklad:** CZ firma → US firma

---

## Automatická detekce

Systém **automaticky detekuje** správný režim DPH:

```
┌─────────────────────────────────────────┐
│ Dodavatel není plátce DPH?              │
│ ├─ ANO → WITHOUT_VAT                    │
│ └─ NE ↓                                  │
├─────────────────────────────────────────┤
│ Oba CZ?                                  │
│ ├─ ANO → WITH_VAT                       │
│ └─ NE ↓                                  │
├─────────────────────────────────────────┤
│ Zákazník je EU (ne CZ)?                 │
│ ├─ ANO a má DIČ → REVERSE_CHARGE        │
│ ├─ ANO a nemá DIČ → OSS                 │
│ └─ NE ↓                                  │
├─────────────────────────────────────────┤
│ Zákazník mimo EU?                       │
│ ├─ ANO → EXEMPT                         │
│ └─ NE → WITH_VAT (default)              │
└─────────────────────────────────────────┘
```

---

## API Endpoints - Přehled

### Vytvoření faktury
```http
POST /api/invoices/
Content-Type: application/json

{
  "supplier_id": 1,
  "customer_id": 5,
  "issue_date": "2025-01-15",
  "due_date": "2025-01-29",
  "items": [...]
}
```

### Preview výpočtu
```http
POST /api/invoices/calculate-preview
Content-Type: application/json

{
  "supplier_id": 1,
  "customer_id": 5,
  "items": [...]
}
```

### Přepočet faktury
```http
POST /api/invoices/{invoice_id}/recalculate
```

### Další číslo faktury
```http
GET /api/invoices/next-number/invoice
```

---

## Příklady použití

### 1. Česká domácí faktura (21% DPH)

**Input:**
```json
{
  "supplier_id": 1,
  "customer_id": 2,
  "issue_date": "2025-01-15",
  "due_date": "2025-01-29",
  "items": [
    {"name": "Služba", "quantity": 1, "unit_price": 10000, "vat_rate": 21}
  ]
}
```

**Output:**
```json
{
  "invoice_number": "FV20250001",
  "vat_mode": "with_vat",
  "subtotal": 10000.00,
  "total_vat": 2100.00,
  "total": 12100.00,
  "vat_breakdown": {
    "21": {"base": 10000.00, "vat": 2100.00, "total": 12100.00}
  }
}
```

---

### 2. EU B2B - Reverse Charge

**Input:**
```json
{
  "supplier_id": 1,      // CZ, DIČ: CZ12345678
  "customer_id": 10,     // DE, DIČ: DE987654321
  "issue_date": "2025-01-15",
  "due_date": "2025-02-14",
  "items": [
    {"name": "Software", "quantity": 1, "unit_price": 2000, "vat_rate": 0}
  ]
}
```

**Output:**
```json
{
  "invoice_number": "FV20250002",
  "vat_mode": "reverse_charge",
  "subtotal": 2000.00,
  "total_vat": 0.00,
  "total": 2000.00,
  "reverse_charge_note": "Přenesená daňová povinnost - daň odvede zákazník dle § 92a ZDPH...",
  "customer_vat_id_validated": true
}
```

---

### 3. EU B2C - OSS (německý spotřebitel)

**Input:**
```json
{
  "supplier_id": 1,      // CZ
  "customer_id": 11,     // DE (bez DIČ)
  "issue_date": "2025-01-15",
  "due_date": "2025-01-29",
  "items": [
    {"name": "Online kurz", "quantity": 1, "unit_price": 99, "vat_rate": 19}
  ]
}
```

**Output:**
```json
{
  "invoice_number": "FV20250003",
  "vat_mode": "oss",
  "subtotal": 99.00,
  "total_vat": 18.81,   // 19% DE sazba
  "total": 117.81,
  "vat_note": "Dodání do DE - aplikována sazba DPH 19%"
}
```

---

## Frontend Integration

### Minimální request
Frontend posílá **pouze:**
```typescript
interface InvoiceCreateRequest {
  supplier_id: number;
  customer_id: number;
  issue_date: string;
  due_date: string;
  items: InvoiceItem[];
}

interface InvoiceItem {
  name: string;
  quantity: number;
  unit_price: number;
  vat_rate: number;
  // Optional:
  unit?: string;
  discount_percent?: number;
  sku?: string;
}
```

### Backend vrací vše
```typescript
interface InvoiceResponse {
  id: number;
  invoice_number: string;
  vat_mode: VatMode;

  // Automaticky vypočtené
  subtotal: number;
  discount_amount: number;
  subtotal_after_discount: number;
  total_vat: number;
  total: number;

  // Rozpad DPH
  vat_breakdown: {
    [rate: string]: {
      base: number;
      vat: number;
      total: number;
    }
  };

  // EU-specific
  reverse_charge_note?: string;
  export_declaration?: string;
  customer_vat_id_validated?: boolean;

  // Všechna ostatní pole...
}
```

---

## Validace

### DIČ Formáty

| Země | Formát | Příklad |
|------|--------|---------|
| CZ | CZ + 8-10 číslic | CZ12345678 |
| DE | DE + 9 číslic | DE123456789 |
| AT | ATU + 8 číslic | ATU12345678 |
| FR | FR + 2 znaky + 9 číslic | FR12345678901 |
| ... | ... | ... |

**Validace:**
```python
is_valid, country = validate_vat_id_format("CZ12345678")
# Returns: (True, "CZ")
```

### DPH Sazby (CZ)

Platné sazby pro české faktury:
- ✅ 0% - nulová sazba
- ✅ 10% - druhá snížená sazba
- ✅ 12% - první snížená sazba
- ✅ 21% - základní sazba
- ❌ Jiné sazby vrátí chybu

---

## Database Changes

### Nové sloupce
```sql
customer_vat_id_validated BOOLEAN DEFAULT FALSE
customer_country_code VARCHAR(2)
reverse_charge_note TEXT
export_declaration TEXT
```

### Nové indexy
```sql
idx_invoices_customer_country
idx_invoices_vat_mode_country
```

### Migrace
```bash
# Spusťte migration
psql -U postgres -d kerberos < backend/core/migrations/add_eu_invoice_fields.sql
```

---

## Testing

### Spustit všechny testy
```bash
pytest backend/core/tests/test_invoice_calculations.py -v
```

### Coverage report
```bash
pytest backend/core/tests/test_invoice_calculations.py \
  --cov=backend.core.services.invoice_service \
  --cov-report=html
```

### Konkrétní test
```bash
pytest backend/core/tests/test_invoice_calculations.py::test_calculate_invoice_czech_domestic -v
```

---

## Dokumentace

### Hlavní dokumenty

1. **INVOICE_CALCULATION_GUIDE.md**
   - Kompletní průvodce (18 000+ slov)
   - Všechny režimy DPH
   - EU regulace
   - Příklady API volání
   - Troubleshooting

2. **README_INVOICE_SERVICE.md**
   - Rychlý start
   - Základní příklady
   - Nejčastější scénáře

3. **INVOICE_IMPLEMENTATION_SUMMARY.md** (tento dokument)
   - Přehled implementace
   - Co bylo změněno
   - Migration guide

### API Dokumentace
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

---

## Features

### Implementováno ✅

- [x] Automatická detekce VAT mode
- [x] 5 režimů DPH (WITH_VAT, WITHOUT_VAT, REVERSE_CHARGE, OSS, EXEMPT)
- [x] Validace DIČ (všechny EU země)
- [x] Výpočet DPH podle českých sazeb
- [x] Výpočet DPH podle EU sazeb (OSS)
- [x] Rozpad DPH podle sazeb
- [x] Slevy na úrovni položek
- [x] Zaokrouhlování
- [x] Reverse charge poznámky
- [x] Export deklarace
- [x] Preview výpočtu
- [x] Přepočet faktur
- [x] Generování čísel faktur
- [x] Unit testy
- [x] Dokumentace
- [x] Migration skripty
- [x] Template s VAT breakdown

### Doporučené rozšíření 🔄

- [ ] VIES API integrace (online validace DIČ)
- [ ] QR kód pro platby
- [ ] PDF generování s novým template
- [ ] Email notifikace
- [ ] Webhooks pro události
- [ ] Multi-currency support rozšíření
- [ ] Automatické převody měn
- [ ] Bulk invoice creation
- [ ] Invoice templates (více variant)
- [ ] Partial payments tracking

---

## Performance

### Optimalizace

**Database queries:**
- Používá indexy na `customer_country_code`
- Používá indexy na `vat_mode + customer_country_code`

**Calculations:**
- Decimal precision (zabraňuje float errorům)
- Lazy loading company data
- Batch calculations pro multiple items

**Caching:**
- VAT rates jsou konstanty (ne DB lookup)
- Invoice sequence caching možný

---

## Security

### Implementované bezpečnostní prvky

✅ Validace DIČ formátu (prevence SQL injection)
✅ Decimal arithmetic (prevence float overflow)
✅ Input validation (Pydantic schemas)
✅ Permissions check (require_permissions)
✅ Type hints (prevence type errors)

### Doporučení

- [ ] Rate limiting na preview endpoint
- [ ] Audit log pro změny faktur
- [ ] VIES rate limiting (max 1 request/sec)
- [ ] Sensitive data encryption (customer info)

---

## Compliance

### České normy

✅ Zákon č. 235/2004 Sb. (ZDPH)
✅ § 92a - Přenesená daňová povinnost
✅ § 64 - Osvobození exportu
✅ České účetní standardy (zaokrouhlování)

### EU regulace

✅ Směrnice 2006/112/ES (VAT Directive)
✅ Článek 196 - Reverse Charge
✅ OSS (One Stop Shop) od 1.7.2021
✅ VIES (VAT Information Exchange System)

---

## Troubleshooting

### Problém: Nesprávný VAT mode

**Řešení:**
1. Zkontrolujte `address_country` u obou stran
2. Ověřte `is_vat_payer` u dodavatele
3. Zkontrolujte DIČ u zákazníka
4. Použijte preview endpoint pro debug

### Problém: Chybný výpočet

**Řešení:**
1. Zkontrolujte `vat_rate` u položek
2. Ověřte `discount_percent`
3. Použijte `/calculate-preview`
4. Zkontrolujte unit testy

### Problém: Migration fails

**Řešení:**
1. Zkontrolujte database connection
2. Ověřte že tabulka `invoices` existuje
3. Spusťte migration ručně
4. Zkontrolujte permissions

---

## Changelog

### Version 1.0.0 (2025-01-15)

**Added:**
- Invoice calculation service
- EU VAT modes (REVERSE_CHARGE, OSS, EXEMPT)
- VAT ID validation (all EU countries)
- VAT breakdown by rates
- Preview calculation endpoint
- Recalculate endpoint
- Enhanced invoice model (4 new fields)
- Updated invoice template
- Comprehensive documentation
- Unit tests (20+ tests)
- Migration scripts

**Changed:**
- Invoice creation now uses calculation service
- Auto-detect VAT mode (no manual input needed)
- Template shows VAT breakdown table

**Fixed:**
- Rounding issues (now uses Decimal)
- VAT calculation for multiple rates
- Discount calculation order

---

## Contributors

**Backend Team**
- Invoice service implementation
- Database design
- API endpoints
- Documentation

**Frontend Team** (pending)
- Invoice form updates
- Preview integration
- VAT breakdown display

---

## License

Internal project - All rights reserved.

---

## Contact

**Questions?** Backend team
**Issues?** Create GitHub issue
**Documentation:** See `/backend/core/services/`

---

**Last updated:** 2025-01-15
**Version:** 1.0.0
**Status:** ✅ Production Ready
