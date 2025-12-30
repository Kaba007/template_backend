# Invoice Calculation Guide - EU & Czech Invoices

Kompletní průvodce výpočty DPH pro české a EU faktury.

## Obsah

1. [Přehled](#přehled)
2. [Režimy DPH](#režimy-dph)
3. [Automatická detekce režimu DPH](#automatická-detekce-režimu-dph)
4. [Výpočty DPH](#výpočty-dph)
5. [Typy faktur](#typy-faktur)
6. [API Endpointy](#api-endpointy)
7. [Příklady použití](#příklady-použití)
8. [EU Regulace](#eu-regulace)
9. [Validace](#validace)
10. [Troubleshooting](#troubleshooting)

---

## Přehled

Systém automaticky:
- **Detekuje režim DPH** na základě dodavatele a odběratele
- **Vypočítá DPH** podle příslušných sazeb
- **Validuje DIČ** pro EU B2B transakce
- **Generuje správné poznámky** (reverse charge, export, atd.)
- **Vytváří rozpad DPH** podle jednotlivých sazeb

**Frontend posílá pouze:**
- `supplier_id`, `customer_id`
- `issue_date`, `due_date`
- `items` (seznam položek s `quantity`, `unit_price`, `vat_rate`)

**Backend automaticky vypočítá vše ostatní.**

---

## Režimy DPH

### 1. `WITH_VAT` - Standardní faktura s DPH

**Použití:** České domácí B2B faktury, kde je dodavatel plátce DPH.

**Sazby DPH v ČR (2025):**
- 21% - základní sazba
- 12% - první snížená sazba
- 10% - druhá snížená sazba
- 0% - nulová sazba

**Příklad:**
```json
{
  "supplier": {"country": "CZ", "is_vat_payer": true},
  "customer": {"country": "CZ"},
  "items": [
    {"name": "Služba", "quantity": 1, "unit_price": 10000, "vat_rate": 21}
  ]
}
```

**Výsledek:**
- Základ: 10 000 Kč
- DPH 21%: 2 100 Kč
- **Celkem: 12 100 Kč**

---

### 2. `WITHOUT_VAT` - Faktura bez DPH

**Použití:** Dodavatel není plátce DPH.

**Poznámka na faktuře:** "Nejsme plátci DPH"

**Příklad:**
```json
{
  "supplier": {"country": "CZ", "is_vat_payer": false},
  "customer": {"country": "CZ"},
  "items": [
    {"name": "Služba", "quantity": 1, "unit_price": 10000, "vat_rate": 0}
  ]
}
```

**Výsledek:**
- Základ: 10 000 Kč
- DPH: 0 Kč
- **Celkem: 10 000 Kč**

---

### 3. `REVERSE_CHARGE` - Přenesená daňová povinnost (EU B2B)

**Použití:** EU B2B transakce, kde má odběratel platné DIČ.

**Podmínky:**
- Dodavatel: CZ (nebo jiná EU země)
- Odběratel: jiná EU země
- Odběratel má platné DIČ (např. DE123456789)

**Poznámka na faktuře:**
> "Přenesená daňová povinnost - daň odvede zákazník dle § 92a zákona o DPH.
> Reverse Charge podle čl. 196 Směrnice 2006/112/ES."

**Příklad:**
```json
{
  "supplier": {"country": "CZ", "vat_id": "CZ12345678"},
  "customer": {"country": "DE", "vat_id": "DE987654321"},
  "items": [
    {"name": "Služba", "quantity": 1, "unit_price": 10000, "vat_rate": 0}
  ]
}
```

**Výsledek:**
- Základ: 10 000 Kč
- DPH: 0 Kč (odvede zákazník v DE)
- **Celkem: 10 000 Kč**
- DIČ validováno: ✓

---

### 4. `OSS` - One Stop Shop (EU B2C)

**Použití:** Prodej službám/zboží EU spotřebitelům (bez DIČ).

**Podmínky:**
- Dodavatel: CZ
- Odběratel: EU země (ne CZ)
- Odběratel nemá DIČ (spotřebitel)

**Sazba DPH:** Aplikuje se sazba země odběratele.

**Příklad:**
```json
{
  "supplier": {"country": "CZ"},
  "customer": {"country": "DE"},  // Německo - spotřebitel
  "items": [
    {"name": "Služba", "quantity": 1, "unit_price": 10000, "vat_rate": 19}
  ]
}
```

**Výsledek:**
- Základ: 10 000 Kč
- DPH 19% (DE): 1 900 Kč
- **Celkem: 11 900 Kč**
- Poznámka: "Dodání do DE - aplikována sazba DPH 19%"

**Sazby DPH v EU (2025):**
| Země | Kód | Sazba |
|------|-----|-------|
| Maďarsko | HU | 27% |
| Švédsko | SE | 25% |
| Dánsko | DK | 25% |
| Chorvatsko | HR | 25% |
| Finsko | FI | 25.5% |
| Německo | DE | 19% |
| Francie | FR | 20% |
| Česko | CZ | 21% |
| Polsko | PL | 23% |
| Lucembursko | LU | 17% |

---

### 5. `EXEMPT` - Osvobozeno (Export mimo EU)

**Použití:** Export zboží/služeb mimo EU.

**Podmínky:**
- Odběratel: mimo EU (např. US, UK, CH)

**Poznámka na faktuře:**
> "Export zboží/služeb mimo Evropskou unii.
> Dodání je osvobozeno od DPH dle § 64 zákona o DPH."

**Příklad:**
```json
{
  "supplier": {"country": "CZ"},
  "customer": {"country": "US"},
  "items": [
    {"name": "Služba", "quantity": 1, "unit_price": 10000, "vat_rate": 0}
  ]
}
```

**Výsledek:**
- Základ: 10 000 Kč
- DPH: 0 Kč
- **Celkem: 10 000 Kč**
- Export deklarace: ✓

---

## Automatická detekce režimu DPH

Systém automaticky detekuje správný režim DPH:

```python
def detect_vat_mode(supplier, customer):
    """
    Automatická detekce režimu DPH
    """
    supplier_country = supplier.address_country.upper()
    customer_country = customer.address_country.upper()

    # 1. Dodavatel není plátce DPH
    if not supplier.is_vat_payer:
        return "WITHOUT_VAT"

    # 2. Oba CZ, dodavatel je plátce
    if supplier_country == "CZ" and customer_country == "CZ":
        return "WITH_VAT"

    # 3. Odběratel je EU (ne CZ)
    if customer_country in EU_COUNTRIES:
        # B2B - má DIČ
        if customer.vat_id:
            return "REVERSE_CHARGE"
        # B2C - nemá DIČ
        else:
            return "OSS"

    # 4. Odběratel mimo EU
    if customer_country not in EU_COUNTRIES:
        return "EXEMPT"

    # Default
    return "WITH_VAT"
```

---

## Výpočty DPH

### Struktura výpočtu položky

```python
quantity = 10
unit_price = 1000  # Kč
discount_percent = 10  # %
vat_rate = 21  # %

# 1. Mezisoučet
subtotal = quantity * unit_price  # 10 000 Kč

# 2. Sleva
discount = subtotal * (discount_percent / 100)  # 1 000 Kč

# 3. Základ po slevě
base = subtotal - discount  # 9 000 Kč

# 4. DPH
vat = base * (vat_rate / 100)  # 1 890 Kč

# 5. Celkem
total = base + vat  # 10 890 Kč
```

### Rozpad DPH

Pro fakturu s více sazbami DPH:

```json
{
  "items": [
    {"name": "Služba A", "quantity": 1, "unit_price": 10000, "vat_rate": 21},
    {"name": "Služba B", "quantity": 1, "unit_price": 5000, "vat_rate": 12},
    {"name": "Zboží", "quantity": 1, "unit_price": 1000, "vat_rate": 0}
  ]
}
```

**Výpočet:**
```json
{
  "vat_breakdown": {
    "21": {
      "base": 10000.00,
      "vat": 2100.00,
      "total": 12100.00
    },
    "12": {
      "base": 5000.00,
      "vat": 600.00,
      "total": 5600.00
    },
    "0": {
      "base": 1000.00,
      "vat": 0.00,
      "total": 1000.00
    }
  },
  "subtotal": 16000.00,
  "total_vat": 2700.00,
  "total": 18700.00
}
```

### Zaokrouhlování

Všechny částky se zaokrouhlují na **2 desetinná místa** podle českých účetních pravidel:

```python
from decimal import Decimal, ROUND_HALF_UP

amount = Decimal('123.456')
rounded = amount.quantize(Decimal('0.01'), ROUND_HALF_UP)
# Result: 123.46
```

---

## Typy faktur

### Běžná faktura (Invoice)
- Formát čísla: **FV{YYYY}{NNNN}**
- Příklad: FV20250001

### Proforma (Proforma)
- Formát čísla: **PF{YYYY}{NNNN}**
- Příklad: PF20250001
- Použití: Zálohové faktury

### Dobropis (Credit Note)
- Formát čísla: **D{YYYY}{NNNN}**
- Příklad: D20250001

### Vrubopis (Debit Note)
- Formát čísla: **V{YYYY}{NNNN}**
- Příklad: V20250001

### Příjmový doklad (Receipt)
- Formát čísla: **P{YYYY}{NNNN}**
- Příklad: P20250001

Čísla jsou **sekvenční per rok a typ**.

---

## API Endpointy

### 1. Vytvoření faktury

**POST** `/api/invoices/`

**Request:**
```json
{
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
    },
    {
      "name": "Hosting",
      "quantity": 12,
      "unit": "měsíc",
      "unit_price": 199,
      "vat_rate": 21
    }
  ]
}
```

**Response:**
```json
{
  "id": 1,
  "invoice_number": "FV20250001",
  "invoice_type": "invoice",
  "vat_mode": "with_vat",
  "subtotal": 27388.00,
  "discount_amount": 0.00,
  "subtotal_after_discount": 27388.00,
  "vat_breakdown": {
    "21": {
      "base": 27388.00,
      "vat": 5751.48,
      "total": 33139.48
    }
  },
  "total_vat": 5751.48,
  "total": 33139.48,
  "items": [...],
  "created_at": "2025-01-15T10:30:00"
}
```

---

### 2. Náhled výpočtu (Preview)

**POST** `/api/invoices/calculate-preview`

**Request:**
```json
{
  "supplier_id": 1,
  "customer_id": 5,
  "items": [
    {"name": "Služba", "quantity": 1, "unit_price": 10000, "vat_rate": 21}
  ],
  "rounding": 0.0
}
```

**Response:**
```json
{
  "subtotal": 10000.00,
  "discount_amount": 0.00,
  "subtotal_after_discount": 10000.00,
  "vat_breakdown": {
    "21": {"base": 10000.00, "vat": 2100.00, "total": 12100.00}
  },
  "total_vat": 2100.00,
  "total": 12100.00,
  "detected_vat_mode": "with_vat",
  "supplier_country": "CZ",
  "customer_country": "CZ",
  "items": [
    {
      "name": "Služba",
      "quantity": 1,
      "unit_price": 10000.00,
      "vat_rate": 21,
      "subtotal": 10000.00,
      "discount_amount": 0.00,
      "subtotal_after_discount": 10000.00,
      "vat_amount": 2100.00,
      "total": 12100.00
    }
  ]
}
```

**Použití:**
- Preview před vytvořením faktury
- Real-time výpočty při editaci
- Testování různých scénářů

---

### 3. Přepočet faktury

**POST** `/api/invoices/{invoice_id}/recalculate`

Přepočítá existující fakturu (když se změní položky nebo sazby).

**Response:** Aktualizovaná faktura s novými výpočty.

---

### 4. Další číslo faktury

**GET** `/api/invoices/next-number/{invoice_type}`

**Response:**
```json
{
  "invoice_number": "FV20250042",
  "type": "invoice"
}
```

---

## Příklady použití

### 1. Česká domácí faktura s DPH

```bash
curl -X POST http://localhost:8000/api/invoices/ \
  -H "Content-Type: application/json" \
  -d '{
    "supplier_id": 1,
    "customer_id": 2,
    "issue_date": "2025-01-15",
    "due_date": "2025-01-29",
    "items": [
      {"name": "Konzultace", "quantity": 10, "unit": "hod", "unit_price": 1500, "vat_rate": 21}
    ]
  }'
```

**Výsledek:**
- Režim: WITH_VAT
- Základ: 15 000 Kč
- DPH 21%: 3 150 Kč
- **Celkem: 18 150 Kč**

---

### 2. EU B2B - Reverse Charge

```bash
curl -X POST http://localhost:8000/api/invoices/ \
  -H "Content-Type: application/json" \
  -d '{
    "supplier_id": 1,
    "customer_id": 10,
    "issue_date": "2025-01-15",
    "due_date": "2025-02-14",
    "items": [
      {"name": "Software Development", "quantity": 40, "unit": "hours", "unit_price": 50, "vat_rate": 0}
    ]
  }'
```

**Předpoklady:**
- Supplier: CZ, DIČ: CZ12345678
- Customer: DE, DIČ: DE987654321

**Výsledek:**
- Režim: REVERSE_CHARGE
- Základ: 2 000 EUR
- DPH: 0% (odvede zákazník v DE)
- **Celkem: 2 000 EUR**
- Poznámka: "Přenesená daňová povinnost..."

---

### 3. EU B2C - OSS

```bash
curl -X POST http://localhost:8000/api/invoices/ \
  -H "Content-Type: application/json" \
  -d '{
    "supplier_id": 1,
    "customer_id": 11,
    "issue_date": "2025-01-15",
    "due_date": "2025-01-29",
    "items": [
      {"name": "Online Course", "quantity": 1, "unit_price": 99, "vat_rate": 19}
    ]
  }'
```

**Předpoklady:**
- Supplier: CZ
- Customer: DE (spotřebitel, bez DIČ)

**Výsledek:**
- Režim: OSS
- Základ: 99 EUR
- DPH 19% (DE): 18.81 EUR
- **Celkem: 117.81 EUR**
- Poznámka: "Dodání do DE - aplikována sazba DPH 19%"

---

### 4. Export mimo EU

```bash
curl -X POST http://localhost:8000/api/invoices/ \
  -H "Content-Type: application/json" \
  -d '{
    "supplier_id": 1,
    "customer_id": 12,
    "issue_date": "2025-01-15",
    "due_date": "2025-02-14",
    "items": [
      {"name": "Consulting Services", "quantity": 20, "unit": "hours", "unit_price": 150, "vat_rate": 0}
    ]
  }'
```

**Předpoklady:**
- Supplier: CZ
- Customer: US (mimo EU)

**Výsledek:**
- Režim: EXEMPT
- Základ: 3 000 USD
- DPH: 0%
- **Celkem: 3 000 USD**
- Poznámka: "Export zboží/služeb mimo EU..."

---

### 5. Neplátce DPH

```bash
curl -X POST http://localhost:8000/api/invoices/ \
  -H "Content-Type: application/json" \
  -d '{
    "supplier_id": 3,
    "customer_id": 2,
    "issue_date": "2025-01-15",
    "due_date": "2025-01-29",
    "items": [
      {"name": "Grafický design", "quantity": 1, "unit_price": 5000, "vat_rate": 0}
    ]
  }'
```

**Předpoklady:**
- Supplier: CZ, is_vat_payer: false

**Výsledek:**
- Režim: WITHOUT_VAT
- Základ: 5 000 Kč
- DPH: 0%
- **Celkem: 5 000 Kč**
- Poznámka: "Nejsme plátci DPH"

---

## EU Regulace

### Reverse Charge - § 92a ZDPH

**Právní základ:**
- Zákon č. 235/2004 Sb., o dani z přidané hodnoty, § 92a
- Směrnice Rady 2006/112/ES, čl. 196

**Podmínky:**
1. Plnění mezi osobami povinnými k dani
2. Dodavatel i odběratel jsou identifikovaní k DPH v jiném členském státě
3. Zboží/služba je dodána v jiném členském státě

**Povinnosti:**
- Dodavatel: Vystaví fakturu s poznámkou o reverse charge, DPH 0%
- Odběratel: Odve DPH ve své zemi

---

### OSS (One Stop Shop)

**Od 1.7.2021:** Nový režim pro e-commerce a služby v EU.

**Pro koho:**
- B2C prodej služeb/zboží přes internet v EU
- Dodavatel s obratem pod 10 000 EUR může použít domácí sazbu

**Postup:**
1. Registrace v OSS portálu (v ČR: Finanční správa)
2. Aplikace sazby DPH země zákazníka
3. Hlášení a platba DPH jednou za čtvrtletí

**Sazby:** Viz tabulka sazeb DPH v EU výše.

---

### VIES (VAT Information Exchange System)

**Ověření DIČ:**
- Online systém EU pro validaci DIČ
- Dostupný na: https://ec.europa.eu/taxation_customs/vies/

**Náš systém:**
- Validuje formát DIČ podle země
- Ukládá výsledek validace do `customer_vat_id_validated`
- Pro produkční použití doporučujeme integraci s VIES API

---

## Validace

### Validace DIČ

Systém validuje formát DIČ podle země:

```python
# CZ - Česko
"CZ12345678"    # ✓ Valid
"CZ123"         # ✗ Invalid

# DE - Německo
"DE123456789"   # ✓ Valid
"DE12345"       # ✗ Invalid

# AT - Rakousko
"ATU12345678"   # ✓ Valid
"AT12345678"    # ✗ Invalid (chybí U)
```

**Kódy chyb:**
- `INVALID_FORMAT` - Neplatný formát DIČ
- `COUNTRY_NOT_FOUND` - Neznámá země
- `VIES_ERROR` - Chyba při ověření v VIES

---

### Validace sazeb DPH

Pro české faktury (WITH_VAT):
- Povolené sazby: 0%, 10%, 12%, 21%
- Jiné sazby vrátí chybu

Pro OSS:
- Automaticky se aplikuje sazba země odběratele

---

### Validace položek

```python
# Minimální požadavky
{
  "name": "...",           # required, min 1 char
  "quantity": 1.0,         # required, >= 0
  "unit_price": 0.0,       # required, >= 0
  "vat_rate": 21.0         # required, 0-100
}

# Optional
{
  "unit": "ks",
  "discount_percent": 10.0,
  "sku": "PROD-001",
  "ean": "1234567890123"
}
```

---

## Troubleshooting

### Problém: Nesprávný režim DPH

**Symptom:** Systém detekuje špatný režim DPH.

**Řešení:**
1. Zkontrolujte `address_country` u dodavatele a odběratele
2. Ověřte `is_vat_payer` u dodavatele
3. Zkontrolujte DIČ u odběratele pro EU transakce
4. Použijte `vat_mode` parametr pro manuální nastavení

---

### Problém: Chybný výpočet DPH

**Symptom:** Součty se neshodují.

**Řešení:**
1. Zkontrolujte `vat_rate` u položek
2. Ověřte `discount_percent`
3. Použijte `/calculate-preview` pro debug
4. Zkontrolujte zaokrouhlování (2 desetinná místa)

---

### Problém: Neplatné DIČ

**Symptom:** Reverse charge není aplikován.

**Řešení:**
1. Ověřte formát DIČ podle země (např. "DE123456789")
2. Zkontrolujte, že DIČ začíná kódem země
3. Použijte VIES pro online ověření

---

### Problém: Chybějící VAT breakdown

**Symptom:** `vat_breakdown` je prázdný.

**Řešení:**
1. Zkontrolujte, že `vat_mode` je `WITH_VAT`
2. Ověřte, že položky mají `vat_rate > 0`
3. Pro reverse charge/exempt je breakdown prázdný (správně)

---

## Best Practices

### 1. Vždy nechte systém auto-detekovat VAT mode

```python
# ✓ GOOD
{
  "supplier_id": 1,
  "customer_id": 5,
  "items": [...]
  # vat_mode se auto-detekuje
}

# ✗ BAD (pokud si nejste 100% jisti)
{
  "supplier_id": 1,
  "customer_id": 5,
  "vat_mode": "with_vat",  # Může být špatně pro EU
  "items": [...]
}
```

---

### 2. Používejte preview před vytvořením

```python
# 1. Preview
response = requests.post('/api/invoices/calculate-preview', json={
  "supplier_id": 1,
  "customer_id": 5,
  "items": [...]
})

# 2. Zkontrolujte výsledek
print(response.json()["total"])
print(response.json()["detected_vat_mode"])

# 3. Pokud OK, vytvořte fakturu
response = requests.post('/api/invoices/', json={...})
```

---

### 3. Validujte DIČ pro EU B2B

Pro reverse charge VŽDY ověřte DIČ:
1. Formát (náš systém)
2. Existenci v VIES (manuálně nebo API)
3. Uložte výsledek do `customer_vat_id_validated`

---

### 4. Dokumentujte custom VAT mode

Pokud používáte custom `vat_mode`, přidejte poznámku:

```python
{
  "supplier_id": 1,
  "customer_id": 5,
  "vat_mode": "exempt",
  "notes": "Speciální režim DPH pro osvobozené plnění dle § 68 ZDPH"
}
```

---

## Podpora

**Otázky?** Kontaktujte vývojový tým.

**Dokumentace API:** http://localhost:8000/docs

**Changelog:** Sledujte git commit messages

---

**Verze dokumentu:** 1.0.0
**Poslední aktualizace:** 2025-01-15
**Autor:** Backend Development Team
