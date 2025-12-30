# backend/features/document_templates/routes.py

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.core.db import get_db
from backend.core.services.auth import get_current_user, require_permissions
from backend.core.models.auth import User, PermissionType
from .model import DocumentTemplate, DocumentCategory, GeneratedDocument
from .schemas import *
from backend.core.middleware.cache import cache, invalidate_cache

router = APIRouter()

# ==================== CATEGORIES ====================

@router.get("/categories",
            response_model=List[DocumentCategoryResponse],
            dependencies=[Depends(require_permissions("documents", PermissionType.READ))])
@cache(ttl=300, prefix="templates:categories")
async def get_categories(
    include_count: bool = True,
    db: Session = Depends(get_db)
):
    """Získání všech kategorií šablon"""
    categories = db.query(DocumentCategory).order_by(
        DocumentCategory.sort_order,
        DocumentCategory.name
    ).all()
    
    if include_count:
        result = []
        for cat in categories:
            cat_dict = {
                **cat.__dict__,
                "template_count": db.query(DocumentTemplate).filter(
                    DocumentTemplate.category_id == cat.id,
                    DocumentTemplate.is_active == True
                ).count()
            }
            result.append(DocumentCategoryResponse(**cat_dict))
        return result
    
    return categories


@router.get("/categories/tree",
            response_model=List[DocumentCategoryTree],
            dependencies=[Depends(require_permissions("documents", PermissionType.READ))])
async def get_categories_tree(db: Session = Depends(get_db)):
    """Získání kategorií jako stromová struktura"""
    
    def build_tree(parent_id: Optional[int] = None) -> List[DocumentCategoryTree]:
        categories = db.query(DocumentCategory).filter(
            DocumentCategory.parent_id == parent_id
        ).order_by(DocumentCategory.sort_order).all()
        
        result = []
        for cat in categories:
            cat_dict = cat.__dict__.copy()
            cat_dict["template_count"] = db.query(DocumentTemplate).filter(
                DocumentTemplate.category_id == cat.id,
                DocumentTemplate.is_active == True
            ).count()
            cat_dict["children"] = build_tree(cat.id)
            result.append(DocumentCategoryTree(**cat_dict))
        
        return result
    
    return build_tree()


@router.post("/categories",
             response_model=DocumentCategoryResponse,
             dependencies=[Depends(require_permissions("documents", PermissionType.WRITE))])
