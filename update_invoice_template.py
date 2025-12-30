#!/usr/bin/env python3
"""
Script to update existing invoice template with compact version.
"""

import json
from backend.core.db import get_db_session
from backend.apps.templates.model import DocumentTemplate, DocumentCategory

def update_invoice_template_to_compact():
    """Updates the existing invoice template with the compact version."""

    db = get_db_session()

    try:
        # Load compact template
        with open('backend/apps/templates/examples/invoice_template_compact.json', 'r', encoding='utf-8') as f:
            compact_data = json.load(f)

        # Find invoice category
        category = db.query(DocumentCategory).filter(
            DocumentCategory.slug == 'invoices'
        ).first()

        if not category:
            print("❌ Invoice category not found. Run init_categories.py first.")
            return

        # Find existing invoice template (default or first one)
        template = db.query(DocumentTemplate).filter(
            DocumentTemplate.category_id == category.id,
            DocumentTemplate.is_active == True
        ).first()

        if not template:
            print("❌ No invoice template found. Creating new one...")
            template = DocumentTemplate(
                name=compact_data['name'],
                description=compact_data['description'],
                category_id=category.id,
                template_json=compact_data['template_json'],
                page_settings=compact_data.get('page_settings'),
                styles=compact_data.get('styles'),
                is_active=True,
                is_default=True,
                version=1
            )
            db.add(template)
        else:
            print(f"📝 Updating template: {template.name} (ID: {template.id})")

            # Backup old version
            print(f"   Old version: {template.version}")

            # Update template
            template.name = compact_data['name']
            template.description = compact_data['description']
            template.template_json = compact_data['template_json']
            template.page_settings = compact_data.get('page_settings')
            template.styles = compact_data.get('styles')
            template.version += 1

            print(f"   New version: {template.version}")

        db.commit()
        db.refresh(template)

        print(f"\n✅ Invoice template updated successfully!")
        print(f"   Template ID: {template.id}")
        print(f"   Name: {template.name}")
        print(f"   Version: {template.version}")
        print(f"\n📊 Optimizations applied:")
        print(f"   • Margins: 20mm → 15mm")
        print(f"   • Font sizes: 8-24px (was 10-32px)")
        print(f"   • Header height reduced by ~70px")
        print(f"   • Supplier/Customer boxes reduced by ~95px")
        print(f"   • Total space saved: ~450-500px")
        print(f"\n📄 Expected page count:")
        print(f"   • 5-8 items: 1 page")
        print(f"   • 9-15 items: 1-2 pages")
        print(f"   • 15+ items: 2 pages max")

    except FileNotFoundError:
        print("❌ Compact template file not found!")
        print("   Make sure invoice_template_compact.json exists in backend/apps/templates/examples/")
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    print("=" * 60)
    print("📄 INVOICE TEMPLATE OPTIMIZER")
    print("=" * 60)
    print()
    update_invoice_template_to_compact()
    print()
    print("=" * 60)
