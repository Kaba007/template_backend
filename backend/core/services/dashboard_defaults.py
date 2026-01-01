# backend/core/services/dashboard_defaults.py
"""
Default Dashboard Layout

Provides the default dashboard configuration for new users with Czech labels.
"""
from datetime import datetime
from typing import Dict


def get_default_dashboard_layout() -> Dict:
    """
    Get default dashboard layout for new users

    Layout uses 12-column grid system:
    - x: column position (0-11)
    - y: row position (0+)
    - w: width in columns (1-12)
    - h: height in rows (1-4)

    Returns:
        Dict with dashboard layout configuration
    """
    return {
        "layout": [
            # Row 1: Revenue KPIs (4 widgets, each 3 columns wide)
            {
                "id": "revenue_monthly",
                "type": "kpi_card",
                "position": {"x": 0, "y": 0, "w": 3, "h": 1},
                "config": {
                    "metric": "total_revenue_monthly",
                    "title": "Tržby tento měsíc",
                    "currency": "CZK",
                    "show_trend": True
                }
            },
            {
                "id": "revenue_quarterly",
                "type": "kpi_card",
                "position": {"x": 3, "y": 0, "w": 3, "h": 1},
                "config": {
                    "metric": "total_revenue_quarterly",
                    "title": "Tržby čtvrtletí",
                    "currency": "CZK",
                    "show_trend": True
                }
            },
            {
                "id": "active_leads",
                "type": "kpi_card",
                "position": {"x": 6, "y": 0, "w": 3, "h": 1},
                "config": {
                    "metric": "total_leads",
                    "title": "Aktivní leady",
                    "show_trend": False,
                    "icon": "users"
                }
            },
            {
                "id": "overdue_invoices",
                "type": "kpi_card",
                "position": {"x": 9, "y": 0, "w": 3, "h": 1},
                "config": {
                    "metric": "overdue_invoices_value",
                    "title": "Po splatnosti",
                    "currency": "CZK",
                    "show_trend": False,
                    "icon": "exclamation-circle"
                }
            },

            # Row 2: Pipeline KPIs (4 widgets)
            {
                "id": "weighted_pipeline",
                "type": "kpi_card",
                "position": {"x": 0, "y": 1, "w": 3, "h": 1},
                "config": {
                    "metric": "weighted_pipeline_value",
                    "title": "Vážená hodnota pipeline",
                    "currency": "CZK",
                    "show_trend": False
                }
            },
            {
                "id": "conversion_rate",
                "type": "kpi_card",
                "position": {"x": 3, "y": 1, "w": 3, "h": 1},
                "config": {
                    "metric": "conversion_rate",
                    "title": "Konverzní poměr",
                    "show_trend": True,
                    "icon": "trending-up"
                }
            },
            {
                "id": "active_deals",
                "type": "kpi_card",
                "position": {"x": 6, "y": 1, "w": 3, "h": 1},
                "config": {
                    "metric": "total_deals",
                    "title": "Aktivní obchody",
                    "show_trend": False,
                    "icon": "briefcase"
                }
            },
            {
                "id": "accounts_receivable",
                "type": "kpi_card",
                "position": {"x": 9, "y": 1, "w": 3, "h": 1},
                "config": {
                    "metric": "accounts_receivable",
                    "title": "Pohledávky",
                    "currency": "CZK",
                    "show_trend": False,
                    "icon": "currency-dollar"
                }
            },

            # Row 3: Revenue Trend Chart (8 columns) + Activity Feed (4 columns)
            {
                "id": "revenue_trend",
                "type": "line_chart",
                "position": {"x": 0, "y": 2, "w": 8, "h": 2},
                "config": {
                    "title": "Vývoj tržeb (12 měsíců)",
                    "data_source": "/dashboard/chart/revenue-trend",
                    "date_range": "1y",
                    "granularity": "month",
                    "currency": "CZK"
                }
            },
            {
                "id": "activity_feed",
                "type": "activity_feed",
                "position": {"x": 8, "y": 2, "w": 4, "h": 2},
                "config": {
                    "title": "Poslední aktivity",
                    "limit": 10
                }
            },

            # Row 4: Pipeline Funnel Chart (6 columns) + Revenue by VAT (6 columns)
            {
                "id": "pipeline_funnel",
                "type": "bar_chart",
                "position": {"x": 0, "y": 4, "w": 6, "h": 2},
                "config": {
                    "title": "Pipeline funnel (leady → obchody)",
                    "data_source": "/dashboard/chart/pipeline-funnel"
                }
            },
            {
                "id": "revenue_by_vat",
                "type": "pie_chart",
                "position": {"x": 6, "y": 4, "w": 6, "h": 2},
                "config": {
                    "title": "Tržby podle DPH režimu",
                    "data_source": "/dashboard/chart/revenue-by-vat",
                    "date_range": "1m"
                }
            }
        ],
        "version": 1,
        "last_updated": datetime.utcnow().isoformat()
    }


def get_minimal_dashboard_layout() -> Dict:
    """
    Get minimal dashboard layout (for first-time users or mobile)

    Just shows the most important KPIs.
    """
    return {
        "layout": [
            {
                "id": "revenue_monthly",
                "type": "kpi_card",
                "position": {"x": 0, "y": 0, "w": 4, "h": 1},
                "config": {
                    "metric": "total_revenue_monthly",
                    "title": "Tržby tento měsíc",
                    "currency": "CZK",
                    "show_trend": True
                }
            },
            {
                "id": "active_leads",
                "type": "kpi_card",
                "position": {"x": 4, "y": 0, "w": 4, "h": 1},
                "config": {
                    "metric": "total_leads",
                    "title": "Aktivní leady"
                }
            },
            {
                "id": "active_deals",
                "type": "kpi_card",
                "position": {"x": 8, "y": 0, "w": 4, "h": 1},
                "config": {
                    "metric": "total_deals",
                    "title": "Aktivní obchody"
                }
            },
            {
                "id": "revenue_trend",
                "type": "line_chart",
                "position": {"x": 0, "y": 1, "w": 12, "h": 2},
                "config": {
                    "title": "Vývoj tržeb",
                    "data_source": "/dashboard/chart/revenue-trend",
                    "date_range": "6m",
                    "granularity": "month"
                }
            }
        ],
        "version": 1,
        "last_updated": datetime.utcnow().isoformat()
    }
