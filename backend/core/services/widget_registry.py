# backend/core/services/widget_registry.py
"""
Widget Registry Pattern for Dashboard

Provides extensible widget system where each widget type has its own data provider.
"""
from typing import Dict, List, Optional, Any
from abc import ABC, abstractmethod
from datetime import datetime
from sqlalchemy.orm import Session

from backend.core.models.auth import User
from backend.core.models.dashboard import WidgetType
from backend.core.schemas.dashboard import Widget, WidgetDataResponse


class WidgetDataProvider(ABC):
    """
    Base class for all widget data providers

    Each widget type (KPI Card, Chart, Activity Feed) implements this interface
    to fetch and format its data.
    """

    widget_type: WidgetType
    required_permissions: List[str] = []

    @abstractmethod
    async def fetch_data(
        self,
        config: Dict,
        user: User,
        db: Session,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Fetch data for the widget

        Args:
            config: Widget configuration from dashboard layout
            user: Current user
            db: Database session
            **kwargs: Additional parameters

        Returns:
            Dict with widget data
        """
        raise NotImplementedError

    @abstractmethod
    def get_cache_key(self, user_id: int, config: Dict) -> str:
        """
        Generate cache key for this widget's data

        Args:
            user_id: User ID
            config: Widget configuration

        Returns:
            Cache key string
        """
        raise NotImplementedError

    def validate_config(self, config: Dict) -> bool:
        """
        Validate widget configuration

        Override this method for custom validation
        """
        return True


class WidgetRegistry:
    """
    Central registry for all widget types

    Widgets register themselves at startup, then the registry handles
    routing widget data requests to the appropriate provider.
    """

    _providers: Dict[str, WidgetDataProvider] = {}

    @classmethod
    def register(cls, provider: WidgetDataProvider):
        """
        Register a widget data provider

        Args:
            provider: Widget data provider instance
        """
        cls._providers[provider.widget_type.value] = provider
        print(f"✅ Registered widget provider: {provider.widget_type.value}")

    @classmethod
    def get_provider(cls, widget_type: str) -> Optional[WidgetDataProvider]:
        """
        Get provider for a widget type

        Args:
            widget_type: Widget type string

        Returns:
            Widget data provider or None
        """
        return cls._providers.get(widget_type)

    @classmethod
    def list_providers(cls) -> List[str]:
        """List all registered widget types"""
        return list(cls._providers.keys())

    @classmethod
    async def get_widget_data(
        cls,
        widget: Widget,
        user: User,
        db: Session
    ) -> WidgetDataResponse:
        """
        Fetch data for a widget

        Args:
            widget: Widget configuration
            user: Current user
            db: Database session

        Returns:
            WidgetDataResponse with data or error
        """
        provider = cls.get_provider(widget.type.value)

        if not provider:
            return WidgetDataResponse(
                widget_id=widget.id,
                widget_type=widget.type,
                data={},
                error=f"Unknown widget type: {widget.type}",
                cached=False,
                generated_at=datetime.utcnow()
            )

        # Validate configuration
        if not provider.validate_config(widget.config.model_dump()):
            return WidgetDataResponse(
                widget_id=widget.id,
                widget_type=widget.type,
                data={},
                error="Invalid widget configuration",
                cached=False,
                generated_at=datetime.utcnow()
            )

        # Fetch data
        try:
            data = await provider.fetch_data(
                config=widget.config.model_dump(),
                user=user,
                db=db
            )

            return WidgetDataResponse(
                widget_id=widget.id,
                widget_type=widget.type,
                data=data,
                error=None,
                cached=False,
                generated_at=datetime.utcnow()
            )
        except Exception as e:
            return WidgetDataResponse(
                widget_id=widget.id,
                widget_type=widget.type,
                data={},
                error=f"Error fetching widget data: {str(e)}",
                cached=False,
                generated_at=datetime.utcnow()
            )

    @classmethod
    async def get_batch_widget_data(
        cls,
        widgets: List[Widget],
        user: User,
        db: Session
    ) -> List[WidgetDataResponse]:
        """
        Fetch data for multiple widgets

        Args:
            widgets: List of widgets
            user: Current user
            db: Database session

        Returns:
            List of WidgetDataResponse
        """
        results = []
        for widget in widgets:
            result = await cls.get_widget_data(widget, user, db)
            results.append(result)
        return results
