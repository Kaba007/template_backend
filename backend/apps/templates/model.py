# backend/features/document_templates/model.py

from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Boolean, Index, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from backend.core.models.base import Base

class DocumentTemplate(Base):
    """
    Šablona dokumentu - definice vzhledu a struktury
    """
    __tablename__ = 'document_templates'

    id = Column(Integer, primary_key=True)
    
    # Základní info
    name = Column(String(255), nullable=False)
    description = Column(Text)
    
    # Kategorizace
    category_id = Column(Integer, ForeignKey('document_categories.id'))
    category = relationship("DocumentCategory", back_populates="templates")
    
    # Struktura šablony (JSON)
    template_json = Column(JSON, nullable=False)  # Celá struktura komponent
    page_settings = Column(JSON)  # Nastavení stránky (velikost, okraje, atd.)
    styles = Column(JSON)  # Globální styly (barvy, fonty)
    
    # Verzování
    version = Column(Integer, default=1)
    parent_version_id = Column(Integer, ForeignKey('document_templates.id'), nullable=True)
    
    # Status
    is_active = Column(Boolean, default=True)
    is_default = Column(Boolean, default=False)  # Defaultní šablona pro kategorii
    
    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_by = Column(Integer, ForeignKey('users.id'))
    
    # Relationships
    creator = relationship("User", foreign_keys=[created_by])
    versions = relationship("DocumentTemplate", 
                          foreign_keys=[parent_version_id],
                          remote_side=[id])
    
    __table_args__ = (
        Index('idx_category', 'category_id'),
        Index('idx_active', 'is_active'),
    )


class DocumentCategory(Base):
    """
    Kategorie šablon (Faktury, Nabídky, Smlouvy, atd.)
    """
    __tablename__ = 'document_categories'

    id = Column(Integer, primary_key=True)
    
    # Info
    name = Column(String(100), nullable=False, unique=True)
    slug = Column(String(100), nullable=False, unique=True)  # např. "invoices"
    description = Column(Text)
    icon = Column(String(50))  # název ikony (např. "FileText", "Receipt")
    
    # Hierarchie (pro podsekce)
    parent_id = Column(Integer, ForeignKey('document_categories.id'), nullable=True)
    sort_order = Column(Integer, default=0)
    
    # Nastavení
    default_page_settings = Column(JSON)  # Výchozí nastavení pro nové šablony
    
    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    templates = relationship("DocumentTemplate", back_populates="category")
    parent = relationship("DocumentCategory", remote_side=[id], backref="children")
    
    __table_args__ = (
        Index('idx_slug', 'slug'),
        Index('idx_parent', 'parent_id'),
    )


class GeneratedDocument(Base):
    """
    Vygenerovaný dokument z šablony
    Historie vygenerovaných dokumentů
    """
    __tablename__ = 'generated_documents'

    id = Column(Integer, primary_key=True)
    
    # Odkaz na šablonu
    template_id = Column(Integer, ForeignKey('document_templates.id'))
    template = relationship("DocumentTemplate")
    
    # Zdrojová data
    entity_type = Column(String(50), nullable=False)  # 'invoice', 'deal', atd.
    entity_id = Column(Integer, nullable=False)
    
    # Výstupní dokument (pokud se ukládá do MinIO)
    document_id = Column(Integer, ForeignKey('documents.id'), nullable=True)
    document = relationship("Document")
    
    # Snapshot dat použitých při generování
    data_snapshot = Column(JSON)  # Pro případné opakované generování
    
    # Metadata
    generated_at = Column(DateTime, default=datetime.utcnow)
    generated_by = Column(Integer, ForeignKey('users.id'))
    generator = relationship("User")
    
    __table_args__ = (
        Index('idx_entity', 'entity_type', 'entity_id'),
        Index('idx_template', 'template_id'),
    )