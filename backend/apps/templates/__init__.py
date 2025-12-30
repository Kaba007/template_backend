"""
Document Templates Module

Kompletní systém pro správu šablon dokumentů a generování PDF.

Hlavní komponenty:
- model.py: Database modely
- schemas.py: Pydantic schemas pro API
- routes.py: FastAPI endpoints
- service.py: Business logika pro renderování

Použití:
    from backend.apps.templates.service import TemplateRenderService
    from backend.apps.templates.model import DocumentTemplate

    service = TemplateRenderService(db)
    result = service.generate_invoice_pdf(invoice)
"""

from .model import DocumentTemplate, DocumentCategory, GeneratedDocument
from .service import TemplateRenderService

__all__ = [
    'DocumentTemplate',
    'DocumentCategory',
    'GeneratedDocument',
    'TemplateRenderService'
]
