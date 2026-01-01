# backend/core/routers/dashboard_data.py
"""
Dashboard Data Router - KPIs and Chart Data

Provides data endpoints for dashboard widgets.
"""
from datetime import date, datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.core.db import get_db
from backend.core.services.auth import get_current_user
from backend.core.models.auth import User
from backend.core.models.invocie import Invoice, InvoiceStatus
from backend.core.models.lead import Lead
from backend.core.models.deal import Deal
from backend.core.models.activity import Activity
from backend.core.schemas.kpi import (
    RevenueMetrics,
    PipelineMetrics,
    FinancialMetrics,
    ChartData,
    ChartDataPoint,
    ActivityFeedData,
    ActivityFeedItem,
    KPICardData
)
from backend.core.services.calculators.revenue import RevenueCalculator
from backend.core.services.calculators.pipeline import PipelineCalculator
from backend.core.middleware.cache import cache

router = APIRouter()


# =====================================================
# KPI ENDPOINTS
# =====================================================

@router.get("/kpi/revenue", response_model=RevenueMetrics)
@cache(ttl=300, prefix="dashboard:kpi:revenue")
async def get_revenue_metrics(
    date_from: Optional[date] = Query(None, description="Start date (default: start of month)"),
    date_to: Optional[date] = Query(None, description="End date (default: today)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get revenue metrics with Czech VAT breakdown

    Returns monthly, quarterly, and yearly revenue with VAT details.
    """
    # Get monthly revenue
    monthly_data = RevenueCalculator.get_monthly_revenue(
        user=current_user,
        db=db,
        date_from=date_from,
        date_to=date_to
    )

    # Get quarterly revenue (current quarter)
    today = date.today()
    quarter_start = date(today.year, ((today.month - 1) // 3) * 3 + 1, 1)
    quarterly_data = RevenueCalculator.get_monthly_revenue(
        user=current_user,
        db=db,
        date_from=quarter_start,
        date_to=today
    )

    # Get yearly revenue
    year_start = date(today.year, 1, 1)
    yearly_data = RevenueCalculator.get_monthly_revenue(
        user=current_user,
        db=db,
        date_from=year_start,
        date_to=today
    )

    # Format KPI cards
    def format_czk(value: float) -> str:
        return f"{value:,.0f} Kč".replace(",", " ")

    monthly_kpi = KPICardData(
        value=monthly_data["total_czk"],
        currency="CZK",
        trend=monthly_data["trend"]["percent_change"],
        trend_direction=monthly_data["trend"]["direction"],
        formatted_value=format_czk(monthly_data["total_czk"]),
        comparison_period="Předchozí měsíc"
    )

    quarterly_kpi = KPICardData(
        value=quarterly_data["total_czk"],
        currency="CZK",
        trend=quarterly_data["trend"]["percent_change"],
        trend_direction=quarterly_data["trend"]["direction"],
        formatted_value=format_czk(quarterly_data["total_czk"]),
        comparison_period="Předchozí čtvrtletí"
    )

    yearly_kpi = KPICardData(
        value=yearly_data["total_czk"],
        currency="CZK",
        trend=yearly_data["trend"]["percent_change"],
        trend_direction=yearly_data["trend"]["direction"],
        formatted_value=format_czk(yearly_data["total_czk"]),
        comparison_period="Předchozí rok"
    )

    return RevenueMetrics(
        total_czk=monthly_data["total_czk"],
        by_vat_mode=monthly_data["by_vat_mode"],
        vat_breakdown=monthly_data["vat_breakdown"],
        monthly_revenue=monthly_kpi,
        quarterly_revenue=quarterly_kpi,
        yearly_revenue=yearly_kpi,
        period=monthly_data["period"]
    )


@router.get("/kpi/pipeline", response_model=PipelineMetrics)
@cache(ttl=300, prefix="dashboard:kpi:pipeline")
async def get_pipeline_metrics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get sales pipeline metrics (leads + deals)

    Returns lead/deal counts by status and weighted pipeline value.
    """
    metrics = PipelineCalculator.get_pipeline_metrics(user=current_user, db=db)

    return PipelineMetrics(
        leads=metrics["leads"],
        deals=metrics["deals"],
        weighted_pipeline_value=metrics["weighted_pipeline_value"],
        total_leads=metrics["total_leads"],
        total_deals=metrics["total_deals"],
        conversion_rate=metrics["conversion_rate"]
    )


@router.get("/kpi/financial", response_model=FinancialMetrics)
@cache(ttl=300, prefix="dashboard:kpi:financial")
async def get_financial_metrics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get financial KPIs (AR, overdue invoices, DSO)

    Returns accounts receivable and payment metrics.
    """
    # Accounts receivable (unpaid invoices)
    ar_query = db.query(
        func.sum(Invoice.total - Invoice.paid_amount).label('ar'),
        func.count(Invoice.id).label('unpaid_count')
    ).filter(
        Invoice.created_by == current_user.id,
        Invoice.is_active == True,
        Invoice.status.in_([InvoiceStatus.SENT, InvoiceStatus.VIEWED, InvoiceStatus.PARTIALLY_PAID])
    ).first()

    accounts_receivable = ar_query.ar or 0
    unpaid_count = ar_query.unpaid_count or 0

    # Overdue invoices
    today = date.today()
    overdue_query = db.query(
        func.sum(Invoice.total - Invoice.paid_amount).label('overdue_value'),
        func.count(Invoice.id).label('overdue_count')
    ).filter(
        Invoice.created_by == current_user.id,
        Invoice.is_active == True,
        Invoice.status != InvoiceStatus.PAID,
        Invoice.status != InvoiceStatus.CANCELLED,
        Invoice.due_date < today
    ).first()

    overdue_value = overdue_query.overdue_value or 0
    overdue_count = overdue_query.overdue_count or 0

    # Paid invoices count
    paid_count = db.query(func.count(Invoice.id)).filter(
        Invoice.created_by == current_user.id,
        Invoice.is_active == True,
        Invoice.status == InvoiceStatus.PAID
    ).scalar() or 0

    # Payment collection rate
    total_invoices = paid_count + unpaid_count
    collection_rate = (paid_count / total_invoices * 100) if total_invoices > 0 else 0

    # DSO (Days Sales Outstanding) - simplified calculation
    # DSO = (AR / Total Credit Sales) * Number of Days
    # Simplified: AR / (Monthly Revenue / 30)
    monthly_revenue = RevenueCalculator.get_monthly_revenue(
        user=current_user,
        db=db,
        date_from=None,
        date_to=None
    )
    avg_daily_sales = monthly_revenue["total_czk"] / 30 if monthly_revenue["total_czk"] > 0 else 1
    dso = accounts_receivable / avg_daily_sales if avg_daily_sales > 0 else 0

    return FinancialMetrics(
        accounts_receivable_czk=round(accounts_receivable, 2),
        overdue_invoices_count=overdue_count,
        overdue_invoices_value_czk=round(overdue_value, 2),
        days_sales_outstanding=round(dso, 1),
        paid_invoices_count=paid_count,
        unpaid_invoices_count=unpaid_count,
        payment_collection_rate=round(collection_rate, 1)
    )


# =====================================================
# CHART ENDPOINTS
# =====================================================

@router.get("/chart/revenue-trend", response_model=ChartData)
@cache(ttl=600, prefix="dashboard:chart:revenue_trend")
async def get_revenue_trend(
    date_from: Optional[date] = Query(None, description="Start date"),
    date_to: Optional[date] = Query(None, description="End date"),
    granularity: str = Query("month", description="day, week, or month"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get revenue trend chart data

    Returns time-series revenue data for line/bar charts.
    """
    # Default to last 12 months
    if not date_to:
        date_to = date.today()
    if not date_from:
        date_from = date_to - timedelta(days=365)

    data_points = RevenueCalculator.get_revenue_trend(
        user=current_user,
        db=db,
        date_from=date_from,
        date_to=date_to,
        granularity=granularity
    )

    chart_points = [
        ChartDataPoint(
            period=point["period"],
            value=point["value"],
            label=point["label"],
            count=point["count"]
        )
        for point in data_points
    ]

    return ChartData(
        chart_type="line",
        data=chart_points,
        title=f"Vývoj tržeb ({granularity})",
        x_axis_label="Období",
        y_axis_label="Tržby (Kč)",
        currency="CZK"
    )


@router.get("/chart/pipeline-funnel", response_model=ChartData)
@cache(ttl=300, prefix="dashboard:chart:pipeline_funnel")
async def get_pipeline_funnel(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get pipeline funnel chart data

    Returns funnel data showing lead progression through stages.
    """
    funnel_data = PipelineCalculator.get_funnel_data(user=current_user, db=db)

    chart_points = [
        ChartDataPoint(
            period=stage["stage"],
            value=stage["count"],
            label=stage["stage"],
            count=stage["count"]
        )
        for stage in funnel_data["funnel"]
    ]

    return ChartData(
        chart_type="bar",
        data=chart_points,
        title="Pipeline Funnel",
        x_axis_label="Fáze",
        y_axis_label="Počet"
    )


@router.get("/chart/revenue-by-vat", response_model=ChartData)
@cache(ttl=300, prefix="dashboard:chart:revenue_by_vat")
async def get_revenue_by_vat(
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get revenue breakdown by VAT mode (pie chart)

    Returns revenue distribution across different VAT modes.
    """
    revenue_data = RevenueCalculator.get_monthly_revenue(
        user=current_user,
        db=db,
        date_from=date_from,
        date_to=date_to
    )

    # Convert VAT mode data to chart points
    vat_labels = {
        "with_vat": "S DPH",
        "reverse_charge": "Přenesená daň. povinnost",
        "oss": "OSS (EU)",
        "without_vat": "Bez DPH",
        "exempt": "Osvobozeno"
    }

    chart_points = [
        ChartDataPoint(
            period=vat_labels.get(mode, mode),
            value=value,
            label=vat_labels.get(mode, mode)
        )
        for mode, value in revenue_data["by_vat_mode"].items()
        if value > 0
    ]

    return ChartData(
        chart_type="pie",
        data=chart_points,
        title="Tržby podle DPH režimu",
        currency="CZK"
    )


# =====================================================
# ACTIVITY FEED
# =====================================================

@router.get("/activity-feed", response_model=ActivityFeedData)
@cache(ttl=60, prefix="dashboard:activity_feed")
async def get_activity_feed(
    limit: int = Query(10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get recent activity feed

    Returns latest activities for dashboard widget.
    """
    activities = db.query(Activity).filter(
        Activity.assigned_to == str(current_user.id),
        Activity.is_active == True
    ).order_by(Activity.created_at.desc()).limit(limit).all()

    items = [
        ActivityFeedItem(
            id=activity.id,
            activity_type=activity.activity_type.value,
            title=activity.title,
            description=activity.description,
            entity_type=activity.entity_type,
            entity_id=activity.entity_id,
            created_at=activity.created_at,
            status=activity.status.value if activity.status else None
        )
        for activity in activities
    ]

    total_count = db.query(func.count(Activity.id)).filter(
        Activity.assigned_to == str(current_user.id),
        Activity.is_active == True
    ).scalar() or 0

    return ActivityFeedData(
        items=items,
        total_count=total_count,
        has_more=total_count > limit
    )
