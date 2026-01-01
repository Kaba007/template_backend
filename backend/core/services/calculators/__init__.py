# backend/core/services/calculators/__init__.py
"""
Calculator services for dashboard KPIs

All calculators use SQL-level aggregation for performance.
"""

from .revenue import RevenueCalculator
from .pipeline import PipelineCalculator

__all__ = [
    "RevenueCalculator",
    "PipelineCalculator",
]
