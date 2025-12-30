# backend/apps/templates/service.py

import re
import logging
import json
import io
from typing import Dict, Any, Optional, List
from datetime import datetime, date
from pathlib import Path

from sqlalchemy.orm import Session
from fastapi import HTTPException
from weasyprint import HTML, CSS
from jinja2 import Template, Environment, BaseLoader

from backend.apps.doc.model import Document
from backend.apps.doc.utils import get_entity_info
from .model import DocumentTemplate, GeneratedDocument
from backend.core.models.invocie import Invoice
from backend.core.models.deal import Deal

logger = logging.getLogger(__name__)


class TemplateRenderService:
    """
    Služba pro renderování šablon dokumentů a generování PDF.

    Podporuje:
    - Dynamické proměnné pomocí Jinja2 syntaxe: {{ variable }}
    - Komponenty: header, footer, text, table, image, dynamicField
    - Styly z page_settings a styles
    - HTML a PDF výstup
    """

    def __init__(self, db: Session):
        self.db = db
        self.jinja_env = Environment(loader=BaseLoader())

        # Přidání vlastních filtrů pro Jinja2
        self.jinja_env.filters['currency'] = self._format_currency
        self.jinja_env.filters['date'] = self._format_date
        self.jinja_env.filters['number'] = self._format_number

    @staticmethod
    def _serialize_for_json(obj: Any) -> Any:
        """
        Rekurzivně serializuje objekty pro JSON storage.
        Konvertuje datetime a date objekty na ISO formát stringy.
        """
        if isinstance(obj, (datetime, date)):
            return obj.isoformat()
        elif isinstance(obj, dict):
            return {key: TemplateRenderService._serialize_for_json(value) for key, value in obj.items()}
        elif isinstance(obj, list):
            return [TemplateRenderService._serialize_for_json(item) for item in obj]
        else:
            return obj

    # ==================== PUBLIC METHODS ====================

    def render_template(
        self,
        template: DocumentTemplate,
        data: Dict[str, Any],
        output_format: str = "html"
    ) -> Dict[str, Any]:
        """
        Renderuje šablonu s daty.

        Args:
            template: DocumentTemplate instance
            data: Slovník s daty pro substituci
            output_format: "html" nebo "pdf"

        Returns:
            Dict s výsledkem: {"html": str} nebo {"pdf": bytes}

        Raises:
            HTTPException při chybě renderování
        """
        try:
            # Validace šablony
            self._validate_template_structure(template)

            # Renderování HTML
            html_content = self._render_html(template, data)

            if output_format == "html":
                return {
                    "success": True,
                    "format": "html",
                    "html": html_content,
                    "template_id": template.id
                }

            elif output_format == "pdf":
                # Generování PDF
                pdf_bytes = self._generate_pdf(html_content, template)

                return {
                    "success": True,
                    "format": "pdf",
                    "pdf": pdf_bytes,
                    "template_id": template.id,
                    "size_bytes": len(pdf_bytes)
                }

            else:
                raise HTTPException(
                    status_code=400,
                    detail=f"Unsupported format: {output_format}"
                )

        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error rendering template {template.id}: {str(e)}", exc_info=True)
            raise HTTPException(
                status_code=500,
                detail=f"Template rendering failed: {str(e)}"
            )

    def preview_template(
        self,
        template: DocumentTemplate,
        output_format: str = "html"
    ) -> Dict[str, Any]:
        """
        Náhled šablony s ukázkovými daty.

        Args:
            template: DocumentTemplate instance
            output_format: "html" nebo "pdf"

        Returns:
            Dict s výsledkem
        """
        # Generuj ukázková data podle kategorie
        sample_data = self._generate_sample_data(template)

        return self.render_template(template, sample_data, output_format)

    def generate_invoice_pdf(
        self,
        invoice: Invoice,
        template_id: Optional[int] = None,
        save_to_storage: bool = True
    ) -> Dict[str, Any]:
        """
        Vygeneruje PDF faktury.

        Args:
            invoice: Invoice instance
            template_id: ID šablony (pokud None, použije se default pro kategorii "invoices")
            save_to_storage: Zda uložit do MinIO

        Returns:
            Dict s výsledkem včetně PDF bytes a případně Document ID
        """
        try:
            # Získej šablonu
            template = self._get_template_for_entity("invoices", template_id)

            # Připrav data faktury
            invoice_data = self._prepare_invoice_data(invoice)

            # Renderuj PDF
            result = self.render_template(template, invoice_data, "pdf")

            # Ulož do MinIO pokud je požadováno
            if save_to_storage:
                document = self._save_generated_document(
                    template=template,
                    entity_type="invoices",
                    entity_id=invoice.id,
                    pdf_bytes=result["pdf"],
                    filename=f"invoice_{invoice.invoice_number}.pdf",
                    data_snapshot=invoice_data
                )
                result["document_id"] = document.id
                result["document"] = document

            return result

        except Exception as e:
            logger.error(f"Error generating invoice PDF {invoice.id}: {str(e)}", exc_info=True)
            raise HTTPException(
                status_code=500,
                detail=f"Failed to generate invoice PDF: {str(e)}"
            )

    def generate_deal_quote_pdf(
        self,
        deal: Deal,
        template_id: Optional[int] = None,
        save_to_storage: bool = True
    ) -> Dict[str, Any]:
        """
        Vygeneruje PDF nabídky/cenové nabídky z dealu.

        Args:
            deal: Deal instance
            template_id: ID šablony (pokud None, použije se default pro kategorii "quotes")
            save_to_storage: Zda uložit do MinIO

        Returns:
            Dict s výsledkem včetně PDF bytes a případně Document ID
        """
        try:
            # Získej šablonu
            template = self._get_template_for_entity("quotes", template_id)

            # Připrav data dealu
            deal_data = self._prepare_deal_data(deal)

            # Renderuj PDF
            result = self.render_template(template, deal_data, "pdf")

            # Ulož do MinIO pokud je požadováno
            if save_to_storage:
                document = self._save_generated_document(
                    template=template,
                    entity_type="deals",
                    entity_id=deal.id,
                    pdf_bytes=result["pdf"],
                    filename=f"quote_{deal.deal_number}.pdf",
                    data_snapshot=deal_data
                )
                result["document_id"] = document.id
                result["document"] = document

            return result

        except Exception as e:
            logger.error(f"Error generating deal quote PDF {deal.id}: {str(e)}", exc_info=True)
            raise HTTPException(
                status_code=500,
                detail=f"Failed to generate deal quote PDF: {str(e)}"
            )

    # ==================== PRIVATE METHODS - RENDERING ====================

    def _render_html(self, template: DocumentTemplate, data: Dict[str, Any]) -> str:
        """Renderuje šablonu do HTML."""

        # Připrav page settings
        page_settings = template.page_settings or {}
        styles = template.styles or {}
        components = template.template_json.get("components", [])

        # Vygeneruj HTML strukturu
        html_parts = []
        html_parts.append(self._generate_html_header(page_settings, styles))

        # Renderuj komponenty
        for component in components:
            html_parts.append(self._render_component(component, data))

        html_parts.append(self._generate_html_footer())

        # Spojení do finálního HTML
        full_html = "\n".join(html_parts)

        # Aplikuj Jinja2 pro substituci proměnných
        jinja_template = self.jinja_env.from_string(full_html)
        rendered_html = jinja_template.render(**data)

        return rendered_html

    def _render_component(self, component: Dict[str, Any], data: Dict[str, Any]) -> str:
        """Renderuje jednotlivou komponentu."""

        component_type = component.get("type")
        component_id = component.get("id", "")
        props = component.get("props", {})
        position = component.get("position", {})
        size = component.get("size", {})

        # Styly pro pozici a velikost
        style_attrs = self._build_component_styles(position, size, props)

        # Renderuj podle typu
        if component_type == "header":
            return self._render_header_component(props, style_attrs)

        elif component_type == "footer":
            return self._render_footer_component(props, style_attrs)

        elif component_type == "text":
            return self._render_text_component(props, style_attrs)

        elif component_type == "table":
            return self._render_table_component(props, style_attrs)

        elif component_type == "image":
            return self._render_image_component(props, style_attrs)

        elif component_type == "dynamicField":
            return self._render_dynamic_field_component(props, style_attrs)

        elif component_type == "line":
            return self._render_line_component(props, style_attrs)

        elif component_type == "box":
            return self._render_box_component(props, style_attrs)

        else:
            logger.warning(f"Unknown component type: {component_type}")
            return f"<!-- Unknown component: {component_type} -->"

    def _render_header_component(self, props: Dict[str, Any], style: str) -> str:
        """Renderuje header komponentu."""
        content = props.get("content", "")
        align = props.get("align", "left")

        return f'''
        <div class="component-header" style="{style} text-align: {align};">
            <div class="header-content">{content}</div>
        </div>
        '''

    def _render_footer_component(self, props: Dict[str, Any], style: str) -> str:
        """Renderuje footer komponentu."""
        content = props.get("content", "")
        align = props.get("align", "center")

        return f'''
        <div class="component-footer" style="{style} text-align: {align};">
            <div class="footer-content">{content}</div>
        </div>
        '''

    def _render_text_component(self, props: Dict[str, Any], style: str) -> str:
        """Renderuje text komponentu."""
        content = props.get("content", "")
        fontSize = props.get("fontSize", 12)
        fontWeight = props.get("fontWeight", "normal")
        color = props.get("color", "#000000")
        align = props.get("align", "left")

        text_style = f"font-size: {fontSize}px; font-weight: {fontWeight}; color: {color}; text-align: {align};"

        return f'''
        <div class="component-text" style="{style}">
            <p style="{text_style}">{content}</p>
        </div>
        '''

    def _render_table_component(self, props: Dict[str, Any], style: str) -> str:
        """Renderuje tabulku (např. položky faktury)."""
        columns = props.get("columns", [])
        dataSource = props.get("dataSource", "items")  # Jméno proměnné v datech
        showHeader = props.get("showHeader", True)

        table_html = f'<div class="component-table" style="{style}">'
        table_html += '<table class="data-table">'

        # Header
        if showHeader and columns:
            table_html += '<thead><tr>'
            for col in columns:
                table_html += f'<th>{col.get("title", "")}</th>'
            table_html += '</tr></thead>'

        # Body - použijeme Jinja2 for loop
        table_html += '<tbody>'
        table_html += f'{{% for item in {dataSource} %}}'
        table_html += '<tr>'
        for col in columns:
            field = col.get("dataIndex", "")
            # Pokud je field celý výraz (např. "quantity * unit_price"), použij ho přímo
            if any(op in field for op in ['*', '+', '-', '/', '(', ')']):
                table_html += f'<td>{{{{ {field} }}}}</td>'
            else:
                table_html += f'<td>{{{{ item.{field} }}}}</td>'
        table_html += '</tr>'
        table_html += '{% endfor %}'
        table_html += '</tbody>'

        table_html += '</table></div>'

        return table_html

    def _render_image_component(self, props: Dict[str, Any], style: str) -> str:
        """Renderuje obrázek."""
        src = props.get("src", "")
        alt = props.get("alt", "Image")
        width = props.get("width", "auto")
        height = props.get("height", "auto")

        img_style = f"width: {width}; height: {height};"

        return f'''
        <div class="component-image" style="{style}">
            <img src="{src}" alt="{alt}" style="{img_style}" />
        </div>
        '''

    def _render_dynamic_field_component(self, props: Dict[str, Any], style: str) -> str:
        """Renderuje dynamické pole (proměnná)."""
        field = props.get("field", "")
        label = props.get("label", "")
        format = props.get("format", "text")  # text, currency, date, number

        # Vytvoř Jinja2 výraz podle formátu
        if format == "currency":
            value_expr = f"{{{{ {field} | currency }}}}"
        elif format == "date":
            value_expr = f"{{{{ {field} | date }}}}"
        elif format == "number":
            value_expr = f"{{{{ {field} | number }}}}"
        else:
            value_expr = f"{{{{ {field} }}}}"

        return f'''
        <div class="component-dynamic-field" style="{style}">
            {f'<span class="field-label">{label}:</span>' if label else ''}
            <span class="field-value">{value_expr}</span>
        </div>
        '''

    def _render_line_component(self, props: Dict[str, Any], style: str) -> str:
        """Renderuje vodorovnou čáru."""
        color = props.get("color", "#000000")
        thickness = props.get("thickness", 1)

        line_style = f"border-top: {thickness}px solid {color}; margin: 10px 0;"

        return f'<hr class="component-line" style="{style} {line_style}" />'

    def _render_box_component(self, props: Dict[str, Any], style: str) -> str:
        """Renderuje box/kontejner."""
        content = props.get("content", "")
        backgroundColor = props.get("backgroundColor", "transparent")
        borderColor = props.get("borderColor", "#000000")
        borderWidth = props.get("borderWidth", 0)
        padding = props.get("padding", 10)

        box_style = f"background-color: {backgroundColor}; border: {borderWidth}px solid {borderColor}; padding: {padding}px;"

        return f'''
        <div class="component-box" style="{style} {box_style}">
            {content}
        </div>
        '''

    def _build_component_styles(
        self,
        position: Dict[str, Any],
        size: Dict[str, Any],
        props: Dict[str, Any]
    ) -> str:
        """Vytvoří CSS styly pro komponentu."""
        styles = []

        # Position
        if position:
            if "x" in position:
                styles.append(f"margin-left: {position['x']}px")
            if "y" in position:
                styles.append(f"margin-top: {position['y']}px")

        # Size
        if size:
            if "width" in size:
                styles.append(f"width: {size['width']}px")
            if "height" in size:
                styles.append(f"height: {size['height']}px")

        # Custom styles z props
        if "marginTop" in props:
            styles.append(f"margin-top: {props['marginTop']}px")
        if "marginBottom" in props:
            styles.append(f"margin-bottom: {props['marginBottom']}px")
        if "marginLeft" in props:
            styles.append(f"margin-left: {props['marginLeft']}px")
        if "marginRight" in props:
            styles.append(f"margin-right: {props['marginRight']}px")

        return "; ".join(styles)

    def _generate_html_header(
        self,
        page_settings: Dict[str, Any],
        styles: Dict[str, Any]
    ) -> str:
        """Generuje HTML header s CSS."""

        # Page settings
        size = page_settings.get("size", "A4")
        orientation = page_settings.get("orientation", "portrait")
        margins = page_settings.get("margins", {"top": 20, "right": 20, "bottom": 20, "left": 20})

        # Styles
        primaryColor = styles.get("primaryColor", "#2563eb")
        fontFamily = styles.get("fontFamily", "Arial")
        fontSize = styles.get("fontSize", 12)

        # CSS pro stránku
        css = f"""
        @page {{
            size: {size} {orientation};
            margin: {margins.get('top', 20)}mm {margins.get('right', 20)}mm {margins.get('bottom', 20)}mm {margins.get('left', 20)}mm;
        }}

        body {{
            font-family: {fontFamily}, sans-serif;
            font-size: {fontSize}px;
            color: #333;
            line-height: 1.6;
        }}

        .data-table {{
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }}

        .data-table th {{
            background-color: {primaryColor};
            color: white;
            padding: 10px;
            text-align: left;
            font-weight: bold;
        }}

        .data-table td {{
            padding: 8px;
            border-bottom: 1px solid #ddd;
        }}

        .data-table tr:hover {{
            background-color: #f5f5f5;
        }}

        .component-header {{
            margin-bottom: 30px;
        }}

        .component-footer {{
            margin-top: 30px;
            font-size: 10px;
            color: #666;
        }}

        .component-text {{
            margin: 10px 0;
        }}

        .component-dynamic-field {{
            margin: 5px 0;
        }}

        .field-label {{
            font-weight: bold;
            margin-right: 10px;
        }}

        .field-value {{
            color: #000;
        }}
        """

        return f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                {css}
            </style>
        </head>
        <body>
        """

    def _generate_html_footer(self) -> str:
        """Generuje HTML footer."""
        return """
        </body>
        </html>
        """

    def _generate_pdf(self, html_content: str, template: DocumentTemplate) -> bytes:
        """Generuje PDF z HTML pomocí WeasyPrint."""
        try:
            # Vytvoř PDF
            pdf_file = HTML(string=html_content).write_pdf()
            return pdf_file

        except Exception as e:
            logger.error(f"Error generating PDF: {str(e)}", exc_info=True)
            raise HTTPException(
                status_code=500,
                detail=f"PDF generation failed: {str(e)}"
            )

    # ==================== PRIVATE METHODS - DATA PREPARATION ====================

    def _prepare_invoice_data(self, invoice: Invoice) -> Dict[str, Any]:
        """Připraví data faktury pro renderování."""
        return {
            # Základní informace
            "invoice_number": invoice.invoice_number,
            "invoice_type": invoice.invoice_type.value,
            "variable_symbol": invoice.variable_symbol,

            # Datumy
            "issue_date": invoice.issue_date,
            "due_date": invoice.due_date,
            "tax_date": invoice.tax_date,

            # Dodavatel
            "supplier_name": invoice.supplier_name,
            "supplier_ico": invoice.supplier_ico,
            "supplier_dic": invoice.supplier_dic,
            "supplier_address": f"{invoice.supplier_address_street}, {invoice.supplier_address_city} {invoice.supplier_address_zip}",
            "supplier_email": invoice.supplier_email,
            "supplier_phone": invoice.supplier_phone,
            "supplier_bank_account": invoice.supplier_bank_account,
            "supplier_bank_iban": invoice.supplier_bank_iban,

            # Odběratel
            "customer_name": invoice.customer_name,
            "customer_ico": invoice.customer_ico,
            "customer_dic": invoice.customer_dic,
            "customer_address": f"{invoice.customer_address_street}, {invoice.customer_address_city} {invoice.customer_address_zip}",
            "customer_email": invoice.customer_email,
            "customer_phone": invoice.customer_phone,

            # Položky
            "items": invoice.items or [],

            # Součty
            "subtotal": invoice.subtotal,
            "discount_amount": invoice.discount_amount,
            "subtotal_after_discount": invoice.subtotal_after_discount,
            "total_vat": invoice.total_vat,
            "total": invoice.total,
            "currency": invoice.currency,

            # Texty
            "notes": invoice.notes,
            "payment_instructions": invoice.payment_instructions,

            # Metadata
            "created_at": invoice.created_at,
        }

    def _prepare_deal_data(self, deal: Deal) -> Dict[str, Any]:
        """Připraví data dealu pro renderování nabídky."""
        return {
            # Základní informace
            "deal_number": deal.deal_number,
            "title": deal.title,
            "description": deal.description,

            # Kontakt
            "company_name": deal.company.name if deal.company else deal.company_name,
            "contact_person": deal.contact_person,
            "email": deal.email,
            "phone": deal.phone,

            # Položky
            "items": deal.items or [],

            # Finance
            "subtotal": deal.subtotal,
            "discount": deal.discount,
            "discount_amount": deal.discount_amount,
            "subtotal_after_discount": deal.subtotal_after_discount,
            "total_vat": deal.total_vat,
            "total": deal.total,
            "currency": deal.currency,

            # Datumy
            "deal_date": deal.deal_date,
            "delivery_date": deal.delivery_date,

            # Poznámky
            "notes": deal.notes,

            # Metadata
            "created_at": deal.created_at,
        }

    # ==================== PRIVATE METHODS - HELPERS ====================

    def _validate_template_structure(self, template: DocumentTemplate) -> None:
        """Validuje strukturu šablony."""
        if not template.template_json:
            raise HTTPException(
                status_code=400,
                detail="Template JSON is empty"
            )

        if "components" not in template.template_json:
            raise HTTPException(
                status_code=400,
                detail="Template JSON must contain 'components' key"
            )

        components = template.template_json.get("components", [])
        if not isinstance(components, list):
            raise HTTPException(
                status_code=400,
                detail="Template components must be a list"
            )

    def _get_template_for_entity(
        self,
        category_slug: str,
        template_id: Optional[int] = None
    ) -> DocumentTemplate:
        """Získá šablonu pro danou kategorii nebo ID."""

        if template_id:
            template = self.db.query(DocumentTemplate).filter(
                DocumentTemplate.id == template_id,
                DocumentTemplate.is_active == True
            ).first()

            if not template:
                raise HTTPException(
                    status_code=404,
                    detail=f"Template {template_id} not found"
                )

            return template

        # Najdi default šablonu pro kategorii
        from .model import DocumentCategory

        category = self.db.query(DocumentCategory).filter(
            DocumentCategory.slug == category_slug
        ).first()

        if not category:
            raise HTTPException(
                status_code=404,
                detail=f"Category '{category_slug}' not found"
            )

        template = self.db.query(DocumentTemplate).filter(
            DocumentTemplate.category_id == category.id,
            DocumentTemplate.is_default == True,
            DocumentTemplate.is_active == True
        ).first()

        if not template:
            raise HTTPException(
                status_code=404,
                detail=f"No default template found for category '{category_slug}'"
            )

        return template

    def _save_generated_document(
        self,
        template: DocumentTemplate,
        entity_type: str,
        entity_id: int,
        pdf_bytes: bytes,
        filename: str,
        data_snapshot: Dict[str, Any]
    ) -> Document:
        """Uloží vygenerovaný dokument do databáze a MinIO."""

        try:
            # TODO: Integrace s MinIO pro uložení PDF
            # Pro tuto implementaci pouze vytvoříme záznam v DB
            # MinIO integrace bude záviset na vaší konfiguraci

            # Vytvoř záznam v documents
            document = Document(
                entity_type=entity_type,
                entity_id=entity_id,
                filename=filename,
                original_filename=filename,
                minio_path=f"generated/{entity_type}/{entity_id}/{filename}",
                minio_bucket="documents",
                file_size=len(pdf_bytes),
                mime_type="application/pdf",
                description=f"Generated from template: {template.name}"
            )

            self.db.add(document)
            self.db.flush()

            # Vytvoř záznam v generated_documents
            # Serializuj data_snapshot pro JSON storage (konvertuj datetime objekty)
            serialized_snapshot = self._serialize_for_json(data_snapshot)

            generated_doc = GeneratedDocument(
                template_id=template.id,
                entity_type=entity_type,
                entity_id=entity_id,
                document_id=document.id,
                data_snapshot=serialized_snapshot
            )

            self.db.add(generated_doc)
            self.db.commit()
            self.db.refresh(document)

            logger.info(f"Generated document saved: {document.id} for {entity_type}/{entity_id}")

            return document

        except Exception as e:
            self.db.rollback()
            logger.error(f"Error saving generated document: {str(e)}", exc_info=True)
            raise HTTPException(
                status_code=500,
                detail=f"Failed to save generated document: {str(e)}"
            )

    def _generate_sample_data(self, template: DocumentTemplate) -> Dict[str, Any]:
        """Generuje ukázková data podle kategorie šablony."""

        category_slug = template.category.slug if template.category else "default"

        if category_slug == "invoices":
            return self._sample_invoice_data()
        elif category_slug == "quotes":
            return self._sample_quote_data()
        elif category_slug == "contracts":
            return self._sample_contract_data()
        else:
            return self._sample_generic_data()

    def _sample_invoice_data(self) -> Dict[str, Any]:
        """Ukázková data pro fakturu."""
        return {
            "invoice_number": "FV2024001234",
            "variable_symbol": "2024001234",
            "invoice_type": "invoice",
            "issue_date": datetime.now().date(),
            "due_date": datetime.now().date(),
            "tax_date": datetime.now().date(),
            "supplier_name": "Vaše Firma s.r.o.",
            "supplier_ico": "12345678",
            "supplier_dic": "CZ12345678",
            "supplier_address": "Hlavní 123, Praha 1 110 00",
            "supplier_email": "info@vasefirma.cz",
            "supplier_phone": "+420 123 456 789",
            "supplier_bank_account": "1234567890/0100",
            "supplier_bank_iban": "CZ65 0100 0000 1234 5678 9012",
            "customer_name": "Zákazník s.r.o.",
            "customer_ico": "87654321",
            "customer_dic": "CZ87654321",
            "customer_address": "Vedlejší 456, Brno 602 00",
            "customer_email": "info@zakaznik.cz",
            "customer_phone": "+420 987 654 321",
            "items": [
                {
                    "name": "Webová aplikace - vývoj",
                    "quantity": 40,
                    "unit": "hod",
                    "unit_price": 1500,
                    "discount_percent": 0,
                    "vat_rate": 21
                },
                {
                    "name": "Hosting a podpora - 1 rok",
                    "quantity": 1,
                    "unit": "rok",
                    "unit_price": 12000,
                    "discount_percent": 10,
                    "vat_rate": 21
                }
            ],
            "subtotal": 72000,
            "discount_amount": 1200,
            "subtotal_after_discount": 70800,
            "total_vat": 14868,
            "total": 85668,
            "currency": "CZK",
            "notes": "Děkujeme za Vaši objednávku.",
            "payment_instructions": "Platbu prosím proveďte na výše uvedený účet."
        }

    def _sample_quote_data(self) -> Dict[str, Any]:
        """Ukázková data pro cenovou nabídku."""
        return {
            "deal_number": "OBJ2024-001",
            "title": "Vývoj e-shopu",
            "description": "Kompletní vývoj e-commerce platformy",
            "company_name": "Zákazník s.r.o.",
            "contact_person": "Jan Novák",
            "email": "jan.novak@zakaznik.cz",
            "phone": "+420 123 456 789",
            "items": [
                {
                    "name": "Analýza a návrh",
                    "description": "Detailní analýza požadavků a návrh řešení",
                    "quantity": 20,
                    "unit": "hod",
                    "unit_price": 1500,
                    "discount_percent": 0,
                    "vat_rate": 21
                },
                {
                    "name": "Frontend vývoj",
                    "description": "React aplikace s responzivním designem",
                    "quantity": 80,
                    "unit": "hod",
                    "unit_price": 1500,
                    "discount_percent": 0,
                    "vat_rate": 21
                },
                {
                    "name": "Backend vývoj",
                    "description": "API server s databází",
                    "quantity": 60,
                    "unit": "hod",
                    "unit_price": 1500,
                    "discount_percent": 0,
                    "vat_rate": 21
                }
            ],
            "subtotal": 240000,
            "discount": 5,
            "discount_amount": 12000,
            "subtotal_after_discount": 228000,
            "total_vat": 47880,
            "total": 275880,
            "currency": "CZK",
            "deal_date": datetime.now().date(),
            "delivery_date": datetime.now().date(),
            "notes": "Nabídka platná 30 dní od vystavení."
        }

    def _sample_contract_data(self) -> Dict[str, Any]:
        """Ukázková data pro smlouvu."""
        return {
            "contract_number": "SM2024-001",
            "title": "Smlouva o dílo",
            "supplier_name": "Vaše Firma s.r.o.",
            "supplier_ico": "12345678",
            "supplier_address": "Hlavní 123, Praha 1 110 00",
            "customer_name": "Zákazník s.r.o.",
            "customer_ico": "87654321",
            "customer_address": "Vedlejší 456, Brno 602 00",
            "contract_date": datetime.now().date(),
            "effective_date": datetime.now().date(),
            "total": 275880,
            "currency": "CZK",
            "description": "Vývoj webové aplikace podle specifikace.",
            "notes": "Smlouva nabývá platnosti podpisem obou stran."
        }

    def _sample_generic_data(self) -> Dict[str, Any]:
        """Obecná ukázková data."""
        return {
            "title": "Ukázkový dokument",
            "date": datetime.now().date(),
            "content": "Toto je ukázkový obsah dokumentu."
        }

    # ==================== JINJA2 FILTERS ====================

    def _format_currency(self, value: Any, currency: str = "CZK") -> str:
        """Formátuje číslo jako měnu."""
        try:
            num = float(value)
            if currency == "CZK":
                return f"{num:,.2f} Kč".replace(",", " ")
            elif currency == "EUR":
                return f"€{num:,.2f}"
            elif currency == "USD":
                return f"${num:,.2f}"
            else:
                return f"{num:,.2f} {currency}"
        except (ValueError, TypeError):
            return str(value)

    def _format_date(self, value: Any, format: str = "%d.%m.%Y") -> str:
        """Formátuje datum."""
        try:
            if isinstance(value, str):
                # Pokus se parsovat string
                from dateutil import parser
                value = parser.parse(value)

            if hasattr(value, 'strftime'):
                return value.strftime(format)

            return str(value)
        except Exception:
            return str(value)

    def _format_number(self, value: Any, decimals: int = 2) -> str:
        """Formátuje číslo."""
        try:
            num = float(value)
            return f"{num:,.{decimals}f}".replace(",", " ")
        except (ValueError, TypeError):
            return str(value)
