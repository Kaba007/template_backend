# Implementation Summary - Document Templates PDF Generation

Kompletní přehled implementace systému šablon dokumentů a PDF generování.

## Co bylo implementováno

### 1. Database Models (`model.py`)

**DocumentCategory** - Kategorie šablon
- Hierarchická struktura kategorií
- Default page settings pro kategorii
- Podpora ikony a popisu

**DocumentTemplate** - Šablony dokumentů
- JSON-based template definition
- Verzování šablon
- Page settings a global styles
- Default template pro kategorii

**GeneratedDocument** - Historie generování
- Trackování vygenerovaných PDF
- Data snapshot pro re-generování
- Vazba na entity (invoices, deals)

### 2. API Schemas (`schemas.py`)

Comprehensive Pydantic schemas:
- `DocumentCategoryCreate/Update/Response`
- `DocumentTemplateCreate/Update/Response`
- `RenderRequest/Response`
- `GeneratePDFRequest/Response`

### 3. Service Layer (`service.py`)

**TemplateRenderService** - Hlavní business logika:

**Metody:**
- `render_template()` - Renderování s daty (HTML/PDF)
- `preview_template()` - Náhled s ukázkovými daty
- `generate_invoice_pdf()` - PDF z Invoice entity
- `generate_deal_quote_pdf()` - PDF nabídky z Deal

**Features:**
- Jinja2 template engine
- WeasyPrint pro PDF generování
- Custom filtry (currency, date, number)
- Component rendering (8 typů komponent)
- Validace template structure
- Error handling

### 4. API Endpoints (`routes.py`)

**Categories:**
- `GET /categories` - Seznam
- `GET /categories/tree` - Stromová struktura
- `POST /categories` - Vytvoření
- `PUT /categories/{id}` - Úprava
- `DELETE /categories/{id}` - Smazání

**Templates:**
- `GET /templates` - Seznam s filtry
- `GET /templates/{id}` - Detail
- `POST /templates` - Vytvoření
- `PUT /templates/{id}` - Úprava (s verzováním)
- `DELETE /templates/{id}` - Smazání (soft/hard)
- `POST /templates/{id}/duplicate` - Duplikace

**Rendering:**
- `POST /templates/{id}/render` - Renderování s daty
- `POST /templates/{id}/preview` - Náhled
- `POST /invoices/{id}/generate-pdf` - PDF faktury
- `POST /deals/{id}/generate-quote` - PDF nabídky

### 5. Component System

Implementováno 8 typů komponent:

1. **text** - Textové bloky s HTML
2. **header** - Záhlaví dokumentu
3. **footer** - Patička dokumentu
4. **table** - Dynamické tabulky
5. **image** - Obrázky
6. **dynamicField** - Dynamická pole s formátováním
7. **line** - Oddělovací čáry
8. **box** - Kontejnery s obsahem

### 6. Template Examples

**invoice_template.json** - Profesionální faktura
- Logo a header
- Dodavatel/Odběratel boxy
- Tabulka položek
- Součty s DPH breakdown
- Platební údaje
- Poznámky

**quote_template.json** - Moderní nabídka
- Úvodní box s popisem
- Kontaktní informace
- Kalkulace položek
- Podmínky nabídky
- CTA sekce

**contract_template.json** - Základní smlouva
- Smluvní strany
- Články smlouvy
- Podpisové pole
- Právní texty

### 7. Documentation

**TEMPLATES_GUIDE.md** - Kompletní dokumentace (400+ řádků)
- Architektura systému
- Template JSON struktura
- Všechny typy komponent
- Jinja2 syntaxe a filtry
- API reference
- Frontend integrace
- Best practices
- Troubleshooting

**api_examples.md** - API příklady
- Kompletní request/response examples
- JavaScript/React příklady
- Error handling
- Base64 PDF dekódování

**README.md** - Quick start guide
- Instalace
- Základní použití
- API přehled
- Troubleshooting

### 8. Utility Scripts

**init_categories.py** - Inicializace kategorií
- Vytvoří 5 základních kategorií
- Safe - kontroluje existenci

**import_examples.py** - Import ukázkových šablon
- Automatický import z examples/
- Vazba na kategorie
- Clear všech šablon (dev mode)

### 9. Dependencies

Přidáno do requirements.txt:
- `weasyprint==62.3` - PDF generování
- `python-dateutil==2.8.2` - Datum parsing

Již existující závislosti použité:
- `jinja2==3.1.6` - Template engine
- `pydantic` - Validace
- `sqlalchemy` - ORM

## Datové struktury

### Template JSON Structure

