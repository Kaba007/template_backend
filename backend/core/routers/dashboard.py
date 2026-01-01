# backend/core/routers/dashboard.py
"""
Dashboard Configuration Router

Manages user dashboard layout and configuration.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict, List

from backend.core.db import get_db
from backend.core.services.auth import get_current_user
from backend.core.models.auth import User
from backend.core.models.dashboard import WidgetType
from backend.core.schemas.dashboard import DashboardLayout, DashboardLayoutUpdate, Widget
from backend.core.services.dashboard_defaults import get_default_dashboard_layout
from backend.core.middleware.cache import cache, invalidate_cache

router = APIRouter()


def sanitize_dashboard_layout(layout_dict: Dict) -> Dict:
    """
    Sanitize dashboard layout to fix invalid widget types

    Converts old/invalid widget types to valid ones:
    - "chart" -> "line_chart"
    """
    valid_widget_types = {wt.value for wt in WidgetType}
    type_mapping = {
        "chart": "line_chart",  # Old generic chart type -> line_chart
    }

    if not layout_dict or "layout" not in layout_dict:
        return layout_dict

    sanitized_layout = layout_dict.copy()
    sanitized_widgets = []

    for widget in layout_dict["layout"]:
        widget_copy = widget.copy() if isinstance(widget, dict) else widget
        widget_type = widget_copy.get("type")

        # Fix invalid widget type
        if widget_type not in valid_widget_types:
            # Try to map to valid type
            if widget_type in type_mapping:
                widget_copy["type"] = type_mapping[widget_type]
            else:
                # Default to kpi_card if unknown type
                widget_copy["type"] = "kpi_card"

        sanitized_widgets.append(widget_copy)

    sanitized_layout["layout"] = sanitized_widgets
    return sanitized_layout


@router.get("/config", response_model=DashboardLayout)
@cache(ttl=60, prefix="dashboard:config")
async def get_dashboard_config(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get user's dashboard configuration

    Returns the user's customized dashboard layout or default if not configured.
    """
    # Check if user has dashboard config
    if current_user.dashboard_config and current_user.dashboard_config.get("layout"):
        # Sanitize the layout to fix any invalid widget types
        sanitized_config = sanitize_dashboard_layout(current_user.dashboard_config)
        return DashboardLayout(**sanitized_config)

    # Return default layout
    default_layout = get_default_dashboard_layout()
    return DashboardLayout(**default_layout)


@router.put("/config", response_model=DashboardLayout)
async def update_dashboard_config(
    layout: DashboardLayoutUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update user's dashboard configuration

    Saves the complete dashboard layout to user preferences.
    """
    from datetime import datetime

    # Update user's dashboard config
    current_user.dashboard_config = {
        "layout": [widget.model_dump() for widget in layout.layout],
        "version": current_user.dashboard_config.get("version", 0) + 1 if current_user.dashboard_config else 1,
        "last_updated": datetime.utcnow().isoformat()
    }

    db.commit()
    db.refresh(current_user)

    # Invalidate cache
    invalidate_cache(f"dashboard:config:*user_id={current_user.id}*")

    return DashboardLayout(**current_user.dashboard_config)


@router.post("/widget", response_model=DashboardLayout)
async def add_widget(
    widget: Widget,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Add a new widget to dashboard

    Adds a widget to the user's dashboard layout.
    """
    from datetime import datetime

    # Get current config or default
    if current_user.dashboard_config and current_user.dashboard_config.get("layout"):
        current_layout = current_user.dashboard_config["layout"]
    else:
        default = get_default_dashboard_layout()
        current_layout = default["layout"]

    # Check if widget ID already exists
    if any(w.get("id") == widget.id for w in current_layout):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Widget with ID '{widget.id}' already exists"
        )

    # Add new widget
    current_layout.append(widget.model_dump())

    # Save
    current_user.dashboard_config = {
        "layout": current_layout,
        "version": current_user.dashboard_config.get("version", 0) + 1 if current_user.dashboard_config else 1,
        "last_updated": datetime.utcnow().isoformat()
    }

    db.commit()
    db.refresh(current_user)

    # Invalidate cache
    invalidate_cache(f"dashboard:config:*user_id={current_user.id}*")

    return DashboardLayout(**current_user.dashboard_config)


@router.delete("/widget/{widget_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_widget(
    widget_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Remove a widget from dashboard

    Removes a widget by ID from the user's dashboard layout.
    """
    from datetime import datetime

    if not current_user.dashboard_config or not current_user.dashboard_config.get("layout"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No dashboard configuration found"
        )

    current_layout = current_user.dashboard_config["layout"]

    # Find and remove widget
    updated_layout = [w for w in current_layout if w.get("id") != widget_id]

    if len(updated_layout) == len(current_layout):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Widget with ID '{widget_id}' not found"
        )

    # Save
    current_user.dashboard_config = {
        "layout": updated_layout,
        "version": current_user.dashboard_config.get("version", 0) + 1,
        "last_updated": datetime.utcnow().isoformat()
    }

    db.commit()

    # Invalidate cache
    invalidate_cache(f"dashboard:config:*user_id={current_user.id}*")

    return None


@router.post("/reset", response_model=DashboardLayout)
async def reset_to_default(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Reset dashboard to default layout

    Resets the user's dashboard to the default configuration.
    """
    from datetime import datetime

    default_layout = get_default_dashboard_layout()

    current_user.dashboard_config = {
        "layout": default_layout["layout"],
        "version": 1,
        "last_updated": datetime.utcnow().isoformat()
    }

    db.commit()
    db.refresh(current_user)

    # Invalidate cache
    invalidate_cache(f"dashboard:config:*user_id={current_user.id}*")

    return DashboardLayout(**current_user.dashboard_config)
