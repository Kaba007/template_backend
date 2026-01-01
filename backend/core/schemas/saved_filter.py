# backend/core/schemas/saved_filter.py
from datetime import datetime
from typing import Dict, Optional
from pydantic import BaseModel, Field
from backend.core.models.dashboard import EntityType


class SavedFilterCreate(BaseModel):
    """Create a new saved filter"""
    name: str = Field(..., min_length=1, max_length=100, description="Filter name")
    entity_type: EntityType = Field(..., description="Entity type to filter")
    filter_config: Dict = Field(..., description="Filter configuration (JSON)")
    is_public: bool = Field(default=False, description="Share with other users")

    class Config:
        json_schema_extra = {
            "example": {
                "name": "High-value leads",
                "entity_type": "lead",
                "filter_config": {
                    "value_from": 100000,
                    "status": ["qualified", "proposal", "negotiation"]
                },
                "is_public": False
            }
        }


class SavedFilterUpdate(BaseModel):
    """Update an existing saved filter"""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    filter_config: Optional[Dict] = None
    is_public: Optional[bool] = None

    class Config:
        json_schema_extra = {
            "example": {
                "name": "Very high-value leads",
                "filter_config": {
                    "value_from": 200000,
                    "status": ["qualified", "proposal"]
                }
            }
        }


class SavedFilterPublic(BaseModel):
    """Saved filter response"""
    id: int
    user_id: int
    name: str
    entity_type: EntityType
    filter_config: Dict
    is_public: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": 1,
                "user_id": 5,
                "name": "High-value leads",
                "entity_type": "lead",
                "filter_config": {
                    "value_from": 100000,
                    "status": ["qualified", "proposal"]
                },
                "is_public": False,
                "is_active": True,
                "created_at": "2025-01-15T10:00:00",
                "updated_at": "2025-01-15T10:00:00"
            }
        }


class ApplyFilterRequest(BaseModel):
    """Apply a saved filter to get results"""
    skip: int = Field(default=0, ge=0)
    limit: int = Field(default=100, ge=1, le=1000)

    class Config:
        json_schema_extra = {
            "example": {
                "skip": 0,
                "limit": 100
            }
        }