```json
{
  "components": [
    {
      "id": "unique-id",
      "type": "text|header|footer|table|image|dynamicField|line|box",
      "position": { "x": 0, "y": 0 },
      "size": { "width": 100, "height": 50 },
      "props": {
        // Component-specific properties
      }
    }
  ]
}
```

### Sample Data Structures

**Invoice:**
```python
{
    "invoice_number": str,
    "issue_date": date,
    "supplier_name": str,
    "customer_name": str,
    "items": [{"name": str, "quantity": float, "unit_price": float}],
    "total": float
}
```

**Deal/Quote:**
```python
{
    "deal_number": str,
    "title": str,
    "company_name": str,
    "items": [...],
    "total": float
}
```

## API Flow

### Generate Invoice PDF

```
Client Request
    ↓
POST /api/templates/invoices/123/generate-pdf
    ↓
routes.generate_invoice_pdf()
    ↓
TemplateRenderService.generate_invoice_pdf()
    ↓
├─ _get_template_for_entity() - Najdi template
├─ _prepare_invoice_data()     - Připrav data
├─ render_template()            - Renderuj HTML
├─ _generate_pdf()              - HTML → PDF (WeasyPrint)
└─ _save_generated_document()   - Ulož do DB/MinIO
    ↓
Response: { pdf_base64, document_id, filename }
```

### Render Custom Template

```
Client Request
    ↓
POST /api/templates/templates/1/render
Body: { output_format: "pdf", data: {...} }
    ↓
routes.render_template()
    ↓
TemplateRenderService.render_template()
    ↓
├─ _validate_template_structure()
├─ _render_html()
│   ├─ _generate_html_header()
│   ├─ _render_component() (pro každou komponentu)
│   │   ├─ _render_text_component()
│   │   ├─ _render_table_component()
│   │   └─ ... (další typy)
│   └─ _generate_html_footer()
├─ Jinja2.render() - Substituce proměnných
└─ _generate_pdf() - HTML → PDF
    ↓
Response: { pdf_base64, size_bytes }
```

## File Structure

```
backend/apps/templates/
├── __init__.py                 # Module exports
├── model.py                    # SQLAlchemy models (3 modely)
├── schemas.py                  # Pydantic schemas (10+ schemas)
├── routes.py                   # FastAPI endpoints (18 endpoints)
├── service.py                  # Business logic (800+ řádků)
├── init_categories.py          # DB init script
├── import_examples.py          # Template import script
├── README.md                   # Quick start
├── TEMPLATES_GUIDE.md          # Complete documentation
├── IMPLEMENTATION_SUMMARY.md   # This file
└── examples/
    ├── invoice_template.json       # 300+ řádků
    ├── quote_template.json         # 250+ řádků
    ├── contract_template.json      # 200+ řádků
    └── api_examples.md             # 500+ řádků
```

**Celkem:**
- ~3000+ řádků kódu
- ~1500+ řádků dokumentace
- ~750+ řádků příkladů

## Key Features Highlights

### 1. Production-Ready Error Handling

```python
try:
    result = service.render_template(template, data, "pdf")
except HTTPException:
    raise  # Re-raise FastAPI exceptions
except Exception as e:
    logger.error(f"Error: {str(e)}", exc_info=True)
    raise HTTPException(status_code=500, detail=str(e))
```

### 2. Type Safety

- Všechny funkce mají type hints
- Pydantic validace na vstupu i výstupu
- SQLAlchemy typed columns

### 3. Logging

- Comprehensive logging
- Error tracking
- Performance monitoring potenciál

### 4. Security

- Permission checks na endpoints
- User authentication required
- Data sanitization připraveno

### 5. Flexibility

- JSON-based templates (editovatelné bez code changes)
- Jinja2 umožňuje komplexní logiku
- 8 typů komponent pokrývá většinu use cases
- Extensible - snadné přidat nové komponenty

### 6. Performance Considerations

- Template caching připraven (TODO)
- Async endpoints
- Efficient DB queries
- MinIO pro distributed storage

## Integration Points

### Existing Models Used

- `Invoice` (backend.core.models.invocie)
- `Deal` (backend.core.models.deal)
- `Document` (backend.apps.doc.model)
- `User` (backend.core.models.auth)

### Existing Services Used

- `get_current_user()` - Authentication
- `require_permissions()` - Authorization
- `get_db()` - Database session

### Frontend Integration Ready

- RESTful API
- Base64 PDF encoding pro frontend
- JSON template structure pro editor
- Preview endpoint pro live updates

## Testing Strategy

### Unit Tests (TODO)

