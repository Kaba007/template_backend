# backend/features/document_templates/schemas.py

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

# ============ Category Schemas ============

class DocumentCategoryBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    icon: Optional[str] = None
    parent_id: Optional[int] = None
    sort_order: int = 0
    default_page_settings: Optional[Dict[str, Any]] = None


class DocumentCategoryCreate(DocumentCategoryBase):
    pass


class DocumentCategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    sort_order: Optional[int] = None
    default_page_settings: Optional[Dict[str, Any]] = None


class DocumentCategoryResponse(DocumentCategoryBase):
    id: int
    created_at: datetime
    template_count: Optional[int] = 0

    class Config:
        from_attributes = True


class DocumentCategoryTree(DocumentCategoryResponse):
    children: List['DocumentCategoryTree'] = []


# ============ Template Schemas ============

class PageSettings(BaseModel):
    size: str = "A4"  # A4, A5, Letter
    orientation: str = "portrait"  # portrait, landscape
    margins: Dict[str, int] = {"top": 20, "right": 20, "bottom": 20, "left": 20}


class ComponentDefinition(BaseModel):
    id: str
    type: str  # "header", "text", "table", "dynamicField", atd.
    position: Dict[str, Any]
    size: Optional[Dict[str, Any]] = None
    props: Dict[str, Any]


class TemplateStyles(BaseModel):
    primaryColor: str = "#2563eb"
    fontFamily: str = "Arial"
    fontSize: int = 12


class DocumentTemplateBase(BaseModel):
    name: str
    description: Optional[str] = None
    category_id: Optional[int] = None
    template_json: Dict[str, Any]  # Pole komponent
    page_settings: Optional[PageSettings] = None
    styles: Optional[TemplateStyles] = None
    is_active: bool = True
    is_default: bool = False


class DocumentTemplateCreate(DocumentTemplateBase):
    pass


class DocumentTemplateUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[int] = None
    template_json: Optional[Dict[str, Any]] = None
    page_settings: Optional[PageSettings] = None
    styles: Optional[TemplateStyles] = None
    is_active: Optional[bool] = None
    is_default: Optional[bool] = None


class DocumentTemplateResponse(DocumentTemplateBase):
    id: int
    version: int
    created_at: datetime
    updated_at: datetime
    created_by: int
    category: Optional[DocumentCategoryResponse] = None

    class Config:
        from_attributes = True


class DocumentTemplateListItem(BaseModel):
    """Zjednodušená verze pro listy"""
    id: int
    name: str
    description: Optional[str]
    category_id: Optional[int]
    is_active: bool
    is_default: bool
    version: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ============ Render Request Schema ============

class RenderRequest(BaseModel):
    """Request pro renderování šablony s daty"""
    data: Dict[str, Any]  # Data pro naplnění šablony
    output_format: str = Field(default="html", pattern="^(html|pdf)$")  # html nebo pdf


class PreviewRequest(BaseModel):
    """Request pro náhled šablony s ukázkovými daty"""
    output_format: str = Field(default="html", pattern="^(html|pdf)$")


class RenderResponse(BaseModel):
    """Response pro renderování"""
    success: bool
    format: str  # html nebo pdf
    html: Optional[str] = None  # Pokud format=html
    pdf_base64: Optional[str] = None  # Pokud format=pdf (base64 encoded)
    template_id: int
    size_bytes: Optional[int] = None
    error: Optional[str] = None


class GeneratePDFRequest(BaseModel):
    """Request pro generování PDF"""
    template_id: Optional[int] = None  # Pokud None, použije se default pro kategorii
    save_to_storage: bool = True  # Zda uložit do MinIO
    data: Optional[Dict[str, Any]] = None  # Custom data (pokud není z entity)


class GeneratePDFResponse(BaseModel):
    """Response pro generování PDF"""
    success: bool
    format: str = "pdf"
    pdf_base64: Optional[str] = None
    template_id: int
    document_id: Optional[int] = None  # ID uloženého dokumentu v MinIO
    size_bytes: int
    filename: str
    error: Optional[str] = None