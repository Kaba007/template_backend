# backend/core/routers/activities.py
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from datetime import datetime

from backend.core.services.auth import get_current_user, require_permissions
from backend.core.db import get_db
from backend.core.models.auth import User, PermissionType
from backend.core.models.activity import Activity, ActivityType, ActivityStatus, ActivityPriority
from backend.core.schemas.activity import (
    ActivityCreate,
    ActivityUpdate,
    ActivityResponse,
    ActivityListItem,
    ActivityComplete
)
from backend.core.middleware.cache import cache, invalidate_cache

router = APIRouter()


# =====================================================
# ACTIVITY ENDPOINTS
# =====================================================

@router.get(
    "/",
    response_model=List[ActivityListItem],
    dependencies=[Depends(require_permissions("activities", PermissionType.READ))]
)
@cache(ttl=300, prefix="activities:list")
async def list_activities(
    skip: int = 0,
    limit: int = 100,
    activity_type: Optional[ActivityType] = None,
    status: Optional[ActivityStatus] = None,
    priority: Optional[ActivityPriority] = None,
    entity_type: Optional[str] = None,
    entity_id: Optional[int] = None,
    contact_id: Optional[int] = None,
    assigned_to: Optional[int] = None,
    is_overdue: Optional[bool] = None,
    scheduled_from: Optional[datetime] = None,
    scheduled_to: Optional[datetime] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all activities with optional filtering"""
    query = db.query(Activity)

    # Filters
    if activity_type is not None:
        query = query.filter(Activity.activity_type == activity_type)

    if status is not None:
        query = query.filter(Activity.status == status)

    if priority is not None:
        query = query.filter(Activity.priority == priority)

    if entity_type is not None:
        query = query.filter(Activity.entity_type == entity_type)

    if entity_id is not None:
        query = query.filter(Activity.entity_id == entity_id)

    if contact_id is not None:
        query = query.filter(Activity.contact_id == contact_id)

    if assigned_to is not None:
        query = query.filter(Activity.assigned_to == assigned_to)

    if scheduled_from is not None:
        query = query.filter(Activity.scheduled_at >= scheduled_from)

    if scheduled_to is not None:
        query = query.filter(Activity.scheduled_at <= scheduled_to)

    # Overdue filter
    if is_overdue is not None:
        if is_overdue:
            query = query.filter(
                Activity.status.in_([ActivityStatus.PLANNED, ActivityStatus.IN_PROGRESS]),
                Activity.due_date < datetime.utcnow()
            )

    query = query.filter(Activity.is_active == True)

    activities = query.order_by(
        Activity.scheduled_at.desc().nullslast(),
        Activity.created_at.desc()
    ).offset(skip).limit(limit).all()

    return activities


@router.get(
    "/my-tasks",
    response_model=List[ActivityListItem],
    dependencies=[Depends(require_permissions("activities", PermissionType.READ))]
)
async def get_my_tasks(
    skip: int = 0,
    limit: int = 50,
    status: Optional[ActivityStatus] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get activities assigned to current user"""
    query = db.query(Activity).filter(
        Activity.assigned_to == current_user.id,
        Activity.is_active == True
    )

    if status is not None:
        query = query.filter(Activity.status == status)
    else:
        # By default, exclude completed and cancelled
        query = query.filter(
            Activity.status.in_([
                ActivityStatus.PLANNED,
                ActivityStatus.IN_PROGRESS,
                ActivityStatus.OVERDUE
            ])
        )

    activities = query.order_by(
        Activity.priority.desc(),
        Activity.due_date.asc().nullslast(),
        Activity.scheduled_at.asc().nullslast()
    ).offset(skip).limit(limit).all()

    return activities


@router.get(
    "/upcoming",
    response_model=List[ActivityListItem],
    dependencies=[Depends(require_permissions("activities", PermissionType.READ))]
)
async def get_upcoming_activities(
    days: int = 7,
    assigned_to: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get upcoming activities for the next X days"""
    from datetime import timedelta

    end_date = datetime.utcnow() + timedelta(days=days)

    query = db.query(Activity).filter(
        Activity.scheduled_at.between(datetime.utcnow(), end_date),
        Activity.status.in_([ActivityStatus.PLANNED, ActivityStatus.IN_PROGRESS]),
        Activity.is_active == True
    )

    if assigned_to is not None:
        query = query.filter(Activity.assigned_to == assigned_to)

    activities = query.order_by(Activity.scheduled_at.asc()).all()

    return activities


@router.get(
    "/{activity_id}",
    response_model=ActivityResponse,
    dependencies=[Depends(require_permissions("activities", PermissionType.READ))]
)
async def get_activity(
    activity_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get activity by ID"""
    activity = db.query(Activity).filter(Activity.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")

    return activity


@router.post(
    "/",
    response_model=ActivityResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permissions("activities", PermissionType.WRITE))]
)
async def create_activity(
    activity_data: ActivityCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new activity"""

    # Prepare activity data
    activity_dict = activity_data.model_dump()

    # Add creator
    activity_dict['created_by'] = current_user.id

    # If no assignee specified, assign to creator
    if not activity_dict.get('assigned_to'):
        activity_dict['assigned_to'] = current_user.id

    activity = Activity(**activity_dict)
    db.add(activity)
    db.commit()
    db.refresh(activity)

    # Invalidate cache
    invalidate_cache("activities:list:*")
    invalidate_cache("activities:my-tasks:*")
    invalidate_cache("activities:upcoming:*")

    return activity


@router.put(
    "/{activity_id}",
    response_model=ActivityResponse,
    dependencies=[Depends(require_permissions("activities", PermissionType.WRITE))]
)
async def update_activity(
    activity_id: int,
    activity_data: ActivityUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update an activity"""
    activity = db.query(Activity).filter(Activity.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")

    update_data = activity_data.model_dump(exclude_unset=True)

    # Apply updates
    for field, value in update_data.items():
        setattr(activity, field, value)

    db.commit()
    db.refresh(activity)

    # Invalidate cache
    invalidate_cache("activities:list:*")
    invalidate_cache("activities:my-tasks:*")
    invalidate_cache("activities:upcoming:*")
    invalidate_cache(f"activities:detail:*activity_id={activity_id}*")

    return activity


@router.delete(
    "/{activity_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_permissions("activities", PermissionType.WRITE))]
)
async def delete_activity(
    activity_id: int,
    soft_delete: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete an activity (soft delete by default)"""
    activity = db.query(Activity).filter(Activity.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")

    if soft_delete:
        activity.is_active = False
        db.commit()
    else:
        db.delete(activity)
        db.commit()

    # Invalidate cache
    invalidate_cache("activities:list:*")
    invalidate_cache("activities:my-tasks:*")
    invalidate_cache("activities:upcoming:*")

    return None


@router.post(
    "/{activity_id}/complete",
    response_model=ActivityResponse,
    dependencies=[Depends(require_permissions("activities", PermissionType.WRITE))]
)
async def complete_activity(
    activity_id: int,
    completion_data: ActivityComplete,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Mark an activity as completed"""
    activity = db.query(Activity).filter(Activity.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")

    # Use model method
    activity.mark_completed(outcome=completion_data.outcome)

    # Set next action if provided
    if completion_data.next_action:
        activity.next_action = completion_data.next_action
        activity.next_action_date = completion_data.next_action_date

    db.commit()
    db.refresh(activity)

    return activity


@router.post(
    "/{activity_id}/cancel",
    response_model=ActivityResponse,
    dependencies=[Depends(require_permissions("activities", PermissionType.WRITE))]
)
async def cancel_activity(
    activity_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Mark an activity as cancelled"""
    activity = db.query(Activity).filter(Activity.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")

    # Use model method
    activity.mark_cancelled()

    db.commit()
    db.refresh(activity)

    return activity


@router.get(
    "/entity/{entity_type}/{entity_id}",
    response_model=List[ActivityListItem],
    dependencies=[Depends(require_permissions("activities", PermissionType.READ))]
)
async def get_activities_by_entity(
    entity_type: str,
    entity_id: int,
    activity_type: Optional[ActivityType] = None,
    status: Optional[ActivityStatus] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all activities for a specific entity (lead, deal, company, invoice)"""

    # Validate entity type
    valid_entity_types = ["lead", "deal", "company", "invoice", "contact"]

    if entity_type not in valid_entity_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid entity_type. Must be one of: {', '.join(valid_entity_types)}"
        )

    # Special handling for contact - it's stored in contact_id, not entity_type
    if entity_type == "contact":
        query = db.query(Activity).filter(
            Activity.contact_id == entity_id,
            Activity.is_active == True
        )
    else:
        query = db.query(Activity).filter(
            Activity.entity_type == entity_type,
            Activity.entity_id == entity_id,
            Activity.is_active == True
        )

    if activity_type is not None:
        query = query.filter(Activity.activity_type == activity_type)

    if status is not None:
        query = query.filter(Activity.status == status)

    activities = query.order_by(Activity.scheduled_at.desc().nullslast()).all()

    return activities