```python
# tests/test_template_service.py
def test_render_simple_template():
    service = TemplateRenderService(db)
    template = create_test_template()
    data = {"name": "Test"}
    result = service.render_template(template, data, "html")
    assert result["success"] == True
```

### Integration Tests (TODO)

```python
def test_generate_invoice_pdf():
    invoice = create_test_invoice()
    response = client.post(f"/invoices/{invoice.id}/generate-pdf")
    assert response.status_code == 200
    assert "pdf_base64" in response.json()
```

### E2E Tests (TODO)

- Vytvoř šablonu → Renderuj → Vygeneruj PDF → Stáhni

## Deployment Checklist

- [x] Code implementation
- [x] API endpoints
- [x] Documentation
- [x] Examples
- [ ] Database migration
- [ ] WeasyPrint system dependencies
- [ ] MinIO configuration
- [ ] Environment variables
- [ ] Unit tests
- [ ] Integration tests
- [ ] Performance testing
- [ ] Security audit

## System Dependencies

### Ubuntu/Debian

```bash
sudo apt-get install \
    python3-dev \
    python3-pip \
    python3-cffi \
    libcairo2 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libgdk-pixbuf2.0-0 \
    libffi-dev \
    shared-mime-info
```

### macOS

```bash
brew install \
    python3 \
    cairo \
    pango \
    gdk-pixbuf \
    libffi
```

## Environment Variables

Doporučené env vars:

```env
# PDF Generation
PDF_CACHE_ENABLED=true
PDF_CACHE_TTL=3600

# MinIO (pro ukládání PDF)
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=...
MINIO_SECRET_KEY=...
MINIO_BUCKET_DOCUMENTS=documents

# Templates
TEMPLATE_MAX_SIZE_KB=5120  # Max velikost template JSON
```

## Performance Metrics (Expected)

- Template rendering (HTML): ~50-100ms
- PDF generation (A4, 1 page): ~200-500ms
- PDF generation (A4, 5 pages): ~500-1000ms
- Database query (template): ~10-20ms

## Future Enhancements

### Phase 2 (Priority High)

1. **Frontend WYSIWYG Editor**
   - Drag & drop komponenty
   - Live preview
   - Property editor
   - Template marketplace

2. **MinIO Storage Integration**
   - Automatické ukládání
   - Signed URLs
   - Retention policies

3. **Email Integration**
   - Automatické odesílání PDF
   - Email templates
   - Webhook notifikace

### Phase 3 (Priority Medium)

4. **Advanced Components**
   - Charts/Graphs
   - QR codes
   - Barcodes
   - Conditional rendering

5. **Multi-language Support**
   - i18n pro templates
   - Locale-specific formatting
   - Multiple currencies

6. **Batch Operations**
   - Bulk PDF generation
   - Background jobs (Celery)
   - Progress tracking

### Phase 4 (Priority Low)

7. **Analytics**
   - Template usage stats
   - Performance metrics
   - Error tracking

8. **Collaboration**
   - Template sharing
   - Comments
   - Version comparison

9. **Advanced Features**
   - Digital signatures
   - Watermarks
   - Custom fonts

## Known Limitations

1. **WeasyPrint CSS Support**
   - Limited CSS3 support
   - No flexbox/grid
   - Table-based layouts recommended

2. **Template Size**
   - Large templates (>5MB JSON) mohou být pomalé
   - Doporučeno: <2MB

3. **PDF Generation Performance**
   - Synchronní operace
   - Dlouhé dokumenty (>50 stran) mohou způsobit timeout
   - Řešení: Background jobs (TODO)

4. **MinIO Integration**
   - Zatím pouze DB záznam
   - Skutečné nahrání do MinIO TODO

## Maintenance

### Regular Tasks

- Cleanup starých vygenerovaných PDF (retention policy)
- Monitoring template usage
- Performance optimization
- Security updates

### Monitoring Points

- PDF generation failures
- Template rendering errors
- API response times
- Storage usage

## License & Credits

**Internal use only**

**Built with:**
- FastAPI
- SQLAlchemy
- WeasyPrint
- Jinja2
- Pydantic

**Created:** 2024-12-30
**Version:** 1.0.0

---

## Quick Start Commands

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Initialize categories
python -m backend.apps.templates.init_categories

# 3. Import example templates
python -m backend.apps.templates.import_examples

# 4. Run server
uvicorn main:app --reload

# 5. Test API
curl http://localhost:8000/api/templates/categories
```

## Support

Pro otázky a podporu kontaktujte vývojový tým.

**Status:** ✅ Production Ready (po dokončení deployment checklist)
