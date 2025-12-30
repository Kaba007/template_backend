# backend/core/schemas/activity.py
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

from backend.core.models.activity import ActivityType, ActivityStatus, ActivityPriority


# ============ Activity Schemas ============

class ActivityBase(BaseModel):
    """Base schema for Activity"""
    activity_type: ActivityType
    status: ActivityStatus = ActivityStatus.PLANNED
    priority: ActivityPriority = ActivityPriority.NORMAL
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None

    # Polymorphic entity relationship
    entity_type: Optional[str] = None  # "lead", "deal", "company", "invoice"
    entity_id: Optional[int] = None

    # Contact person (WHO we're talking to)
    contact_id: Optional[int] = None

    # Time and duration
    scheduled_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    due_date: Optional[datetime] = None
    duration_minutes: Optional[int] = None

    # Outcome
    outcome: Optional[str] = None
    next_action: Optional[str] = None
    next_action_date: Optional[datetime] = None

    # Email specifics
    email_subject: Optional[str] = None
    email_to: Optional[str] = None
    email_from: Optional[str] = None
    email_cc: Optional[str] = None

    # Meeting specifics
    meeting_location: Optional[str] = None
    meeting_url: Optional[str] = None

    # Call specifics
    call_phone_number: Optional[str] = None
    call_direction: Optional[str] = None
    call_duration_seconds: Optional[int] = None

    # Participants
    participants: List[int] = []

    # Reminder
    reminder_at: Optional[datetime] = None
    reminder_sent: bool = False

    # Assignment
    assigned_to: Optional[int] = None

    # Metadata
    tags: List[str] = []
    custom_fields: Dict[str, Any] = {}

    # Automation
    is_automated: bool = False
    automation_source: Optional[str] = None


class ActivityCreate(ActivityBase):
    """Schema for creating a new activity"""
    pass


class ActivityUpdate(BaseModel):
    """Schema for updating an activity"""
    activity_type: Optional[ActivityType] = None
    status: Optional[ActivityStatus] = None
    priority: Optional[ActivityPriority] = None
    title: Optional[str] = None
    description: Optional[str] = None

    entity_type: Optional[str] = None
    entity_id: Optional[int] = None
    contact_id: Optional[int] = None

    scheduled_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    due_date: Optional[datetime] = None
    duration_minutes: Optional[int] = None

    outcome: Optional[str] = None
    next_action: Optional[str] = None
    next_action_date: Optional[datetime] = None

    email_subject: Optional[str] = None
    email_to: Optional[str] = None
    email_from: Optional[str] = None
    email_cc: Optional[str] = None
    email_opened_at: Optional[datetime] = None
    email_clicked_at: Optional[datetime] = None

    meeting_location: Optional[str] = None
    meeting_url: Optional[str] = None

    call_phone_number: Optional[str] = None
    call_direction: Optional[str] = None
    call_duration_seconds: Optional[int] = None

    participants: Optional[List[int]] = None

    reminder_at: Optional[datetime] = None
    reminder_sent: Optional[bool] = None

    assigned_to: Optional[int] = None

    tags: Optional[List[str]] = None
    custom_fields: Optional[Dict[str, Any]] = None

    is_active: Optional[bool] = None


class ActivityResponse(ActivityBase):
    """Schema for activity response"""
    id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
    created_by: Optional[int] = None

    email_opened_at: Optional[datetime] = None
    email_clicked_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ActivityListItem(BaseModel):
    """Simplified schema for listing activities"""
    id: int
    activity_type: ActivityType
    status: ActivityStatus
    priority: ActivityPriority
    title: str
    description: Optional[str]

    entity_type: Optional[str]
    entity_id: Optional[int]
    contact_id: Optional[int]

    scheduled_at: Optional[datetime]
    due_date: Optional[datetime]
    completed_at: Optional[datetime]

    assigned_to: Optional[int]
    created_at: datetime
    created_by: Optional[int]

    class Config:
        from_attributes = True


class ActivityComplete(BaseModel):
    """Schema for completing an activity"""
    outcome: Optional[str] = None
    next_action: Optional[str] = None
    next_action_date: Optional[datetime] = None


class ActivityWithRelations(ActivityResponse):
    """Activity with related entity names"""
    entity_name: Optional[str] = None  # Name of the related entity (lead title, deal title, etc.)
    contact_name: Optional[str] = None
    assigned_to_name: Optional[str] = None

    class Config:
        from_attributes = True
