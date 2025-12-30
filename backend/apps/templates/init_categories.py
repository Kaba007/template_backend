#!/usr/bin/env python3
"""
Inicializační script pro vytvoření základních kategorií šablon.

Použití:
    python -m backend.apps.templates.init_categories
"""

from backend.core.db import SessionLocal
from backend.apps.templates.model import DocumentCategory
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def init_default_categories():
    """Vytvoří výchozí kategorie šablon dokumentů."""

    db = SessionLocal()

    try:
        # Kontrola zda už kategorie existují
        existing_count = db.query(DocumentCategory).count()

        if existing_count > 0:
            logger.info(f"Kategorie již existují ({existing_count}). Přeskakuji inicializaci.")
            return

        logger.info("Vytvářím výchozí kategorie šablon...")

        categories = [
            DocumentCategory(
                name="Faktury",
                slug="invoices",
                description="Šablony pro faktury, proformy a dobropisy",
                icon="Receipt",
                sort_order=1,
                default_page_settings={
                    "size": "A4",
                    "orientation": "portrait",
                    "margins": {
                        "top": 20,
                        "right": 20,
                        "bottom": 20,
                        "left": 20
                    }
                }
            ),
            DocumentCategory(
                name="Nabídky",
                slug="quotes",
                description="Šablony pro cenové nabídky a obchodní návrhy",
                icon="FileText",
                sort_order=2,
                default_page_settings={
                    "size": "A4",
                    "orientation": "portrait",
                    "margins": {
                        "top": 20,
                        "right": 20,
                        "bottom": 20,
                        "left": 20
                    }
                }
            ),
            DocumentCategory(
                name="Smlouvy",
                slug="contracts",
                description="Šablony pro smlouvy a dohody",
                icon="FileSignature",
                sort_order=3,
                default_page_settings={
                    "size": "A4",
                    "orientation": "portrait",
                    "margins": {
                        "top": 25,
                        "right": 25,
                        "bottom": 25,
                        "left": 25
                    }
                }
            ),
            DocumentCategory(
                name="Objednávky",
                slug="orders",
                description="Šablony pro objednávky a potvrzení",
                icon="ShoppingCart",
                sort_order=4,
                default_page_settings={
                    "size": "A4",
                    "orientation": "portrait",
                    "margins": {
                        "top": 20,
                        "right": 20,
                        "bottom": 20,
                        "left": 20
                    }
                }
            ),
            DocumentCategory(
                name="Dopisy",
                slug="letters",
                description="Šablony pro obchodní dopisy a korespondenci",
                icon="Mail",
                sort_order=5,
                default_page_settings={
                    "size": "A4",
                    "orientation": "portrait",
                    "margins": {
                        "top": 30,
                        "right": 25,
                        "bottom": 30,
                        "left": 25
                    }
                }
            )
        ]

        db.add_all(categories)
        db.commit()

        logger.info(f"✅ Vytvořeno {len(categories)} kategorií:")
        for cat in categories:
            logger.info(f"   - {cat.name} ({cat.slug})")

    except Exception as e:
        logger.error(f"❌ Chyba při vytváření kategorií: {str(e)}")
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    init_default_categories()
    print("\n✨ Inicializace kategorií dokončena!")