async def create_category(
    category: DocumentCategoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Vytvoření nové kategorie"""
    
    # Kontrola duplicit
    existing = db.query(DocumentCategory).filter(
        DocumentCategory.slug == category.slug
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Category with this slug already exists")
    
    db_category = DocumentCategory(**category.dict())
    db.add(db_category)
    db.commit()
    db.refresh(db_category)

    # Invalidate cache
    invalidate_cache("templates:categories:*")

    return db_category


@router.put("/categories/{category_id}",
            response_model=DocumentCategoryResponse,
            dependencies=[Depends(require_permissions("documents", PermissionType.WRITE))])
async def update_category(
    category_id: int,
    category: DocumentCategoryUpdate,
    db: Session = Depends(get_db)
):
    """Aktualizace kategorie"""
    db_category = db.query(DocumentCategory).filter(
        DocumentCategory.id == category_id
    ).first()
    
    if not db_category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    for key, value in category.dict(exclude_unset=True).items():
        setattr(db_category, key, value)
    
    db.commit()
    db.refresh(db_category)
    
    return db_category


@router.delete("/categories/{category_id}",
               dependencies=[Depends(require_permissions("documents", PermissionType.WRITE))])
async def delete_category(
    category_id: int,
    db: Session = Depends(get_db)
):
    """Smazání kategorie"""
    db_category = db.query(DocumentCategory).filter(
        DocumentCategory.id == category_id
    ).first()
    
    if not db_category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Kontrola, zda kategorie obsahuje šablony
    template_count = db.query(DocumentTemplate).filter(
        DocumentTemplate.category_id == category_id
    ).count()
    
    if template_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete category with {template_count} templates"
        )
    
    db.delete(db_category)
    db.commit()
    
    return {"success": True, "message": "Category deleted"}


# ==================== TEMPLATES ====================

@router.get("/templates",
            response_model=List[DocumentTemplateResponse],
            dependencies=[Depends(require_permissions("documents", PermissionType.READ))])
@cache(ttl=300, prefix="templates:list")
async def get_templates(
    category_id: Optional[int] = None,
    is_active: Optional[bool] = True,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """List templates with full configuration data"""
    query = db.query(DocumentTemplate)

    if category_id is not None:
        query = query.filter(DocumentTemplate.category_id == category_id)

    if is_active is not None:
        query = query.filter(DocumentTemplate.is_active == is_active)

    templates = query.order_by(
        DocumentTemplate.updated_at.desc()
    ).offset(skip).limit(limit).all()

    return templates


@router.get("/templates/{template_id}",
            response_model=DocumentTemplateResponse,
            dependencies=[Depends(require_permissions("documents", PermissionType.READ))])
async def get_template(
    template_id: int,
    db: Session = Depends(get_db)
):
    """Detail šablony"""
    template = db.query(DocumentTemplate).filter(
        DocumentTemplate.id == template_id
    ).first()
    
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    return template


@router.post("/templates",
             response_model=DocumentTemplateResponse,
             dependencies=[Depends(require_permissions("documents", PermissionType.WRITE))])
async def create_template(
    template: DocumentTemplateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Vytvoření nové šablony"""
    
    # Pokud je označena jako default, zruš default u ostatních v kategorii
    if template.is_default and template.category_id:
        db.query(DocumentTemplate).filter(
            DocumentTemplate.category_id == template.category_id,
            DocumentTemplate.is_default == True
        ).update({"is_default": False})
    
    db_template = DocumentTemplate(
        **template.dict(),
        created_by=current_user.id
    )

    db.add(db_template)
    db.commit()
    db.refresh(db_template)

    # Invalidate cache
    invalidate_cache("templates:list:*")

    return db_template


@router.put("/templates/{template_id}",
            response_model=DocumentTemplateResponse,
            dependencies=[Depends(require_permissions("documents", PermissionType.WRITE))])
async def update_template(
    template_id: int,
    template: DocumentTemplateUpdate,
    create_version: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Aktualizace šablony
    create_version=True vytvoří novou verzi místo přepsání
    """
    db_template = db.query(DocumentTemplate).filter(
        DocumentTemplate.id == template_id
    ).first()
    
    if not db_template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    if create_version:
        # Vytvoř novou verzi
        new_template = DocumentTemplate(
            name=template.name or db_template.name,
            description=template.description or db_template.description,
            category_id=template.category_id or db_template.category_id,
            template_json=template.template_json or db_template.template_json,
            page_settings=template.page_settings or db_template.page_settings,
            styles=template.styles or db_template.styles,
            version=db_template.version + 1,
            parent_version_id=db_template.id,
            created_by=current_user.id
        )
        db.add(new_template)
        db.commit()
        db.refresh(new_template)
        return new_template
    else:
        # Přepiš stávající
        for key, value in template.dict(exclude_unset=True).items():
            setattr(db_template, key, value)

        db_template.version += 1
        db.commit()
        db.refresh(db_template)

        # Invalidate cache
        invalidate_cache("templates:list:*")

        return db_template


@router.delete("/templates/{template_id}",
               dependencies=[Depends(require_permissions("documents", PermissionType.WRITE))])
async def delete_template(
    template_id: int,
    soft_delete: bool = True,
    db: Session = Depends(get_db)
):
    """Smazání šablony (soft delete = is_active=False)"""
    db_template = db.query(DocumentTemplate).filter(
        DocumentTemplate.id == template_id
    ).first()
    
    if not db_template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    if soft_delete:
        db_template.is_active = False
        db.commit()
        return {"success": True, "message": "Template deactivated"}
    else:
        db.delete(db_template)
        db.commit()
        return {"success": True, "message": "Template deleted"}


@router.post("/templates/{template_id}/duplicate",
             response_model=DocumentTemplateResponse,
             dependencies=[Depends(require_permissions("documents", PermissionType.WRITE))])
async def duplicate_template(
    template_id: int,
    new_name: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Duplikace šablony"""
    original = db.query(DocumentTemplate).filter(
        DocumentTemplate.id == template_id
    ).first()

    if not original:
        raise HTTPException(status_code=404, detail="Template not found")

    duplicate = DocumentTemplate(
        name=new_name or f"{original.name} (kopie)",
        description=original.description,
        category_id=original.category_id,
        template_json=original.template_json,
        page_settings=original.page_settings,
        styles=original.styles,
        version=1,
        is_default=False,
        created_by=current_user.id
    )

    db.add(duplicate)
    db.commit()
    db.refresh(duplicate)

    return duplicate


# ==================== RENDERING & PDF GENERATION ====================

@router.post("/templates/{template_id}/render",
             dependencies=[Depends(require_permissions("documents", PermissionType.READ))])
async def render_template(
    template_id: int,
    request: RenderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Renderuje šablonu s poskytnutými daty.

    Podporuje:
    - output_format: "html" nebo "pdf"
    - Dynamické proměnné: {{ variable }}
    - Komponenty: header, footer, text, table, image, dynamicField

    Returns:
        - html: HTML string (pokud output_format=html)
        - pdf: Base64 encoded PDF (pokud output_format=pdf)
    """
    from .service import TemplateRenderService
    import base64

    # Najdi šablonu
    template = db.query(DocumentTemplate).filter(
        DocumentTemplate.id == template_id
    ).first()

    if not template:
        raise HTTPException(status_code=404, detail="Template not found")

    # Renderuj
    service = TemplateRenderService(db)
    result = service.render_template(template, request.data, request.output_format)

    # Příprava response
    response = {
        "success": result["success"],
        "format": result["format"],
        "template_id": result["template_id"]
    }

    if result["format"] == "html":
        response["html"] = result["html"]
    elif result["format"] == "pdf":
        response["pdf_base64"] = base64.b64encode(result["pdf"]).decode('utf-8')
        response["size_bytes"] = result["size_bytes"]

    return response


@router.post("/templates/{template_id}/preview",
             dependencies=[Depends(require_permissions("documents", PermissionType.READ))])
async def preview_template(
    template_id: int,
    request: PreviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Náhled šablony s ukázkovými daty.

    Automaticky generuje ukázková data podle kategorie šablony:
    - invoices: Ukázková faktura
    - quotes: Ukázková nabídka
    - contracts: Ukázková smlouva

    Returns:
        - html: HTML string (pokud output_format=html)
        - pdf: Base64 encoded PDF (pokud output_format=pdf)
    """
    from .service import TemplateRenderService
    import base64

    # Najdi šablonu
    template = db.query(DocumentTemplate).filter(
        DocumentTemplate.id == template_id
    ).first()

    if not template:
        raise HTTPException(status_code=404, detail="Template not found")

    # Vygeneruj náhled
    service = TemplateRenderService(db)
    result = service.preview_template(template, request.output_format)

    # Příprava response
    response = {
        "success": result["success"],
        "format": result["format"],
        "template_id": result["template_id"]
    }

    if result["format"] == "html":
        response["html"] = result["html"]
    elif result["format"] == "pdf":
        response["pdf_base64"] = base64.b64encode(result["pdf"]).decode('utf-8')
        response["size_bytes"] = result["size_bytes"]

    return response


@router.post("/invoices/{invoice_id}/generate-pdf",
             dependencies=[Depends(require_permissions("invoices", PermissionType.READ))])
async def generate_invoice_pdf(
    invoice_id: int,
    request: GeneratePDFRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Vygeneruje PDF faktury.

    Args:
        invoice_id: ID faktury
        request.template_id: ID šablony (optional - použije se default pro "invoices")
        request.save_to_storage: Zda uložit do MinIO (default: True)

    Returns:
        PDF jako base64 string + metadata
    """
    from .service import TemplateRenderService
    from backend.core.models.invocie import Invoice
    import base64

    # Najdi fakturu
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()

    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    # Kontrola oprávnění - uživatel musí být vlastník nebo mít admin práva
    if invoice.created_by != current_user.id:
        # TODO: Přidat kontrolu admin práv
        pass

    # Generuj PDF
    service = TemplateRenderService(db)
    result = service.generate_invoice_pdf(
        invoice=invoice,
        template_id=request.template_id,
        save_to_storage=request.save_to_storage
    )

    # Příprava response
    response = {
        "success": result["success"],
        "format": result["format"],
        "template_id": result["template_id"],
        "pdf_base64": base64.b64encode(result["pdf"]).decode('utf-8'),
        "size_bytes": result["size_bytes"],
        "filename": f"invoice_{invoice.invoice_number}.pdf"
    }

    if "document_id" in result:
        response["document_id"] = result["document_id"]

    return response


@router.post("/deals/{deal_id}/generate-quote",
             dependencies=[Depends(require_permissions("deals", PermissionType.READ))])
async def generate_deal_quote_pdf(
    deal_id: int,
    request: GeneratePDFRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Vygeneruje PDF cenové nabídky z dealu.

    Args:
        deal_id: ID dealu
        request.template_id: ID šablony (optional - použije se default pro "quotes")
        request.save_to_storage: Zda uložit do MinIO (default: True)

    Returns:
        PDF jako base64 string + metadata
    """
    from .service import TemplateRenderService
    from backend.core.models.deal import Deal
    import base64

    # Najdi deal
    deal = db.query(Deal).filter(Deal.id == deal_id).first()

    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")

    # Kontrola oprávnění
    if deal.user_id != current_user.id:
        # TODO: Přidat kontrolu admin práv
        pass

    # Generuj PDF
    service = TemplateRenderService(db)
    result = service.generate_deal_quote_pdf(
        deal=deal,
        template_id=request.template_id,
        save_to_storage=request.save_to_storage
    )

    # Příprava response
    response = {
        "success": result["success"],
        "format": result["format"],
        "template_id": result["template_id"],
        "pdf_base64": base64.b64encode(result["pdf"]).decode('utf-8'),
        "size_bytes": result["size_bytes"],
        "filename": f"quote_{deal.deal_number}.pdf"
    }

    if "document_id" in result:
        response["document_id"] = result["document_id"]

    return response

