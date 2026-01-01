# backend/core/schemas/kpi.py
from datetime import date, datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class KPICardData(BaseModel):
    """Data for a KPI card widget"""
    value: float = Field(..., description="Numeric value")
    currency: str = Field(default="CZK", description="Currency code")
    trend: Optional[float] = Field(None, description="Percentage change vs previous period")
    trend_direction: Optional[str] = Field(None, description="up, down, or neutral")
    formatted_value: str = Field(..., description="Formatted value (e.g., '50 000 Kč')")
    comparison_period: Optional[str] = Field(None, description="Period being compared to")
    label: Optional[str] = None
    icon: Optional[str] = None

    class Config:
        json_schema_extra = {
            "example": {
                "value": 50000.0,
                "currency": "CZK",
                "trend": 15.5,
                "trend_direction": "up",
                "formatted_value": "50 000 Kč",
                "comparison_period": "Previous month"
            }
        }


class VATBreakdown(BaseModel):
    """VAT breakdown by rate (Czech tax system)"""
    rate: float = Field(..., description="VAT rate (21, 15, 12, 0)")
    base_czk: float = Field(..., description="Base amount in CZK")
    vat_czk: float = Field(..., description="VAT amount in CZK")
    total_czk: float = Field(..., description="Total with VAT in CZK")
    count: int = Field(..., description="Number of invoices")

    class Config:
        json_schema_extra = {
            "example": {
                "rate": 21.0,
                "base_czk": 41322.31,
                "vat_czk": 8677.69,
                "total_czk": 50000.0,
                "count": 15
            }
        }


class RevenueMetrics(BaseModel):
    """Revenue metrics with Czech/EU VAT focus"""
    total_czk: float = Field(..., description="Total revenue in CZK")
    by_vat_mode: Dict[str, float] = Field(
        ...,
        description="Revenue by VAT mode (with_vat, reverse_charge, oss, without_vat)"
    )
    vat_breakdown: Dict[str, VATBreakdown] = Field(
        ...,
        description="VAT breakdown by rate"
    )
    monthly_revenue: Optional[KPICardData] = None
    quarterly_revenue: Optional[KPICardData] = None
    yearly_revenue: Optional[KPICardData] = None
    period: Dict[str, str] = Field(..., description="Date range (from, to)")

    class Config:
        json_schema_extra = {
            "example": {
                "total_czk": 150000.0,
                "by_vat_mode": {
                    "with_vat": 120000.0,
                    "reverse_charge": 25000.0,
                    "oss": 5000.0,
                    "without_vat": 0.0
                },
                "vat_breakdown": {
                    "21": {
                        "rate": 21.0,
                        "base_czk": 99173.55,
                        "vat_czk": 20826.45,
                        "total_czk": 120000.0,
                        "count": 10
                    }
                },
                "period": {"from": "2025-01-01", "to": "2025-01-31"}
            }
        }


class PipelineMetrics(BaseModel):
    """Sales pipeline metrics (leads + deals)"""
    leads: Dict[str, Dict[str, float]] = Field(
        ...,
        description="Lead stats by status (count, value)"
    )
    deals: Dict[str, Dict[str, float]] = Field(
        ...,
        description="Deal stats by status (count, value)"
    )
    weighted_pipeline_value: float = Field(
        ...,
        description="Weighted pipeline value (lead value * probability)"
    )
    total_leads: Optional[int] = None
    total_deals: Optional[int] = None
    conversion_rate: Optional[float] = None
    won_leads: Optional[int] = None

    class Config:
        json_schema_extra = {
            "example": {
                "leads": {
                    "new": {"count": 15, "value": 75000.0},
                    "contacted": {"count": 10, "value": 50000.0},
                    "qualified": {"count": 8, "value": 40000.0},
                    "proposal": {"count": 5, "value": 25000.0},
                    "negotiation": {"count": 3, "value": 15000.0}
                },
                "deals": {
                    "confirmed": {"count": 10, "value": 500000.0},
                    "in_progress": {"count": 5, "value": 250000.0}
                },
                "weighted_pipeline_value": 180000.0,
                "total_leads": 41,
                "total_deals": 15,
                "conversion_rate": 25.5,
                "won_leads": 10
            }
        }


class FinancialMetrics(BaseModel):
    """Financial KPIs (AR, DSO, overdue)"""
    accounts_receivable_czk: float = Field(..., description="Total AR in CZK")
    overdue_invoices_count: int = Field(..., description="Number of overdue invoices")
    overdue_invoices_value_czk: float = Field(..., description="Value of overdue invoices")
    days_sales_outstanding: Optional[float] = Field(None, description="DSO in days")
    paid_invoices_count: Optional[int] = None
    unpaid_invoices_count: Optional[int] = None
    payment_collection_rate: Optional[float] = Field(None, description="% of invoices paid")

    class Config:
        json_schema_extra = {
            "example": {
                "accounts_receivable_czk": 75000.0,
                "overdue_invoices_count": 3,
                "overdue_invoices_value_czk": 25000.0,
                "days_sales_outstanding": 35.5,
                "paid_invoices_count": 45,
                "unpaid_invoices_count": 8,
                "payment_collection_rate": 84.9
            }
        }


class ChartDataPoint(BaseModel):
    """Single data point for charts"""
    period: str = Field(..., description="Period label (date, month, week)")
    value: float = Field(..., description="Numeric value")
    label: Optional[str] = None
    count: Optional[int] = None

    class Config:
        json_schema_extra = {
            "example": {
                "period": "2025-01",
                "value": 50000.0,
                "label": "January 2025",
                "count": 15
            }
        }


class ChartData(BaseModel):
    """Chart data response"""
    chart_type: str = Field(..., description="line, bar, pie")
    data: List[ChartDataPoint]
    title: str
    x_axis_label: Optional[str] = None
    y_axis_label: Optional[str] = None
    currency: Optional[str] = "CZK"

    class Config:
        json_schema_extra = {
            "example": {
                "chart_type": "line",
                "data": [
                    {"period": "2025-01", "value": 50000.0, "count": 15},
                    {"period": "2025-02", "value": 65000.0, "count": 18}
                ],
                "title": "Vývoj tržeb (měsíční)",
                "x_axis_label": "Měsíc",
                "y_axis_label": "Tržby (Kč)",
                "currency": "CZK"
            }
        }


class ActivityFeedItem(BaseModel):
    """Single item in activity feed"""
    id: int
    activity_type: str
    title: str
    description: Optional[str] = None
    entity_type: Optional[str] = None
    entity_id: Optional[int] = None
    created_at: datetime
    user_name: Optional[str] = None
    icon: Optional[str] = None
    status: Optional[str] = None

    class Config:
        json_schema_extra = {
            "example": {
                "id": 123,
                "activity_type": "call",
                "title": "Telefonát s klientem XYZ",
                "description": "Projednání nové nabídky",
                "entity_type": "lead",
                "entity_id": 45,
                "created_at": "2025-01-15T10:30:00",
                "user_name": "Jan Novák",
                "icon": "phone",
                "status": "completed"
            }
        }


class ActivityFeedData(BaseModel):
    """Activity feed widget data"""
    items: List[ActivityFeedItem]
    total_count: int
    has_more: bool = False

    class Config:
        json_schema_extra = {
            "example": {
                "items": [
                    {
                        "id": 123,
                        "activity_type": "call",
                        "title": "Telefonát s klientem XYZ",
                        "created_at": "2025-01-15T10:30:00",
                        "status": "completed"
                    }
                ],
                "total_count": 1,
                "has_more": False
            }
        }
