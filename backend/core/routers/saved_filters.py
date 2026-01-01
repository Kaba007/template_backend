# backend/core/routers/saved_filters.py
"""
Saved Filters Router

Manages saved filter configurations for entities.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.core.db import get_db
from backend.core.services.auth import get_current_user
from backend.core.models.auth import User
from backend.core.models.dashboard import SavedFilter, EntityType
from backend.core.schemas.saved_filter import (
    SavedFilterCreate,
    SavedFilterUpdate,
    SavedFilterPublic
)
from backend.core.middleware.cache import cache, invalidate_cache

router = APIRouter()


@router.get("/", response_model=List[SavedFilterPublic])
@cache(ttl=300, prefix="saved_filters:list")
async def list_saved_filters(
    entity_type: Optional[EntityType] = Query(None, description="Filter by entity type"),
    include_public: bool = Query(False, description="Include public filters from other users"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    List user's saved filters

    Returns all saved filters for the current user, optionally filtered by entity type.
    """
    query = db.query(SavedFilter).filter(
        SavedFilter.is_active == True
    )

    # Filter by entity type
    if entity_type:
        query = query.filter(SavedFilter.entity_type == entity_type)

    # Include user's own filters and optionally public filters
    if include_public:
        query = query.filter(
            (SavedFilter.user_id == current_user.id) | (SavedFilter.is_public == True)
        )
    else:
        query = query.filter(SavedFilter.user_id == current_user.id)

    filters = query.order_by(SavedFilter.created_at.desc()).all()

    return filters


@router.post("/", response_model=SavedFilterPublic, status_code=status.HTTP_201_CREATED)
async def create_saved_filter(
    filter_data: SavedFilterCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new saved filter

    Saves a filter configuration for reuse.
    """
    # Check for duplicate name
    existing = db.query(SavedFilter).filter(
        SavedFilter.user_id == current_user.id,
        SavedFilter.name == filter_data.name,
        SavedFilter.entity_type == filter_data.entity_type,
        SavedFilter.is_active == True
    ).first()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Filter with name '{filter_data.name}' already exists for {filter_data.entity_type.value}"
        )

    # Create filter
    saved_filter = SavedFilter(
        user_id=current_user.id,
        **filter_data.model_dump()
    )

    db.add(saved_filter)
    db.commit()
    db.refresh(saved_filter)

    # Invalidate cache
    invalidate_cache(f"saved_filters:list:*user_id={current_user.id}*")

    return saved_filter


@router.get("/{filter_id}", response_model=SavedFilterPublic)
async def get_saved_filter(
    filter_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get a saved filter by ID

    Returns filter details if user owns it or if it's public.
    """
    saved_filter = db.query(SavedFilter).filter(
        SavedFilter.id == filter_id,
        SavedFilter.is_active == True
    ).first()

    if not saved_filter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saved filter not found"
        )

    # Check permission
    if saved_filter.user_id != current_user.id and not saved_filter.is_public:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to access this filter"
        )

    return saved_filter


@router.put("/{filter_id}", response_model=SavedFilterPublic)
async def update_saved_filter(
    filter_id: int,
    filter_data: SavedFilterUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update a saved filter

    Updates filter configuration.
    """
    saved_filter = db.query(SavedFilter).filter(
        SavedFilter.id == filter_id,
        SavedFilter.user_id == current_user.id,
        SavedFilter.is_active == True
    ).first()

    if not saved_filter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saved filter not found or you don't have permission to edit it"
        )

    # Update fields
    update_data = filter_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(saved_filter, field, value)

    db.commit()
    db.refresh(saved_filter)

    # Invalidate cache
    invalidate_cache(f"saved_filters:list:*user_id={current_user.id}*")
    invalidate_cache(f"saved_filters:detail:*filter_id={filter_id}*")

    return saved_filter


@router.delete("/{filter_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_saved_filter(
    filter_id: int,
    permanent: bool = Query(False, description="Permanently delete (default: soft delete)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete a saved filter

    Soft deletes by default (sets is_active=False), or permanently deletes if requested.
    """
    saved_filter = db.query(SavedFilter).filter(
        SavedFilter.id == filter_id,
        SavedFilter.user_id == current_user.id
    ).first()

    if not saved_filter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saved filter not found or you don't have permission to delete it"
        )

    if permanent:
        db.delete(saved_filter)
    else:
        saved_filter.is_active = False

    db.commit()

    # Invalidate cache
    invalidate_cache(f"saved_filters:list:*user_id={current_user.id}*")
    invalidate_cache(f"saved_filters:detail:*filter_id={filter_id}*")

    return None
