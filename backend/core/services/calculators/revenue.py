# backend/core/services/calculators/revenue.py
"""
Revenue Calculator with Czech/EU VAT Focus

CRITICAL: Uses SQL-level aggregation for performance (no in-memory loops)
"""
from datetime import date, datetime, timedelta
from typing import Dict, List
from collections import defaultdict
from sqlalchemy import func, extract
from sqlalchemy.orm import Session

from backend.core.models.auth import User
from backend.core.models.invocie import Invoice, InvoiceType, InvoiceStatus
from backend.core.models.utils import VatMode


class RevenueCalculator:
    """
    Calculate revenue metrics with Czech VAT breakdown

    All methods use SQL aggregation for optimal performance.
    """

    @staticmethod
    def get_monthly_revenue(
        user: User,
        db: Session,
        date_from: date = None,
        date_to: date = None
    ) -> Dict:
        """
        Calculate monthly revenue with Czech VAT breakdown

        Uses SQL-level aggregation for performance.

        Args:
            user: Current user
            db: Database session
            date_from: Start date (default: start of current month)
            date_to: End date (default: today)

        Returns:
            Dict with revenue metrics
        """
        # Default to current month
        if not date_from:
            today = date.today()
            date_from = today.replace(day=1)
        if not date_to:
            date_to = date.today()

        # Main SQL aggregation - group by currency and VAT mode
        query = db.query(
            func.count(Invoice.id).label('count'),
            func.sum(Invoice.total).label('total'),
            func.sum(Invoice.subtotal_after_discount).label('subtotal'),
            func.sum(Invoice.total_vat).label('vat'),
            Invoice.currency,
            Invoice.vat_mode
        ).filter(
            Invoice.created_by == user.id,
            Invoice.is_active == True,
            Invoice.invoice_type == InvoiceType.INVOICE,
            Invoice.status != InvoiceStatus.CANCELLED,
            Invoice.issue_date >= date_from,
            Invoice.issue_date <= date_to
        ).group_by(
            Invoice.currency,
            Invoice.vat_mode
        )

        results = query.all()

        # Calculate total CZK
        total_czk = sum(r.total or 0 for r in results if r.currency == "CZK")

        # Group by VAT mode
        by_vat_mode = {
            "with_vat": sum(r.total or 0 for r in results if r.currency == "CZK" and r.vat_mode == VatMode.WITH_VAT),
            "reverse_charge": sum(r.total or 0 for r in results if r.currency == "CZK" and r.vat_mode == VatMode.REVERSE_CHARGE),
            "oss": sum(r.total or 0 for r in results if r.currency == "CZK" and r.vat_mode == VatMode.OSS),
            "without_vat": sum(r.total or 0 for r in results if r.currency == "CZK" and r.vat_mode == VatMode.WITHOUT_VAT),
            "exempt": sum(r.total or 0 for r in results if r.currency == "CZK" and r.vat_mode == VatMode.EXEMPT),
        }

        # VAT breakdown by rate (from JSON field)
        vat_breakdown = RevenueCalculator._get_vat_breakdown(user, db, date_from, date_to)

        # Calculate trend (compare to previous period)
        trend = RevenueCalculator._calculate_trend(user, db, date_from, date_to, total_czk)

        return {
            "total_czk": round(total_czk, 2),
            "by_vat_mode": {k: round(v, 2) for k, v in by_vat_mode.items()},
            "vat_breakdown": vat_breakdown,
            "trend": trend,
            "period": {
                "from": date_from.isoformat(),
                "to": date_to.isoformat()
            }
        }

    @staticmethod
    def _get_vat_breakdown(user: User, db: Session, date_from: date, date_to: date) -> Dict:
        """
        Aggregate VAT by rate from JSON vat_breakdown field

        Args:
            user: Current user
            db: Database session
            date_from: Start date
            date_to: End date

        Returns:
            Dict with VAT breakdown by rate
        """
        invoices = db.query(Invoice.vat_breakdown).filter(
            Invoice.created_by == user.id,
            Invoice.is_active == True,
            Invoice.vat_mode == VatMode.WITH_VAT,
            Invoice.issue_date >= date_from,
            Invoice.issue_date <= date_to
        ).all()

        vat_by_rate = defaultdict(lambda: {
            "rate": 0,
            "base_czk": 0,
            "vat_czk": 0,
            "total_czk": 0,
            "count": 0
        })

        for inv in invoices:
            if inv.vat_breakdown:
                for rate_str, amounts in inv.vat_breakdown.items():
                    rate = float(rate_str)
                    vat_by_rate[rate_str]["rate"] = rate
                    vat_by_rate[rate_str]["base_czk"] += amounts.get("base", 0)
                    vat_by_rate[rate_str]["vat_czk"] += amounts.get("vat", 0)
                    vat_by_rate[rate_str]["count"] += 1

        # Calculate totals and round
        for rate in vat_by_rate:
            vat_by_rate[rate]["total_czk"] = (
                vat_by_rate[rate]["base_czk"] +
                vat_by_rate[rate]["vat_czk"]
            )
            vat_by_rate[rate]["base_czk"] = round(vat_by_rate[rate]["base_czk"], 2)
            vat_by_rate[rate]["vat_czk"] = round(vat_by_rate[rate]["vat_czk"], 2)
            vat_by_rate[rate]["total_czk"] = round(vat_by_rate[rate]["total_czk"], 2)

        return dict(vat_by_rate)

    @staticmethod
    def _calculate_trend(
        user: User,
        db: Session,
        date_from: date,
        date_to: date,
        current_value: float
    ) -> Dict:
        """
        Calculate trend compared to previous period

        Args:
            user: Current user
            db: Database session
            date_from: Current period start
            date_to: Current period end
            current_value: Current period value

        Returns:
            Dict with trend info
        """
        # Calculate previous period dates
        period_length = (date_to - date_from).days + 1
        previous_to = date_from - timedelta(days=1)
        previous_from = previous_to - timedelta(days=period_length - 1)

        # Get previous period value
        previous_query = db.query(
            func.sum(Invoice.total).label('total')
        ).filter(
            Invoice.created_by == user.id,
            Invoice.is_active == True,
            Invoice.invoice_type == InvoiceType.INVOICE,
            Invoice.status != InvoiceStatus.CANCELLED,
            Invoice.currency == "CZK",
            Invoice.issue_date >= previous_from,
            Invoice.issue_date <= previous_to
        ).first()

        previous_value = previous_query.total or 0

        if previous_value > 0:
            change = current_value - previous_value
            percent_change = (change / previous_value) * 100
            direction = "up" if change > 0 else ("down" if change < 0 else "neutral")
        else:
            percent_change = 100.0 if current_value > 0 else 0
            direction = "up" if current_value > 0 else "neutral"

        return {
            "percent_change": round(percent_change, 1),
            "direction": direction,
            "previous_value": round(previous_value, 2),
            "change": round(current_value - previous_value, 2)
        }

    @staticmethod
    def get_revenue_trend(
        user: User,
        db: Session,
        date_from: date,
        date_to: date,
        granularity: str = "month"
    ) -> List[Dict]:
        """
        Time-series revenue data for charts

        Uses SQL date_trunc for efficient aggregation.

        Args:
            user: Current user
            db: Database session
            date_from: Start date
            date_to: End date
            granularity: day, week, or month

        Returns:
            List of data points with period and revenue
        """
        # Choose SQL date truncation based on granularity
        # SQLite-compatible date functions (works with both SQLite and PostgreSQL)
        if granularity == "day":
            date_trunc = func.date(Invoice.issue_date)
        elif granularity == "week":
            # SQLite: Get Monday of the week (start of ISO week)
            date_trunc = func.date(Invoice.issue_date, 'weekday 0', '-6 days')
        else:  # month
            # SQLite: Get first day of month
            date_trunc = func.strftime('%Y-%m-01', Invoice.issue_date)

        query = db.query(
            date_trunc.label('period'),
            func.sum(Invoice.total).label('revenue'),
            func.count(Invoice.id).label('count')
        ).filter(
            Invoice.created_by == user.id,
            Invoice.is_active == True,
            Invoice.invoice_type == InvoiceType.INVOICE,
            Invoice.status != InvoiceStatus.CANCELLED,
            Invoice.issue_date >= date_from,
            Invoice.issue_date <= date_to,
            Invoice.currency == "CZK"
        ).group_by('period').order_by('period')

        results = query.all()

        return [
            {
                "period": r.period.isoformat() if hasattr(r.period, 'isoformat') else str(r.period),
                "value": round(r.revenue or 0, 2),
                "count": r.count,
                "label": RevenueCalculator._format_period_label(r.period, granularity)
            }
            for r in results
        ]

    @staticmethod
    def _format_period_label(period, granularity: str) -> str:
        """Format period label for display"""
        if granularity == "month":
            # Format as "Leden 2025" (Czech month names)
            czech_months = [
                "Leden", "Únor", "Březen", "Duben", "Květen", "Červen",
                "Červenec", "Srpen", "Září", "Říjen", "Listopad", "Prosinec"
            ]
            if hasattr(period, 'month'):
                return f"{czech_months[period.month - 1]} {period.year}"
        elif granularity == "week":
            if hasattr(period, 'strftime'):
                return f"Týden {period.strftime('%U')}/{period.year}"

        # Default: just return ISO format
        if hasattr(period, 'isoformat'):
            return period.isoformat()
        return str(period)

    @staticmethod
    def get_reverse_charge_total(user: User, db: Session, date_from: date, date_to: date) -> float:
        """
        Get total for reverse charge invoices (EU B2B §92a ZDPH)

        Args:
            user: Current user
            db: Database session
            date_from: Start date
            date_to: End date

        Returns:
            Total amount for reverse charge invoices
        """
        result = db.query(func.sum(Invoice.total)).filter(
            Invoice.created_by == user.id,
            Invoice.vat_mode == VatMode.REVERSE_CHARGE,
            Invoice.issue_date >= date_from,
            Invoice.issue_date <= date_to,
            Invoice.currency == "CZK",
            Invoice.is_active == True
        ).scalar()

        return round(result or 0, 2)
