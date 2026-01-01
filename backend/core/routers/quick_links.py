# backend/core/routers/quick_links.py
"""
Quick Links Router

Manages user-customizable dashboard shortcuts.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from backend.core.db import get_db
from backend.core.services.auth import get_current_user
from backend.core.models.auth import User
from backend.core.models.dashboard import QuickLink
from backend.core.schemas.quick_link import (
    QuickLinkCreate,
    QuickLinkUpdate,
    QuickLinkPublic,
    QuickLinkReorderRequest
)
from backend.core.middleware.cache import cache, invalidate_cache

router = APIRouter()


@router.get("/", response_model=List[QuickLinkPublic])
@cache(ttl=300, prefix="quick_links:list")
async def list_quick_links(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    List user's quick links

    Returns all quick links with valid saved filter references, ordered by sort_order.
    """
    links = db.query(QuickLink).options(
        joinedload(QuickLink.saved_filter)
    ).filter(
        QuickLink.user_id == current_user.id,
        QuickLink.is_active == True,
        QuickLink.saved_filter_id != None  # Only return links with valid saved filter reference
    ).order_by(QuickLink.sort_order).all()

    return links


@router.post("/", response_model=QuickLinkPublic, status_code=status.HTTP_201_CREATED)
async def create_quick_link(
    link_data: QuickLinkCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new quick link - references a saved filter

    Creates a dashboard shortcut that links to a saved filter.
    """
    # Import SavedFilter model
    from backend.core.models.dashboard import SavedFilter

    # Verify saved filter exists and user has access to it
    saved_filter = db.query(SavedFilter).filter(
        SavedFilter.id == link_data.saved_filter_id,
        SavedFilter.is_active == True
    ).filter(
        (SavedFilter.user_id == current_user.id) | (SavedFilter.is_public == True)
    ).first()

    if not saved_filter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saved filter not found or you don't have access to it"
        )

    # Get the highest sort_order
    max_order = db.query(func.max(QuickLink.sort_order)).filter(
        QuickLink.user_id == current_user.id
    ).scalar() or 0

    # Create link with defaults for unused fields
    quick_link = QuickLink(
        user_id=current_user.id,
        saved_filter_id=link_data.saved_filter_id,
        icon=link_data.icon,
        sort_order=max_order + 1,
        # Set defaults for legacy fields
        title=saved_filter.name,  # Use saved filter name as title
        link_type="filtered_view",  # Default to filtered_view
        entity_type=saved_filter.entity_type.value
    )

    db.add(quick_link)
    db.commit()
    db.refresh(quick_link)

    # Load saved_filter relationship
    db.refresh(quick_link, ["saved_filter"])

    # Invalidate cache
    invalidate_cache(f"quick_links:list:*user_id={current_user.id}*")

    return quick_link


@router.put("/{link_id}", response_model=QuickLinkPublic)
async def update_quick_link(
    link_id: int,
    link_data: QuickLinkUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update a quick link

    Updates link configuration (saved filter reference and/or icon).
    """
    quick_link = db.query(QuickLink).filter(
        QuickLink.id == link_id,
        QuickLink.user_id == current_user.id,
        QuickLink.is_active == True
    ).first()

    if not quick_link:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quick link not found"
        )

    # Update fields
    update_data = link_data.model_dump(exclude_unset=True)

    # If updating saved_filter_id, verify it exists and user has access
    if 'saved_filter_id' in update_data:
        from backend.core.models.dashboard import SavedFilter

        saved_filter = db.query(SavedFilter).filter(
            SavedFilter.id == update_data['saved_filter_id'],
            SavedFilter.is_active == True
        ).filter(
            (SavedFilter.user_id == current_user.id) | (SavedFilter.is_public == True)
        ).first()

        if not saved_filter:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Saved filter not found or you don't have access to it"
            )

        # Update legacy fields too
        quick_link.title = saved_filter.name
        quick_link.entity_type = saved_filter.entity_type.value

    # Apply updates
    for field, value in update_data.items():
        setattr(quick_link, field, value)

    db.commit()
    db.refresh(quick_link)

    # Load saved_filter relationship
    if quick_link.saved_filter_id:
        db.refresh(quick_link, ["saved_filter"])

    # Invalidate cache
    invalidate_cache(f"quick_links:list:*user_id={current_user.id}*")

    return quick_link


@router.delete("/{link_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_quick_link(
    link_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete a quick link

    Soft deletes the link (sets is_active=False).
    """
    quick_link = db.query(QuickLink).filter(
        QuickLink.id == link_id,
        QuickLink.user_id == current_user.id
    ).first()

    if not quick_link:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quick link not found"
        )

    quick_link.is_active = False
    db.commit()

    # Invalidate cache
    invalidate_cache(f"quick_links:list:*user_id={current_user.id}*")

    return None


@router.post("/reorder")
async def reorder_quick_links(
    reorder_data: QuickLinkReorderRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Reorder quick links

    Updates the sort_order for all provided link IDs.
    """
    # Verify all links belong to user
    links = db.query(QuickLink).filter(
        QuickLink.id.in_(reorder_data.link_ids),
        QuickLink.user_id == current_user.id
    ).all()

    if len(links) != len(reorder_data.link_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Some link IDs are invalid or don't belong to you"
        )

    # Update sort_order
    link_dict = {link.id: link for link in links}
    for index, link_id in enumerate(reorder_data.link_ids):
        link_dict[link_id].sort_order = index

    db.commit()

    # Invalidate cache
    invalidate_cache(f"quick_links:list:*user_id={current_user.id}*")

    return {"message": "Quick links reordered successfully"}


# Import func for max query
from sqlalchemy import func
