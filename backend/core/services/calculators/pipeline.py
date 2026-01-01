# backend/core/services/calculators/pipeline.py
"""
Pipeline Calculator for Leads and Deals

Uses SQL-level aggregation for performance.
"""
from typing import Dict
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.core.models.auth import User
from backend.core.models.lead import Lead, LeadStatus
from backend.core.models.deal import Deal, DealStatus


class PipelineCalculator:
    """
    Calculate sales pipeline metrics (leads + deals)

    All methods use SQL aggregation for optimal performance.
    """

    @staticmethod
    def get_pipeline_metrics(user: User, db: Session) -> Dict:
        """
        Get comprehensive pipeline metrics with SQL aggregation

        Args:
            user: Current user
            db: Database session

        Returns:
            Dict with pipeline metrics
        """
        # Lead stats by status - SQL aggregation
        lead_query = db.query(
            Lead.status,
            func.count(Lead.id).label('count'),
            func.sum(Lead.value).label('total_value')
        ).filter(
            Lead.user_id == user.id,
            Lead.is_active == True
        ).group_by(Lead.status)

        lead_results = lead_query.all()

        # Convert to dict
        leads_by_status = {
            r.status.value: {
                "count": r.count,
                "value": round(r.total_value or 0, 2)
            }
            for r in lead_results
        }

        # Deal stats by status - SQL aggregation
        deal_query = db.query(
            Deal.status,
            func.count(Deal.id).label('count'),
            func.sum(Deal.total).label('total_value')
        ).filter(
            Deal.user_id == user.id,
            Deal.is_active == True
        ).group_by(Deal.status)

        deal_results = deal_query.all()

        # Convert to dict
        deals_by_status = {
            r.status.value: {
                "count": r.count,
                "value": round(r.total_value or 0, 2)
            }
            for r in deal_results
        }

        # Calculate weighted pipeline value (SQL aggregation)
        weighted = db.query(
            func.sum(Lead.value * Lead.probability / 100).label('weighted_value')
        ).filter(
            Lead.user_id == user.id,
            Lead.is_active == True,
            Lead.status.in_([
                LeadStatus.QUALIFIED,
                LeadStatus.PROPOSAL,
                LeadStatus.NEGOTIATION
            ])
        ).scalar()

        # Calculate totals
        total_leads = sum(r.count for r in lead_results)
        total_deals = sum(r.count for r in deal_results)

        # Calculate conversion rate (WON leads / total leads)
        won_leads = sum(
            r.count for r in lead_results
            if r.status == LeadStatus.WON
        )
        conversion_rate = (won_leads / total_leads * 100) if total_leads > 0 else 0

        return {
            "leads": leads_by_status,
            "deals": deals_by_status,
            "weighted_pipeline_value": round(weighted or 0, 2),
            "total_leads": total_leads,
            "total_deals": total_deals,
            "conversion_rate": round(conversion_rate, 1),
            "won_leads": won_leads
        }

    @staticmethod
    def get_funnel_data(user: User, db: Session) -> Dict:
        """
        Get funnel visualization data (lead stages → deals)

        Args:
            user: Current user
            db: Database session

        Returns:
            Dict with funnel stages and counts
        """
        # Count leads at each stage
        lead_counts = db.query(
            Lead.status,
            func.count(Lead.id).label('count')
        ).filter(
            Lead.user_id == user.id,
            Lead.is_active == True
        ).group_by(Lead.status).all()

        # Count deals
        deal_count = db.query(func.count(Deal.id)).filter(
            Deal.user_id == user.id,
            Deal.is_active == True
        ).scalar() or 0

        # Build funnel stages
        funnel = []

        # Lead stages in order
        stage_order = [
            (LeadStatus.NEW, "Nové"),
            (LeadStatus.CONTACTED, "Kontaktováno"),
            (LeadStatus.QUALIFIED, "Kvalifikováno"),
            (LeadStatus.PROPOSAL, "Nabídka"),
            (LeadStatus.NEGOTIATION, "Vyjednávání"),
        ]

        for status, label in stage_order:
            count = next((r.count for r in lead_counts if r.status == status), 0)
            funnel.append({
                "stage": label,
                "count": count,
                "status": status.value
            })

        # Add deals as final stage
        funnel.append({
            "stage": "Obchody",
            "count": deal_count,
            "status": "deal"
        })

        return {
            "funnel": funnel,
            "total_at_top": funnel[0]["count"] if funnel else 0,
            "total_at_bottom": deal_count
        }
