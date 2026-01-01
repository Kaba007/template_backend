# backend/core/schemas/dashboard.py
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
from backend.core.models.dashboard import EntityType, WidgetType, LinkType


class WidgetPosition(BaseModel):
    """Widget position in 12-column grid layout"""
    x: int = Field(ge=0, le=11, description="Grid column (0-11)")
    y: int = Field(ge=0, description="Grid row")
    w: int = Field(ge=1, le=12, description="Width in columns (1-12)")
    h: int = Field(ge=1, le=4, description="Height in rows (1-4)")

    class Config:
        json_schema_extra = {
            "example": {
                "x": 0,
                "y": 0,
                "w": 3,
                "h": 1
            }
        }


class WidgetConfig(BaseModel):
    """Widget configuration (flexible JSON structure)"""
    metric: Optional[str] = None
    title: Optional[str] = None
    entity_type: Optional[EntityType] = None
    date_range: Optional[str] = "30d"
    granularity: Optional[str] = "day"
    filters: Optional[Dict] = Field(default_factory=dict)
    show_trend: Optional[bool] = True
    currency: Optional[str] = "CZK"
    data_source: Optional[str] = None
    limit: Optional[int] = 10

    class Config:
        json_schema_extra = {
            "example": {
                "metric": "total_revenue_monthly",
                "title": "Revenue This Month",
                "currency": "CZK",
                "show_trend": True
            }
        }


class Widget(BaseModel):
    """Dashboard widget definition"""
    id: str = Field(..., description="Unique widget ID")
    type: WidgetType
    position: WidgetPosition
    config: WidgetConfig

    class Config:
        json_schema_extra = {
            "example": {
                "id": "revenue_monthly",
                "type": "kpi_card",
                "position": {"x": 0, "y": 0, "w": 3, "h": 1},
                "config": {
                    "metric": "total_revenue_monthly",
                    "title": "Tržby tento měsíc",
                    "currency": "CZK"
                }
            }
        }


class DashboardLayout(BaseModel):
    """Complete dashboard layout configuration"""
    layout: List[Widget]
    version: int = Field(default=1, description="Layout version")
    last_updated: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        json_schema_extra = {
            "example": {
                "layout": [
                    {
                        "id": "revenue_monthly",
                        "type": "kpi_card",
                        "position": {"x": 0, "y": 0, "w": 3, "h": 1},
                        "config": {"metric": "total_revenue_monthly", "title": "Revenue"}
                    }
                ],
                "version": 1,
                "last_updated": "2025-01-15T10:00:00"
            }
        }


class DashboardLayoutUpdate(BaseModel):
    """Update dashboard layout"""
    layout: List[Widget]


class WidgetDataResponse(BaseModel):
    """Response for widget data fetch"""
    widget_id: str
    widget_type: WidgetType
    data: Any
    error: Optional[str] = None
    cached: bool = False
    generated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        json_schema_extra = {
            "example": {
                "widget_id": "revenue_monthly",
                "widget_type": "kpi_card",
                "data": {
                    "value": 50000.0,
                    "currency": "CZK",
                    "formatted_value": "50 000 Kč",
                    "trend": 15.5,
                    "trend_direction": "up"
                },
                "error": None,
                "cached": False,
                "generated_at": "2025-01-15T10:00:00"
            }
        }


class BatchWidgetDataRequest(BaseModel):
    """Request multiple widget data in one call"""
    widget_ids: List[str] = Field(..., description="List of widget IDs to fetch")

    class Config:
        json_schema_extra = {
            "example": {
                "widget_ids": ["revenue_monthly", "active_leads", "revenue_trend"]
            }
        }
