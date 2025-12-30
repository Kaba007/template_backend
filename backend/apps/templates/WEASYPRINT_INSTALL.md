# WeasyPrint Installation Guide

Detailní průvodce instalací WeasyPrint pro různé platformy.

## Co je WeasyPrint?

WeasyPrint je Python knihovna pro konverzi HTML/CSS do PDF. Používá:
- Cairo pro vykreslování
- Pango pro text layout
- GdkPixbuf pro obrázky

## Instalace podle platformy

### Ubuntu / Debian

#### Krok 1: System dependencies

```bash
sudo apt-get update
sudo apt-get install -y \
    python3-dev \
    python3-pip \
    python3-cffi \
    python3-brotli \
    libcairo2 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libgdk-pixbuf2.0-0 \
    libffi-dev \
    shared-mime-info
```

#### Krok 2: Python package

```bash
pip install weasyprint==62.3
```

#### Ověření instalace

```bash
python3 -c "import weasyprint; print(weasyprint.__version__)"
# Mělo by vypsat: 62.3
```

---

### macOS

#### Krok 1: Homebrew dependencies

```bash
# Pokud nemáš Homebrew, nainstaluj:
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# System dependencies
brew install \
    python3 \
    cairo \
    pango \
    gdk-pixbuf \
    libffi
```

#### Krok 2: Python package

```bash
pip3 install weasyprint==62.3
```

#### Ověření instalace

```bash
python3 -c "import weasyprint; print(weasyprint.__version__)"
```

---

### Windows

WeasyPrint na Windows je složitější. Doporučujeme použít **WSL2** nebo **Docker**.

#### Varianta A: WSL2 (doporučeno)

1. Nainstaluj WSL2:
```powershell
wsl --install
```

2. V WSL použij Ubuntu instrukce výše

#### Varianta B: Nativní Windows (experimentální)

1. Nainstaluj GTK3 runtime:
   - Stáhni: https://github.com/tschoonj/GTK-for-Windows-Runtime-Environment-Installer
   - Spusť installer
   - Přidej do PATH: `C:\Program Files\GTK3-Runtime Win64\bin`

2. Nainstaluj WeasyPrint:
```cmd
pip install weasyprint==62.3
```

---

### Docker

Nejjednodušší způsob pro development i production.

#### Dockerfile

```dockerfile
FROM python:3.11-slim

# Install system dependencies
RUN apt-get update && apt-get install -y \
    libcairo2 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libgdk-pixbuf2.0-0 \
    libffi-dev \
    shared-mime-info \
    && rm -rf /var/lib/apt/lists/*

# Install Python packages
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Your app
COPY . /app
WORKDIR /app

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

#### docker-compose.yml

```yaml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "8000:8000"
    volumes:
      - ./backend:/app/backend
    environment:
      - DATABASE_URL=postgresql://user:pass@db:5432/mydb
```

---

## Troubleshooting

### Error: "cairo >= X.Y is required"

**Řešení Ubuntu/Debian:**
```bash
sudo apt-get install --reinstall libcairo2 libcairo2-dev
```

**Řešení macOS:**
```bash
brew reinstall cairo
```

---

### Error: "cannot find -lcairo"

Chybí cairo development knihovny.

**Ubuntu/Debian:**
```bash
sudo apt-get install libcairo2-dev
```

**macOS:**
```bash
brew install cairo
```

---

### Error: "No module named 'cffi'"

**Řešení:**
```bash
pip install cffi
```

---

### Error: "Fontconfig error"

Chybí fonts nebo fontconfig.

**Ubuntu/Debian:**
```bash
sudo apt-get install fontconfig fonts-liberation
fc-cache -fv
```

**macOS:**
```bash
brew install fontconfig
```

---

### PDF obsahuje "tofu" (□) místo textu

Chybí fonty.

**Ubuntu/Debian:**
```bash
sudo apt-get install \
    fonts-liberation \
    fonts-dejavu-core \
    fonts-noto
```

**macOS:**
```bash
brew tap homebrew/cask-fonts
brew install --cask font-liberation-sans
```

---

### Error: "Failed to load library"

LD_LIBRARY_PATH není správně nastaven.

**Dočasné řešení:**
```bash
export LD_LIBRARY_PATH=/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
```

**Trvalé řešení (Ubuntu):**
```bash
echo "export LD_LIBRARY_PATH=/usr/lib/x86_64-linux-gnu:\$LD_LIBRARY_PATH" >> ~/.bashrc
source ~/.bashrc
```

---

### WeasyPrint je pomalý

**Optimalizace:**

1. **Cache fonts:**
```python
# V production env nastav:
os.environ['FONTCONFIG_FILE'] = '/path/to/fonts.conf'
```

2. **Použij CDN pro obrázky:**
```html
<!-- Místo lokálních souborů -->
<img src="https://cdn.example.com/logo.png">
```

3. **Optimalizuj CSS:**
- Vyvaruj se složitých selektorů
- Minimalizuj @import
- Inline kritické CSS

---

## Testing WeasyPrint

### Jednoduchý test

```python
from weasyprint import HTML

