#!/usr/bin/env python3
"""
Script pro import ukázkových šablon z JSON souborů.

Použití:
    python -m backend.apps.templates.import_examples
"""

import json
from pathlib import Path
import logging

from backend.core.db import SessionLocal
from backend.apps.templates.model import DocumentTemplate, DocumentCategory

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def import_template_from_file(filepath: Path, db, user_id: int = 1) -> DocumentTemplate:
    """
    Importuje šablonu z JSON souboru.

    Args:
        filepath: Cesta k JSON souboru
        db: Database session
        user_id: ID uživatele (výchozí: 1)

    Returns:
        Vytvořená DocumentTemplate instance
    """

    logger.info(f"Načítám šablonu z {filepath.name}...")

    with open(filepath, 'r', encoding='utf-8') as f:
        data = json.load(f)

    # Najdi kategorii podle slug
    category_slug = data.get('category_slug')
    category = db.query(DocumentCategory).filter(
        DocumentCategory.slug == category_slug
    ).first()

    if not category:
        logger.warning(f"⚠️  Kategorie '{category_slug}' nenalezena. Šablona bude bez kategorie.")
        category_id = None
    else:
        category_id = category.id
        logger.info(f"   Kategorie: {category.name}")

    # Vytvoř šablonu
    template = DocumentTemplate(
        name=data['name'],
        description=data.get('description'),
        category_id=category_id,
        template_json=data['template_json'],
        page_settings=data.get('page_settings'),
        styles=data.get('styles'),
        is_default=data.get('is_default', False),
        is_active=True,
        created_by=user_id
    )

    db.add(template)
    db.flush()  # Získej ID bez commit

    logger.info(f"✅ Šablona '{template.name}' vytvořena (ID: {template.id})")

    return template


def import_all_examples(user_id: int = 1):
    """
    Importuje všechny ukázkové šablony z examples/ adresáře.

    Args:
        user_id: ID uživatele pro created_by (výchozí: 1)
    """

    db = SessionLocal()

    try:
        # Najdi examples adresář
        examples_dir = Path(__file__).parent / 'examples'

        if not examples_dir.exists():
            logger.error(f"❌ Adresář {examples_dir} neexistuje!")
            return

        # Najdi všechny .json soubory (kromě api_examples)
        template_files = [
            f for f in examples_dir.glob('*.json')
            if 'template' in f.name.lower()
        ]

        if not template_files:
            logger.warning("⚠️  Nenalezeny žádné template soubory!")
            return

        logger.info(f"\n📥 Importuji {len(template_files)} ukázkových šablon...\n")

        imported = []

        for template_file in sorted(template_files):
            try:
                template = import_template_from_file(template_file, db, user_id)
                imported.append(template)
            except Exception as e:
                logger.error(f"❌ Chyba při importu {template_file.name}: {str(e)}")
                continue

        # Commit všechny najednou
        db.commit()

        logger.info(f"\n✅ Úspěšně importováno {len(imported)} šablon:")
        for template in imported:
            category_name = template.category.name if template.category else "Bez kategorie"
            logger.info(f"   - {template.name} ({category_name})")

    except Exception as e:
        logger.error(f"❌ Chyba při importu šablon: {str(e)}")
        db.rollback()
        raise

    finally:
        db.close()


def clear_all_templates():
    """
    POZOR: Smaže všechny šablony z databáze!
    Použij pouze pro development/testing.
    """

    db = SessionLocal()

    try:
        count = db.query(DocumentTemplate).count()

        if count == 0:
            logger.info("Žádné šablony ke smazání.")
            return

        response = input(f"⚠️  VAROVÁNÍ: Chystáš se smazat {count} šablon! Pokračovat? (ano/ne): ")

        if response.lower() != 'ano':
            logger.info("Operace zrušena.")
            return

        db.query(DocumentTemplate).delete()
        db.commit()

        logger.info(f"✅ Smazáno {count} šablon.")

    except Exception as e:
        logger.error(f"❌ Chyba při mazání šablon: {str(e)}")
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1:
        if sys.argv[1] == "--clear":
            clear_all_templates()
        elif sys.argv[1] == "--help":
            print("""
Použití:
    python -m backend.apps.templates.import_examples           # Importuje ukázkové šablony
    python -m backend.apps.templates.import_examples --clear   # Smaže všechny šablony (POZOR!)
    python -m backend.apps.templates.import_examples --help    # Zobrazí nápovědu
            """)
        else:
            print(f"Neznámý parametr: {sys.argv[1]}")
            print("Použij --help pro nápovědu")
    else:
        # Standardní import
        import_all_examples(user_id=1)
        print("\n✨ Import šablon dokončen!")
