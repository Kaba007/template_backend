# Document Templates Module

Kompletní systém pro správu šablon dokumentů a generování PDF faktur, nabídek, smluv a dalších dokumentů.

## Přehled funkcí

- **Správa šablon**: Vytváření, úpravy, verzování a kategorizace šablon
- **PDF generování**: Renderování šablon s dynamickými daty do HTML nebo PDF
- **Dynamické proměnné**: Jinja2 template engine pro podmínky, cykly a filtry
- **Komponenty**: Header, footer, text, tabulky, obrázky, dynamická pole, linky, boxy
- **Integrace**: Přímé generování PDF z faktur a dealů
- **Náhledy**: Preview s ukázkovými daty podle kategorie

## Struktura souborů

```
backend/apps/templates/
├── model.py              # SQLAlchemy modely (DocumentTemplate, DocumentCategory, GeneratedDocument)
├── schemas.py            # Pydantic schemas pro API
├── routes.py             # FastAPI endpoints
├── service.py            # Business logika pro renderování a generování PDF
├── TEMPLATES_GUIDE.md    # Kompletní dokumentace
├── README.md             # Tento soubor
└── examples/
    ├── invoice_template.json       # Příklad šablony faktury
    ├── quote_template.json         # Příklad šablony nabídky
    ├── contract_template.json      # Příklad šablony smlouvy
    └── api_examples.md             # Příklady API volání
```

## Rychlý start

### 1. Instalace závislostí

```bash
pip install -r requirements.txt
```

Klíčové závislosti:
- `weasyprint==62.3` - PDF generování
- `jinja2==3.1.6` - Template engine
- `python-dateutil==2.8.2` - Datum parsing

### 2. Migrace databáze

```bash
# Vytvoř tabulky v databázi
# (podle vašeho migration systému)
```

### 3. Vytvoření základních kategorií

```python
from backend.apps.templates.model import DocumentCategory
from backend.core.db import SessionLocal

db = SessionLocal()

# Faktury
invoices_cat = DocumentCategory(
    name="Faktury",
    slug="invoices",
    description="Šablony pro faktury",
    icon="Receipt",
    sort_order=1
)

# Nabídky
quotes_cat = DocumentCategory(
    name="Nabídky",
    slug="quotes",
    description="Šablony pro cenové nabídky",
    icon="FileText",
    sort_order=2
)

# Smlouvy
contracts_cat = DocumentCategory(
    name="Smlouvy",
    slug="contracts",
    description="Šablony pro smlouvy",
    icon="FileSignature",
    sort_order=3
)

db.add_all([invoices_cat, quotes_cat, contracts_cat])
db.commit()
```

### 4. Import ukázkových šablon

```python
import json
from pathlib import Path
from backend.apps.templates.model import DocumentTemplate

# Načti příklad faktury
with open('backend/apps/templates/examples/invoice_template.json') as f:
    invoice_data = json.load(f)

# Vytvoř šablonu
template = DocumentTemplate(
    name=invoice_data['name'],
    description=invoice_data['description'],
    category_id=invoices_cat.id,  # ID kategorie faktur
    template_json=invoice_data['template_json'],
    page_settings=invoice_data['page_settings'],
    styles=invoice_data['styles'],
    is_default=True,
    is_active=True,
    created_by=1  # ID uživatele
)

db.add(template)
db.commit()
```

## API Endpoints

### Categories

```http
GET    /api/templates/categories          # Seznam kategorií
GET    /api/templates/categories/tree     # Stromová struktura
POST   /api/templates/categories          # Vytvoř kategorii
PUT    /api/templates/categories/{id}     # Uprav kategorii
DELETE /api/templates/categories/{id}     # Smaž kategorii
```

### Templates

```http
GET    /api/templates/templates            # Seznam šablon
GET    /api/templates/templates/{id}       # Detail šablony
POST   /api/templates/templates            # Vytvoř šablonu
PUT    /api/templates/templates/{id}       # Uprav šablonu
DELETE /api/templates/templates/{id}       # Smaž šablonu
POST   /api/templates/templates/{id}/duplicate  # Duplikuj šablonu
```

### Rendering & PDF Generation

```http
POST   /api/templates/templates/{id}/render       # Renderuj s daty
POST   /api/templates/templates/{id}/preview      # Náhled s ukázkovými daty
POST   /api/templates/invoices/{id}/generate-pdf  # PDF faktury
POST   /api/templates/deals/{id}/generate-quote   # PDF nabídky
```

## Příklady použití

### Vygenerovat PDF faktury

```python
from backend.apps.templates.service import TemplateRenderService
from backend.core.models.invocie import Invoice

# Načti fakturu
invoice = db.query(Invoice).filter(Invoice.id == 123).first()

# Vygeneruj PDF
service = TemplateRenderService(db)
result = service.generate_invoice_pdf(
    invoice=invoice,
    template_id=None,  # použije default šablonu
    save_to_storage=True
)

# result obsahuje:
# - pdf: bytes (PDF soubor)
# - document_id: int (ID v MinIO)
# - size_bytes: int
```

### Renderovat šablonu s custom daty

