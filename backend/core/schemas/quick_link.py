# backend/core/schemas/quick_link.py
from datetime import datetime
from typing import List, Optional
from urllib.parse import urlencode
from pydantic import BaseModel, Field, HttpUrl, computed_field
from backend.core.models.dashboard import LinkType
from backend.core.schemas.saved_filter import SavedFilterPublic


class QuickLinkCreate(BaseModel):
    """Create a new quick link - references a saved filter"""
    saved_filter_id: int = Field(..., description="Saved filter ID to reference")
    icon: str = Field(default="link", description="Icon name")

    class Config:
        json_schema_extra = {
            "example": {
                "saved_filter_id": 3,
                "icon": "star"
            }
        }


class QuickLinkUpdate(BaseModel):
    """Update an existing quick link"""
    saved_filter_id: Optional[int] = Field(None, description="Saved filter ID to reference")
    icon: Optional[str] = None
    sort_order: Optional[int] = None

    class Config:
        json_schema_extra = {
            "example": {
                "saved_filter_id": 5,
                "icon": "folder"
            }
        }


class QuickLinkPublic(BaseModel):
    """Quick link response - references a saved filter"""
    id: int
    user_id: int
    saved_filter_id: Optional[int] = None
    saved_filter: Optional[SavedFilterPublic] = None
    icon: str
    sort_order: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @computed_field
    @property
    def url(self) -> Optional[str]:
        """
        Generate URL path from saved filter

        Example: /deals/table?total_from=50000&status=open
        """
        if not self.saved_filter:
            return None

        # Map entity type to route path
        entity_path_map = {
            "lead": "/leads/table",
            "deal": "/deals/table",
            "invoice": "/invoices/table",
            "company": "/companies/table",
            "contact": "/contacts/table",
            "activity": "/activities/table"
        }

        entity_type = self.saved_filter.entity_type.value if hasattr(self.saved_filter.entity_type, 'value') else str(self.saved_filter.entity_type)
        base_path = entity_path_map.get(entity_type, f"/{entity_type}s/table")

        # Build query string from filter_config
        if self.saved_filter.filter_config:
            query_string = urlencode(self.saved_filter.filter_config, doseq=True)
            return f"{base_path}?{query_string}"

        return base_path

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": 1,
                "user_id": 5,
                "saved_filter_id": 3,
                "saved_filter": {
                    "id": 3,
                    "name": "High-value deals",
                    "entity_type": "deal",
                    "filter_config": {"total_from": 50000}
                },
                "icon": "star",
                "sort_order": 0,
                "is_active": True,
                "created_at": "2025-01-15T10:00:00",
                "updated_at": "2025-01-15T10:00:00",
                "url": "/deals/table?total_from=50000"
            }
        }


class QuickLinkReorderRequest(BaseModel):
    """Reorder quick links"""
    link_ids: List[int] = Field(..., description="Ordered list of link IDs")

    class Config:
        json_schema_extra = {
            "example": {
                "link_ids": [3, 1, 5, 2, 4]
            }
        }
