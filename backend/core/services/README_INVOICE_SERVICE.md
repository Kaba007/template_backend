# Invoice Service - Quick Start

Rychlý průvodce použitím Invoice Calculation Service.

## Základní použití

### 1. Vytvoření české faktury s DPH

```python
from backend.core.services import invoice_service
from backend.core.models.invocie import InvoiceType

# Frontend posílá jen toto:
invoice_data = {
    "supplier_id": 1,
    "customer_id": 5,
    "issue_date": "2025-01-15",
    "due_date": "2025-01-29",
    "items": [
        {
            "name": "Webová stránka",
            "quantity": 1,
            "unit_price": 25000,
            "vat_rate": 21
        }
    ]
}

# Backend automaticky:
# - Detekuje režim DPH (WITH_VAT)
# - Vypočítá součty (základ: 25000, DPH: 5250, celkem: 30250)
# - Vygeneruje číslo faktury (FV20250001)
# - Zkopíruje údaje firem
```

**API volání:**
```bash
curl -X POST http://localhost:8000/api/invoices/ \
  -H "Content-Type: application/json" \
  -d '{
    "supplier_id": 1,
    "customer_id": 5,
    "issue_date": "2025-01-15",
    "due_date": "2025-01-29",
    "items": [
      {"name": "Webová stránka", "quantity": 1, "unit_price": 25000, "vat_rate": 21}
    ]
  }'
```

---

### 2. EU B2B faktura (Reverse Charge)

```python
# Stejný request jako výše, ale s EU zákazníkem
invoice_data = {
    "supplier_id": 1,        # CZ firma
    "customer_id": 10,       # DE firma s DIČ
    "issue_date": "2025-01-15",
    "due_date": "2025-02-14",
    "items": [
        {
            "name": "Software Development",
            "quantity": 40,
            "unit": "hours",
            "unit_price": 50,
            "vat_rate": 0  # Automaticky přepočteno na 0
        }
    ]
}

# Backend automaticky:
# - Detekuje REVERSE_CHARGE (zákazník má DE DIČ)
# - Nastaví DPH na 0%
# - Přidá poznámku "Reverse Charge..."
# - Validuje formát DIČ
```

**Výsledek:**
- Základ: 2000 EUR
- DPH: 0 EUR (odvede zákazník v DE)
- Celkem: 2000 EUR
- Poznámka: "Přenesená daňová povinnost..."

---

### 3. Preview výpočtu (před vytvořením)

```bash
curl -X POST http://localhost:8000/api/invoices/calculate-preview \
  -H "Content-Type: application/json" \
  -d '{
    "supplier_id": 1,
    "customer_id": 5,
    "items": [
      {"name": "Služba", "quantity": 10, "unit_price": 1000, "vat_rate": 21}
    ]
  }'
```

**Response:**
```json
{
  "subtotal": 10000.00,
  "total_vat": 2100.00,
  "total": 12100.00,
  "detected_vat_mode": "with_vat",
  "vat_breakdown": {
    "21": {"base": 10000.00, "vat": 2100.00, "total": 12100.00}
  },
  "items": [...]
}
```

---

### 4. Přepočet existující faktury

```bash
curl -X POST http://localhost:8000/api/invoices/123/recalculate \
  -H "Content-Type: application/json"
```

Přepočítá fakturu ID 123 s aktuálními položkami.

---

## Režimy DPH - Přehled

| Režim | Použití | DPH | Poznámka |
|-------|---------|-----|----------|
| `WITH_VAT` | CZ domácí B2B | 21% / 12% / 10% | Standardní faktura |
| `WITHOUT_VAT` | Neplátce DPH | 0% | "Nejsme plátci DPH" |
| `REVERSE_CHARGE` | EU B2B (s DIČ) | 0% | "Daň odvede zákazník" |
| `OSS` | EU B2C (bez DIČ) | Sazba země | "OSS - sazba DE 19%" |
| `EXEMPT` | Export mimo EU | 0% | "Export mimo EU" |

---

## Automatická detekce

Systém automaticky detekuje režim DPH na základě:

1. **Dodavatel není plátce DPH** → `WITHOUT_VAT`
2. **Oba CZ** → `WITH_VAT`
3. **Zákazník EU + má DIČ** → `REVERSE_CHARGE`
4. **Zákazník EU + nemá DIČ** → `OSS`
5. **Zákazník mimo EU** → `EXEMPT`

**Není potřeba posílat `vat_mode`!** Systém to určí sám.

---

## Příklady scénářů

### Scénář 1: Česká firma → Česká firma (plátce DPH)

```json
{
  "supplier": {"country": "CZ", "is_vat_payer": true},
  "customer": {"country": "CZ"}
}
```
**Výsledek:** `WITH_VAT`, sazba 21%

---

### Scénář 2: Česká firma → Německá firma (s DIČ)