# Vytvoř jednoduché PDF
html = HTML(string='<h1>Hello, World!</h1>')
pdf = html.write_pdf()

# Ulož
with open('test.pdf', 'wb') as f:
    f.write(pdf)

print("PDF vytvořeno: test.pdf")
```

### Test s CSS

```python
from weasyprint import HTML, CSS

html = HTML(string='''
    <html>
    <body>
        <h1 class="title">Test PDF</h1>
        <p>Toto je testovací dokument.</p>
    </body>
    </html>
''')

css = CSS(string='''
    .title {
        color: #2563eb;
        font-size: 32px;
    }
''')

pdf = html.write_pdf(stylesheets=[css])

with open('test_styled.pdf', 'wb') as f:
    f.write(pdf)

print("Stylované PDF vytvořeno: test_styled.pdf")
```

### Test s našimi templates

```python
from backend.apps.templates.service import TemplateRenderService
from backend.apps.templates.model import DocumentTemplate
from backend.core.db import SessionLocal

db = SessionLocal()

# Najdi šablonu
template = db.query(DocumentTemplate).first()

if template:
    service = TemplateRenderService(db)

    # Test data
    data = {
        "invoice_number": "TEST001",
        "total": 10000
    }

    # Vygeneruj PDF
    result = service.render_template(template, data, "pdf")

    # Ulož
    with open('template_test.pdf', 'wb') as f:
        f.write(result["pdf"])

    print(f"Template PDF vytvořeno: template_test.pdf ({result['size_bytes']} bytes)")
else:
    print("Žádná šablona nenalezena")
```

---

## Production Checklist

- [ ] System dependencies nainstalovány
- [ ] WeasyPrint nainstalován a testován
- [ ] Fonty nainstalovány (Liberation, DejaVu, Noto)
- [ ] FontConfig cache aktualizován (`fc-cache -fv`)
- [ ] PDF generation testován s reálnými daty
- [ ] Performance monitoring nastaven
- [ ] Error logging funkční
- [ ] Timeout limity nastaveny (pro dlouhé dokumenty)
- [ ] Memory limity nastaveny

---

## Performance Tuning

### Systémové nastavení

```bash
# Zvětši file descriptors limit
ulimit -n 4096

# V production (systemd service):
# /etc/systemd/system/myapp.service
[Service]
LimitNOFILE=4096
```

### Python optimalizace

```python
import os

# Cache fonty
os.environ['FONTCONFIG_FILE'] = '/etc/fonts/fonts.conf'

# WeasyPrint optimalizace
from weasyprint import HTML, CSS

# Re-použij CSS objekty
GLOBAL_CSS = CSS(string='...')

def generate_pdf(html_string):
    html = HTML(string=html_string)
    return html.write_pdf(stylesheets=[GLOBAL_CSS])
```

---

## Monitoring

### Log WeasyPrint warnings

```python
import logging

# Enable WeasyPrint logging
logging.getLogger('weasyprint').setLevel(logging.WARNING)
```

### Track generation time

```python
import time

start = time.time()
pdf = html.write_pdf()
duration = time.time() - start

logger.info(f"PDF generated in {duration:.2f}s, size: {len(pdf)} bytes")
```

---

## Alternativy k WeasyPrint

Pokud WeasyPrint nefunguje, zvažte:

1. **wkhtmltopdf** - Rychlejší, ale starší technologie
2. **Puppeteer** (Node.js) - Headless Chrome
3. **Prince XML** - Komerční, velmi kvalitní
4. **ReportLab** - Python, programatické API (ne HTML)

---

## Resources

- **Documentation:** https://doc.courtbouillon.org/weasyprint/
- **GitHub:** https://github.com/Kozea/WeasyPrint
- **CSS Support:** https://doc.courtbouillon.org/weasyprint/stable/features.html
- **Issues:** https://github.com/Kozea/WeasyPrint/issues

---

## Support

V případě problémů:

1. Zkontroluj system dependencies: `ldd $(which python3)`
2. Zkontroluj Python packages: `pip list | grep -i weasyprint`
3. Test simple PDF generation (viz výše)
4. Zkontroluj logs: `journalctl -u myapp -f`
5. Otevři issue na GitHubu

---

**Verze:** 1.0.0
**Poslední update:** 2024-12-30
