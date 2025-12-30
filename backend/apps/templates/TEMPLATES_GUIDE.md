# Document Templates - Complete Guide

Kompletní průvodce systémem šablon dokumentů pro generování PDF faktur, nabídek, smluv a dalších dokumentů.

## Obsah

1. [Úvod](#úvod)
2. [Architektura](#architektura)
3. [Template JSON Struktura](#template-json-struktura)
4. [Typy komponent](#typy-komponent)
5. [Dynamické proměnné](#dynamické-proměnné)
6. [Styly a nastavení stránky](#styly-a-nastavení-stránky)
7. [API Endpoints](#api-endpoints)
8. [Frontend Integrace](#frontend-integrace)
9. [Příklady použití](#příklady-použití)
10. [Best Practices](#best-practices)

---

## Úvod

Systém šablon dokumentů umožňuje:
- ✅ Vytváření vlastních šablon pro faktury, nabídky, smlouvy a další dokumenty
- ✅ Dynamické generování PDF dokumentů s daty z databáze
- ✅ WYSIWYG editor pro tvorbu šablon (připraveno pro frontend)
- ✅ Verzování šablon
- ✅ Kategorizaci šablon
- ✅ Náhledy s ukázkovými daty

### Klíčové vlastnosti

**Pro vývojáře:**
- JSON-based template definition
- Jinja2 template engine pro dynamické proměnné
- WeasyPrint pro PDF generování
- RESTful API
- Type-safe schemas (Pydantic)

**Pro uživatele:**
- Drag & drop editor (frontend připraven)
- Live preview
- Podpora různých typů komponent
- Vlastní styly a layout

---

## Architektura

### Databázové modely

```
DocumentCategory (kategorie šablon)
  ├── DocumentTemplate (šablony)
  └── GeneratedDocument (vygenerované dokumenty)
        └── Document (soubory v MinIO)
```

#### DocumentCategory
Kategorie pro organizaci šablon (faktury, nabídky, smlouvy, atd.)

**Pole:**
- `name`: Název kategorie
- `slug`: URL-friendly identifikátor (např. "invoices")
- `description`: Popis
- `icon`: Ikona (např. "Receipt")
- `parent_id`: Hierarchie kategorií
- `default_page_settings`: Výchozí nastavení stránky

#### DocumentTemplate
Definice šablony dokumentu

**Pole:**
- `name`: Název šablony
- `template_json`: JSON s komponentami (hlavní část!)
- `page_settings`: Nastavení stránky (velikost, okraje)
- `styles`: Globální styly (barvy, fonty)
- `version`: Číslo verze
- `is_default`: Defaultní šablona pro kategorii
- `is_active`: Aktivní/neaktivní

#### GeneratedDocument
Historie vygenerovaných dokumentů

**Pole:**
- `template_id`: Použitá šablona
- `entity_type`: Typ entity ("invoices", "deals", atd.)
- `entity_id`: ID entity
- `document_id`: Odkaz na soubor v MinIO
- `data_snapshot`: Snapshot dat pro opakované generování

---

## Template JSON Struktura

Šablona je definována jako JSON objekt s polem `components`.

### Základní struktura

```json
{
  "components": [
    {
      "id": "unique-component-id",
      "type": "text|header|footer|table|image|dynamicField|line|box",
      "position": {
        "x": 0,
        "y": 0
      },
      "size": {
        "width": 100,
        "height": 50
      },
      "props": {
        // Specifické properties pro daný typ komponenty
      }
    }
  ]
}
```

### Povinná pole komponenty

| Pole | Typ | Popis |
|------|-----|-------|
| `id` | string | Unikátní identifikátor komponenty |
| `type` | string | Typ komponenty (viz níže) |
| `position` | object | Pozice komponenty (x, y v px nebo %) |
| `props` | object | Vlastnosti specifické pro typ komponenty |

### Volitelná pole

| Pole | Typ | Popis |
|------|-----|-------|
| `size` | object | Velikost komponenty (width, height) |

---

## Typy komponent

### 1. Text (`type: "text"`)

Zobrazí textový blok s HTML podporou.

**Props:**
```json
{
  "type": "text",
  "props": {
    "content": "<h2>Nadpis</h2><p>Text dokumentu</p>",
    "fontSize": 12,
    "fontWeight": "normal",
    "color": "#000000",
    "align": "left",
    "marginTop": 10,
    "marginBottom": 10
  }
}
```

**Podporované HTML tagy:**
- `<h1>` až `<h6>` - nadpisy
- `<p>` - odstavec
- `<strong>`, `<b>` - tučně
- `<em>`, `<i>` - kurzíva
- `<ul>`, `<ol>`, `<li>` - seznamy
- `<div>`, `<span>` - kontejnery

**Příklad:**
```json
{
  "id": "invoice-title",
  "type": "text",
  "position": { "x": 0, "y": 0 },
  "props": {
    "content": "<h1 style='color: #2563eb;'>FAKTURA</h1>",
    "fontSize": 32,
    "fontWeight": "bold"
  }
}
```

---

### 2. Header (`type: "header"`)

Záhlaví dokumentu (obvykle první komponenta).

**Props:**
```json
{
  "type": "header",
  "props": {
    "content": "<h1>FAKTURA</h1>",
    "align": "left|center|right"
  }
}
```

**Příklad:**
```json
{
  "id": "page-header",
  "type": "header",
  "position": { "x": 0, "y": 0 },
  "props": {
    "content": "<div style='display: flex; justify-content: space-between;'><div>Logo</div><div>FAKTURA</div></div>",
    "align": "left"
  }
}
```

---

### 3. Footer (`type: "footer"`)

Patička dokumentu.

**Props:**
```json
{
  "type": "footer",
  "props": {
    "content": "© 2024 Vaše Firma",
    "align": "center"
  }
}
```

---

### 4. Table (`type: "table"`)

Tabulka s dynamickými daty (např. položky faktury).

**Props:**
```json
{
  "type": "table",
  "props": {
    "dataSource": "items",  // Název pole v datech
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
        "title": "Celkem",
        "dataIndex": "item.quantity * item.unit_price",  // Výpočet
        "width": "20%"
      }
    ]
  }
}
```

**Columns:**
- `title`: Záhlaví sloupce
- `dataIndex`: Pole v datech nebo výraz pro výpočet
- `width`: Šířka sloupce (%, px)

**Podporované výrazy v dataIndex:**
- `item.field` - přímý přístup k poli
- `item.field1 * item.field2` - matematické operace
- `item.field1 + item.field2 - item.field3` - složitější výpočty

**Příklad dat:**
```json
{
  "items": [
    {
      "name": "Webový vývoj",
      "quantity": 40,
      "unit_price": 1500,
      "vat_rate": 21
    }
  ]
}
```

---

### 5. Image (`type: "image"`)

Obrázek (logo, podpis, atd.).

**Props:**
```json
{
  "type": "image",
  "props": {
    "src": "https://example.com/logo.png",  // URL nebo {{ variable }}
    "alt": "Logo firmy",
    "width": "150px",
    "height": "auto"
  }
}
```

**Podporované formáty:**
- URL (http://, https://)
- Data URI (data:image/png;base64,...)
- Dynamické proměnné: `{{ company_logo_url }}`

---

### 6. Dynamic Field (`type: "dynamicField"`)

Zobrazí hodnotu dynamické proměnné s formátováním.

**Props:**
```json
{
  "type": "dynamicField",
  "props": {
    "field": "invoice_number",
    "label": "Číslo faktury",
    "format": "text|currency|date|number"
  }
}
```

**Formáty:**
- `text`: Obyčejný text
- `currency`: Měna (1500.50 → "1 500,50 Kč")
- `date`: Datum (2024-01-15 → "15.01.2024")
- `number`: Číslo (1500.5 → "1 500,50")

**Příklad:**
```json
{
  "id": "total-amount",
  "type": "dynamicField",
  "position": { "x": 0, "y": 500 },
  "props": {
    "field": "total",
    "label": "Celkem k úhradě",
    "format": "currency"
  }
}
```

---

### 7. Line (`type: "line"`)

Vodorovná čára/oddělovač.

**Props:**
```json
{
  "type": "line",
  "props": {
    "color": "#000000",
    "thickness": 1
  }
}
```

---

### 8. Box (`type: "box"`)

Kontejner/box s obsahem a styly.

**Props:**
```json
{
  "type": "box",
  "props": {
    "content": "<p>Obsah boxu</p>",
    "backgroundColor": "#f3f4f6",
    "borderColor": "#2563eb",
    "borderWidth": 1,
    "padding": 15
  }
}
```

**Příklad - zvýrazněný box:**
```json
{
  "id": "important-note",
  "type": "box",
  "position": { "x": 0, "y": 0 },
  "props": {
    "content": "<strong>Důležité:</strong> Platbu proveďte do 14 dnů.",
    "backgroundColor": "#fef3c7",
    "borderColor": "#f59e0b",
    "borderWidth": 3,
    "padding": 20
  }
}
```

---

## Dynamické proměnné

Systém používá **Jinja2** template engine pro substituci proměnných.

### Základní syntaxe

```django
{{ variable_name }}
```

### Podmínky

```django
{% if condition %}
  Zobraz, pokud je pravda
{% endif %}

{% if total > 10000 %}
  <p style='color: red;'>Vysoká částka!</p>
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
{{ total | currency }}           → "10 500,50 Kč"
{{ issue_date | date }}          → "15.01.2024"
{{ quantity | number }}          → "1 500,50"
```

**Vlastní filtry:**
- `currency` - formátuje jako měnu
- `date` - formátuje datum (default: "%d.%m.%Y")
- `number` - formátuje číslo s tisícovými oddělovači

### Příklady použití

**Podmíněné zobrazení:**
```html
{% if notes %}
<div class="notes-box">
  <strong>Poznámka:</strong> {{ notes }}
</div>
{% endif %}
```

**Tabulka s daty:**
```html
<table>
  {% for item in items %}
  <tr>
    <td>{{ item.name }}</td>
    <td>{{ item.quantity }}</td>
    <td>{{ item.unit_price | currency }}</td>
  </tr>
  {% endfor %}
</table>
```

**Výpočty:**
```html
Celkem: {{ item.quantity * item.unit_price | currency }}
```

---

## Styly a nastavení stránky

### Page Settings

Nastavení formátu a okrajů stránky.

```json
{
  "page_settings": {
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

**Podporované velikosti:**
- `A4` - 210 × 297 mm
- `A5` - 148 × 210 mm
- `Letter` - 8.5 × 11 inch

**Orientace:**
- `portrait` - na výšku
- `landscape` - na šířku

**Margins:**
Všechny okraje v milimetrech.

---

### Styles

Globální styly pro dokument.

```json
{
  "styles": {
    "primaryColor": "#2563eb",
    "fontFamily": "Arial",
    "fontSize": 12
  }
}
```

**Vlastnosti:**
- `primaryColor`: Primární barva (hex)
- `fontFamily`: Font (Arial, Helvetica, Times, atd.)
- `fontSize`: Velikost fontu v px

**Použití v komponentách:**
- Primární barva se automaticky aplikuje na tabulky a nadpisy
- Font family se aplikuje na celý dokument
- Font size je výchozí velikost

---

## API Endpoints

### Categories

#### GET `/api/templates/categories`
Získá všechny kategorie.

**Response:**
```json
[
  {
    "id": 1,
    "name": "Faktury",
    "slug": "invoices",
    "template_count": 5
  }
]
```

#### POST `/api/templates/categories`
Vytvoří novou kategorii.

---

### Templates

#### GET `/api/templates/templates`
Seznam šablon.

**Query params:**
- `category_id` - filtr podle kategorie
- `is_active` - filtr podle aktivních/neaktivních
- `skip`, `limit` - paginace

#### POST `/api/templates/templates`
Vytvoří novou šablonu.

#### GET `/api/templates/templates/{id}`
Detail šablony.

#### PUT `/api/templates/templates/{id}`
Aktualizuje šablonu.

**Query params:**
- `create_version=true` - vytvoří novou verzi místo přepsání

#### DELETE `/api/templates/templates/{id}`
Smaže šablonu.

**Query params:**
- `soft_delete=true` (default) - pouze deaktivuje

---

### Rendering

#### POST `/api/templates/templates/{id}/render`
Renderuje šablonu s daty.

**Request:**
```json
{
  "output_format": "html|pdf",
  "data": {
    "invoice_number": "FV2024001",
    "total": 10000
  }
}
```

**Response (HTML):**
```json
{
  "success": true,
  "format": "html",
  "template_id": 1,
  "html": "<!DOCTYPE html>..."
}
```

**Response (PDF):**
```json
{
  "success": true,
  "format": "pdf",
  "template_id": 1,
  "pdf_base64": "JVBERi0xLjQK...",
  "size_bytes": 45678
}
```

---

#### POST `/api/templates/templates/{id}/preview`
Náhled s ukázkovými daty.

**Request:**
```json
{
  "output_format": "html"
}
```

Automaticky vygeneruje ukázková data podle kategorie šablony.

---

#### POST `/api/templates/invoices/{id}/generate-pdf`
Vygeneruje PDF faktury.

**Request:**
```json
{
  "template_id": 1,  // optional
  "save_to_storage": true
}
```

**Response:**
```json
{
  "success": true,
  "format": "pdf",
  "template_id": 1,
  "pdf_base64": "...",
  "size_bytes": 52341,
  "filename": "invoice_FV2024001.pdf",
  "document_id": 456  // pokud save_to_storage=true
}
```

---

#### POST `/api/templates/deals/{id}/generate-quote`
Vygeneruje PDF nabídky z dealu.

Stejná struktura jako generate-pdf pro faktury.

---

## Frontend Integrace

### Architektura frontend aplikace

```
src/
├── components/
│   └── Templates/
│       ├── TemplateEditor.tsx       # Hlavní editor
│       ├── ComponentPalette.tsx     # Paleta komponent
│       ├── Canvas.tsx               # Canvas pro drag & drop
│       ├── ComponentRenderer.tsx    # Renderování komponent
│       ├── PropertyPanel.tsx        # Panel vlastností
│       └── PreviewPanel.tsx         # Náhled
├── hooks/
│   ├── useTemplates.ts             # Hook pro práci s šablonami
│   └── useGeneratePDF.ts           # Hook pro generování PDF
└── pages/
    ├── DocumentTemplatesPage.tsx   # Seznam šablon
    └── TemplateEditorPage.tsx      # Editor šablony
```

### React Component - Template Editor

```tsx
import React, { useState } from 'react';
import { useTemplates } from '@/hooks/useTemplates';

export function TemplateEditor({ templateId }: { templateId?: number }) {
  const { template, updateTemplate, preview } = useTemplates(templateId);
  const [components, setComponents] = useState(template?.template_json?.components || []);

  const handleAddComponent = (type: string) => {
    const newComponent = {
      id: `component-${Date.now()}`,
      type,
      position: { x: 0, y: 0 },
      props: getDefaultProps(type)
    };

    setComponents([...components, newComponent]);
  };

  const handleSave = async () => {
    await updateTemplate({
      ...template,
      template_json: { components }
    });
  };

  const handlePreview = async () => {
    const result = await preview('html');
    // Zobraz HTML v modal/iframe
  };

  return (
    <div className="template-editor">
      <ComponentPalette onAddComponent={handleAddComponent} />
      <Canvas components={components} onChange={setComponents} />
      <PropertyPanel selectedComponent={selectedComponent} />
      <PreviewPanel templateId={templateId} />
    </div>
  );
}
```

### Hook - useGeneratePDF

```tsx
import { useState } from 'react';

export function useGeneratePDF() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateInvoicePDF = async (
    invoiceId: number,
    templateId?: number
  ) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/templates/invoices/${invoiceId}/generate-pdf`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getToken()}`
          },
          body: JSON.stringify({
            template_id: templateId,
            save_to_storage: true
          })
        }
      );

      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }

      const data = await response.json();

      // Stáhni PDF
      downloadPDF(data.pdf_base64, data.filename);

      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { generateInvoicePDF, loading, error };
}

// Helper funkce
function downloadPDF(base64: string, filename: string) {
  const binaryString = window.atob(base64);
  const bytes = new Uint8Array(binaryString.length);

  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const blob = new Blob([bytes], { type: 'application/pdf' });
  const link = document.createElement('a');
  link.href = window.URL.createObjectURL(blob);
  link.download = filename;
  link.click();

  window.URL.revokeObjectURL(link.href);
}
```

### Component Palette

```tsx
export function ComponentPalette({ onAddComponent }: Props) {
  const components = [
    { type: 'text', icon: 'Type', label: 'Text' },
    { type: 'header', icon: 'FileText', label: 'Header' },
    { type: 'table', icon: 'Table', label: 'Table' },
    { type: 'image', icon: 'Image', label: 'Image' },
    { type: 'dynamicField', icon: 'Variable', label: 'Dynamic Field' },
    { type: 'line', icon: 'Minus', label: 'Line' },
    { type: 'box', icon: 'Square', label: 'Box' }
  ];

  return (
    <div className="component-palette">
      <h3>Komponenty</h3>
      {components.map(comp => (
        <button
          key={comp.type}
          onClick={() => onAddComponent(comp.type)}
          className="palette-item"
        >
          <Icon name={comp.icon} />
          {comp.label}
        </button>
      ))}
    </div>
  );
}
```

---

## Příklady použití

### Příklad 1: Jednoduchá faktura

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
        "id": "items",
        "type": "table",
        "position": { "x": 0, "y": 100 },
        "props": {
          "dataSource": "items",
          "columns": [
            { "title": "Položka", "dataIndex": "name" },
            { "title": "Cena", "dataIndex": "unit_price" }
          ]
        }
      },
      {
        "id": "total",
        "type": "dynamicField",
        "position": { "x": 0, "y": 300 },
        "props": {
          "field": "total",
          "label": "Celkem",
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

### Příklad 2: Složitější nabídka s podmínkami

```json
{
  "id": "conditional-discount",
  "type": "box",
  "position": { "x": 0, "y": 400 },
  "props": {
    "content": "{% if discount > 0 %}<div style='background: #fef3c7; padding: 15px;'><strong>Sleva {{ discount }}%!</strong> Ušetříte {{ discount_amount | currency }}</div>{% endif %}"
  }
}
```

---

## Best Practices

### 1. Organizace komponent

✅ **Doporučeno:**
```json
{
  "components": [
    // 1. Header sekce
    { "id": "header", "type": "header" },

    // 2. Informace
    { "id": "info-box", "type": "box" },

    // 3. Hlavní obsah
    { "id": "items-table", "type": "table" },

    // 4. Součty
    { "id": "totals", "type": "box" },

    // 5. Footer
    { "id": "footer", "type": "footer" }
  ]
}
```

### 2. Pojmenování komponent

✅ **Doporučeno:**
- `header-logo`, `header-title`
- `customer-info`, `supplier-info`
- `items-table`, `totals-summary`
- `footer-contact`, `footer-legal`

❌ **Nedoporučeno:**
- `comp1`, `comp2`
- `box`, `text`
- `id123`, `component`

### 3. Použití barev

✅ **Doporučeno:**
```json
{
  "styles": {
    "primaryColor": "#2563eb"
  }
}
```

Pak používej `primaryColor` místo hard-coded barev.

### 4. Responzivita

Pro tabulky používej **procenta** místo pixelů:

```json
{
  "columns": [
    { "title": "Položka", "width": "40%" },
    { "title": "Cena", "width": "30%" },
    { "title": "Celkem", "width": "30%" }
  ]
}
```

### 5. Validace dat

Vždy kontroluj existenci dat před zobrazením:

```django
{% if notes %}
  <div>{{ notes }}</div>
{% endif %}
```

### 6. Formátování čísel

Používej filtry pro konzistentní formátování:

```django
{{ total | currency }}     ✅
{{ total }}               ❌
```

### 7. Verzování

Při větších změnách vytvářej nové verze:

```http
PUT /api/templates/1?create_version=true
```

### 8. Testování

Vždy testuj šablonu s:
1. **Minimálními daty** (prázdné pole items)
2. **Maximálními daty** (dlouhé texty, hodně položek)
3. **Edge cases** (null hodnoty, speciální znaky)

---

## Řešení problémů

### PDF se negeneruje

**Problém:** Error "PDF generation failed"

**Řešení:**
1. Zkontroluj, že WeasyPrint je nainstalovaný: `pip install weasyprint`
2. Zkontroluj template_json - musí mít pole `components`
3. Zkontroluj log pro detailní chybu

### Proměnné se nesubstituují

**Problém:** V PDF je `{{ variable }}` místo hodnoty

**Řešení:**
1. Zkontroluj, že proměnná existuje v datech
2. Zkontroluj syntaxi Jinja2 (mezery kolem proměnné)
3. Použij podmínku: `{% if variable %}{{ variable }}{% endif %}`

### Tabulka je prázdná

**Problém:** Tabulka se nezobrazuje nebo nemá data

**Řešení:**
1. Zkontroluj `dataSource` - musí odpovídat poli v datech
2. Zkontroluj, že data obsahují pole (např. `items: [...]`)
3. Zkontroluj `dataIndex` v columns - musí odpovídat polím v datech

### Styly nefungují

**Problém:** CSS styly se neaplikují

**Řešení:**
1. Používej inline styles: `style="color: red;"`
2. WeasyPrint podporuje omezené CSS - vyvaruj se flex, grid
3. Používej tabulky pro layout místo divů

---

## Další kroky

1. **Frontend Template Editor** - Implementovat drag & drop editor
2. **Více filtrů** - Přidat další Jinja2 filtry (uppercase, lowercase, atd.)
3. **MinIO integrace** - Dokončit ukládání PDF do MinIO
4. **Webhook notifikace** - Notifikace při dokončení generování
5. **Batch generování** - Generování více PDF najednou
6. **QR kódy** - Podpora pro QR platby

---

## Podpora

Pro další informace:
- API dokumentace: `/docs`
- Příklady: `/backend/apps/templates/examples/`
- Issues: GitHub issues

---

**Verze:** 1.0.0
**Poslední aktualizace:** 2024-01-15
