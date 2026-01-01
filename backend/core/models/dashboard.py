# backend/core/models/dashboard.py
from datetime import datetime
from enum import Enum as PyEnum
from .base import Base
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    String,
)
from sqlalchemy.dialects.postgresql import JSON
from sqlalchemy.orm import relationship


# Enums
class EntityType(str, PyEnum):
    """Entity types for filters and quick links"""
    LEAD = "lead"
    DEAL = "deal"
    INVOICE = "invoice"
    COMPANY = "company"
    CONTACT = "contact"
    ACTIVITY = "activity"


class WidgetType(str, PyEnum):
    """Dashboard widget types"""
    KPI_CARD = "kpi_card"
    LINE_CHART = "line_chart"
    BAR_CHART = "bar_chart"
    PIE_CHART = "pie_chart"
    ACTIVITY_FEED = "activity_feed"
    TABLE = "table"


class LinkType(str, PyEnum):
    """Quick link types"""
    FILTERED_VIEW = "filtered_view"
    SAVED_SEARCH = "saved_search"
    EXTERNAL_URL = "external_url"
    REPORT = "report"


# Models
class SavedFilter(Base):
    """
    Reusable filter configurations for entities

    Users can save commonly used filters (e.g., "High-value leads", "Overdue invoices")
    and reuse them across dashboard or entity lists.
    """
    __tablename__ = "saved_filters"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    entity_type = Column(Enum(EntityType), nullable=False, index=True)
    filter_config = Column(JSON, nullable=False, default=dict)  # {"status": ["new"], "value_from": 1000}
    is_public = Column(Boolean, default=False, nullable=False, index=True)
    is_active = Column(Boolean, default=True, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index('idx_saved_filter_user_entity', 'user_id', 'entity_type'),
        Index('idx_saved_filter_user_name', 'user_id', 'name'),
        Index('idx_saved_filter_public_entity', 'is_public', 'entity_type'),
    )

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    quick_links = relationship("QuickLink", back_populates="saved_filter", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<SavedFilter(id={self.id}, name='{self.name}', entity_type={self.entity_type})>"

    def __str__(self):
        return f"{self.name} ({self.entity_type.value})"


class QuickLink(Base):
    """
    User-customizable dashboard shortcuts

    Allows users to create quick access links to:
    - Filtered entity views (e.g., "My high-value deals")
    - Saved searches
    - External URLs
    - Reports
    """
    __tablename__ = "quick_links"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(100), nullable=False)
    link_type = Column(Enum(LinkType), nullable=False, index=True)
    entity_type = Column(String(50), nullable=True)  # Only for FILTERED_VIEW type
    saved_filter_id = Column(Integer, ForeignKey("saved_filters.id", ondelete="SET NULL"), nullable=True, index=True)
    external_url = Column(String(500), nullable=True)  # Only for EXTERNAL_URL type
    icon = Column(String(50), default="link", nullable=False)
    sort_order = Column(Integer, default=0, nullable=False, index=True)
    is_active = Column(Boolean, default=True, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index('idx_quick_link_user_order', 'user_id', 'sort_order'),
        Index('idx_quick_link_user_active', 'user_id', 'is_active'),
    )

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    saved_filter = relationship("SavedFilter", back_populates="quick_links", foreign_keys=[saved_filter_id])

    def __repr__(self):
        return f"<QuickLink(id={self.id}, title='{self.title}', type={self.link_type})>"

    def __str__(self):
        return f"{self.title} ({self.link_type.value})"