```python
from backend.apps.templates.model import DocumentTemplate
from backend.apps.templates.service import TemplateRenderService

template = db.query(DocumentTemplate).filter(DocumentTemplate.id == 1).first()

data = {
    "invoice_number": "FV2024001",
    "customer_name": "Zákazník s.r.o.",
    "total": 50000,
    "items": [
        {"name": "Služba", "quantity": 10, "unit_price": 5000}
    ]
}

service = TemplateRenderService(db)

# HTML
html_result = service.render_template(template, data, "html")
# html_result["html"] obsahuje HTML string

# PDF
pdf_result = service.render_template(template, data, "pdf")
# pdf_result["pdf"] obsahuje bytes PDF
```

### Frontend - stáhnout PDF

```javascript
async function downloadInvoicePDF(invoiceId) {
  const response = await fetch(
    `/api/templates/invoices/${invoiceId}/generate-pdf`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        save_to_storage: true
      })
    }
  );

  const data = await response.json();

  // Dekóduj base64
  const binaryString = window.atob(data.pdf_base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  // Stáhni
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const link = document.createElement('a');
  link.href = window.URL.createObjectURL(blob);
  link.download = data.filename;
  link.click();
}
```

## Template JSON Struktura

Minimální příklad šablony:

```json
{
  "name": "Jednoduchá faktura",
  "category_id": 1,
  "template_json": {
    "components": [
      {
        "id": "title",
        "type": "text",
        "position": { "x": 0, "y": 0 },
        "props": {
          "content": "<h1>FAKTURA {{ invoice_number }}</h1>"
        }
      },
      {
        "id": "total",
        "type": "dynamicField",
        "position": { "x": 0, "y": 100 },
        "props": {
          "field": "total",
          "label": "Celkem k úhradě",
          "format": "currency"
        }
      }
    ]
  },
  "page_settings": {
    "size": "A4",
    "orientation": "portrait",
    "margins": { "top": 20, "right": 20, "bottom": 20, "left": 20 }
  },
  "styles": {
    "primaryColor": "#2563eb",
    "fontFamily": "Arial",
    "fontSize": 12
  }
}
```

## Dostupné komponenty

| Typ | Popis | Příklad použití |
|-----|-------|-----------------|
| `text` | Textový blok s HTML | Nadpisy, odstavce |
| `header` | Záhlaví dokumentu | Logo, název firmy |
| `footer` | Patička dokumentu | Kontakty, právní info |
| `table` | Tabulka s daty | Položky faktury |
| `image` | Obrázek | Logo, podpis |
| `dynamicField` | Dynamické pole | Číslo faktury, celková částka |
| `line` | Vodorovná čára | Oddělovač sekcí |
| `box` | Kontejner s obsahem | Zvýrazněné sekce |

## Dynamické proměnné (Jinja2)

### Základní syntaxe

```django
{{ variable_name }}
```

### Podmínky

```django
{% if notes %}
  <div>{{ notes }}</div>
{% endif %}
```

### Cykly

```django
{% for item in items %}
  <p>{{ item.name }}: {{ item.price }}</p>
{% endfor %}
```

### Filtry

```django
{{ total | currency }}        → "10 500,50 Kč"
{{ issue_date | date }}       → "15.01.2024"
{{ quantity | number }}       → "1 500,50"
```

## Dostupná data pro šablony

### Invoice (faktury)

```python
{
    "invoice_number": str,
    "variable_symbol": str,
    "issue_date": date,
    "due_date": date,
    "supplier_name": str,
    "supplier_ico": str,
    "customer_name": str,
    "items": [
        {
            "name": str,
            "quantity": float,
            "unit_price": float,
            "vat_rate": float
        }
    ],
    "subtotal": float,
    "total_vat": float,
    "total": float,
    "currency": str
}
```

### Deal (nabídky)

```python
{
    "deal_number": str,
    "title": str,
    "company_name": str,
    "items": [...],
    "total": float,
    "currency": str
}
```

## Troubleshooting

### PDF se negeneruje

**Problém:** `PDF generation failed`

**Řešení:**
1. Zkontroluj, že WeasyPrint je nainstalovaný
2. Zkontroluj logs pro detailní chybu
3. Ověř že template_json má pole `components`

### Proměnné se nesubstituují

**Problém:** V PDF je `{{ variable }}` místo hodnoty

**Řešení:**
1. Ověř že proměnná existuje v datech
2. Použij podmínku: `{% if variable %}{{ variable }}{% endif %}`

### WeasyPrint instalace selhává

**Problém:** Error při instalaci WeasyPrint

**Řešení:**
```bash
# Ubuntu/Debian
sudo apt-get install python3-dev python3-pip python3-cffi libcairo2 libpango-1.0-0 libpangocairo-1.0-0 libgdk-pixbuf2.0-0 libffi-dev shared-mime-info

# macOS
brew install python3 cairo pango gdk-pixbuf libffi
```

## Dokumentace

- **Kompletní dokumentace**: [TEMPLATES_GUIDE.md](./TEMPLATES_GUIDE.md)
- **API příklady**: [examples/api_examples.md](./examples/api_examples.md)
- **Template příklady**: [examples/](./examples/)

## TODO / Budoucí vylepšení

- [ ] Frontend WYSIWYG editor
- [ ] Dokončení MinIO integrace pro ukládání PDF
- [ ] Podpora pro více jazyků
- [ ] QR kódy pro platby
- [ ] Batch generování PDF
- [ ] Email notifikace po vygenerování
- [ ] Webhook integrace
- [ ] Export šablon do ZIP

## Licence

Internal use only.

## Kontakt

Pro dotazy kontaktujte vývojový tým.