```json
{
  "supplier": {"country": "CZ", "vat_id": "CZ12345678"},
  "customer": {"country": "DE", "vat_id": "DE987654321"}
}
```
**Výsledek:** `REVERSE_CHARGE`, DPH 0%

---

### Scénář 3: Česká firma → Německý spotřebitel

```json
{
  "supplier": {"country": "CZ"},
  "customer": {"country": "DE"}  // Bez DIČ
}
```
**Výsledek:** `OSS`, sazba 19% (DE)

---

### Scénář 4: Česká firma → Americká firma

```json
{
  "supplier": {"country": "CZ"},
  "customer": {"country": "US"}
}
```
**Výsledek:** `EXEMPT`, DPH 0%

---

### Scénář 5: Český neplátce DPH → Česká firma

```json
{
  "supplier": {"country": "CZ", "is_vat_payer": false},
  "customer": {"country": "CZ"}
}
```
**Výsledek:** `WITHOUT_VAT`, DPH 0%

---

## Validace DIČ

Systém validuje formát DIČ podle země:

```python
from backend.core.services import invoice_service

# Valid
is_valid, country = invoice_service.validate_vat_id_format("CZ12345678")
# Returns: (True, "CZ")

is_valid, country = invoice_service.validate_vat_id_format("DE123456789")
# Returns: (True, "DE")

# Invalid
is_valid, country = invoice_service.validate_vat_id_format("CZ123")
# Returns: (False, None)
```

**Podporované země:** Všechny EU státy (AT, BE, BG, CY, CZ, DE, DK, EE, ES, FI, FR, GR, HR, HU, IE, IT, LT, LU, LV, MT, NL, PL, PT, RO, SE, SI, SK)

---

## Výpočet položky s discount

```python
items = [
    {
        "name": "Služba",
        "quantity": 10,
        "unit_price": 1000,
        "discount_percent": 10,  # 10% sleva
        "vat_rate": 21
    }
]

# Výpočet:
# Mezisoučet: 10 × 1000 = 10 000 Kč
# Sleva: 10% z 10 000 = 1 000 Kč
# Základ: 10 000 - 1 000 = 9 000 Kč
# DPH: 21% z 9 000 = 1 890 Kč
# Celkem: 9 000 + 1 890 = 10 890 Kč
```

---

## Více sazeb DPH na jedné faktuře

```python
items = [
    {"name": "Služba 21%", "quantity": 1, "unit_price": 10000, "vat_rate": 21},
    {"name": "Služba 12%", "quantity": 1, "unit_price": 5000, "vat_rate": 12},
    {"name": "Zboží 0%", "quantity": 1, "unit_price": 1000, "vat_rate": 0}
]

# Výsledný VAT breakdown:
{
  "21": {"base": 10000, "vat": 2100, "total": 12100},
  "12": {"base": 5000, "vat": 600, "total": 5600},
  "0": {"base": 1000, "vat": 0, "total": 1000}
}

# Celkové součty:
# Základ: 16 000 Kč
# DPH celkem: 2 700 Kč
# Celkem k úhradě: 18 700 Kč
```

---

## Zaokrouhlování

Všechny částky se zaokrouhlují na 2 desetinná místa.

```python
# Příklad zaokrouhlení
invoice_data = {
    ...,
    "rounding": 0.48  # Zaokrouhlit na celé koruny
}

# Výpočet:
# Celkem před zaokrouhlením: 12 100.52 Kč
# Zaokrouhlení: -0.52 Kč
# Celkem: 12 100.00 Kč
```

---

## Chybové stavy

### Chyba: Neplatné DIČ pro reverse charge

```json
{
  "status_code": 400,
  "detail": "Neplatný formát DIČ: DE123"
}
```

**Řešení:** Zkontrolujte formát DIČ zákazníka.

---

### Chyba: Neplatná sazba DPH

```json
{
  "status_code": 400,
  "detail": "Neplatná sazba DPH: 15%. Platné sazby: [0, 10, 12, 21]"
}
```

**Řešení:** Použijte platnou sazbu pro ČR: 0%, 10%, 12%, nebo 21%.

---

### Chyba: Faktura bez položek

```json
{
  "status_code": 400,
  "detail": "Faktura musí obsahovat alespoň jednu položku"
}
```

**Řešení:** Přidejte alespoň 1 položku do `items`.

---

## Testing

Spusťte testy:

```bash
# Všechny testy
pytest backend/core/tests/test_invoice_calculations.py -v

# Jeden test
pytest backend/core/tests/test_invoice_calculations.py::test_calculate_invoice_czech_domestic -v

# S coverage
pytest backend/core/tests/test_invoice_calculations.py --cov=backend.core.services.invoice_service
```

---

## Dokumentace

Kompletní dokumentace: [INVOICE_CALCULATION_GUIDE.md](./INVOICE_CALCULATION_GUIDE.md)

API dokumentace: http://localhost:8000/docs

---

## Support

**Otázky?** Kontaktujte backend tým.

**Issues:** Vytvořte issue v GitHubu.

**Changelog:** Sledujte git log.
