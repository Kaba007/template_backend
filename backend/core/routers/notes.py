# backend/core/routers/notes.py
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.core.services.auth import get_current_user, require_permissions
from backend.core.db import get_db
from backend.core.models.auth import User, PermissionType
from backend.core.models.note import Note
from backend.core.schemas.note import (
    NoteCreate,
    NoteUpdate,
    NoteResponse,
    NoteListItem,
    NoteWithAuthor,
    NoteReaction,
    NoteThread
)
from backend.core.middleware.cache import cache, invalidate_cache

router = APIRouter()


# =====================================================
# NOTE ENDPOINTS
# =====================================================

@router.get(
    "/",
    response_model=List[NoteListItem],
    dependencies=[Depends(require_permissions("notes", PermissionType.READ))]
)
@cache(ttl=300, prefix="notes:list")
async def list_notes(
    skip: int = 0,
    limit: int = 100,
    entity_type: Optional[str] = None,
    entity_id: Optional[int] = None,
    is_pinned: Optional[bool] = None,
    is_internal: Optional[bool] = None,
    created_by: Optional[int] = None,
    include_deleted: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all notes with optional filtering"""
    query = db.query(Note)

    # Filters
    if entity_type is not None:
        query = query.filter(Note.entity_type == entity_type)

    if entity_id is not None:
        query = query.filter(Note.entity_id == entity_id)

    if is_pinned is not None:
        query = query.filter(Note.is_pinned == is_pinned)

    if is_internal is not None:
        query = query.filter(Note.is_internal == is_internal)

    if created_by is not None:
        query = query.filter(Note.created_by == created_by)

    if not include_deleted:
        query = query.filter(Note.is_deleted == False)

    notes = query.order_by(
        Note.is_pinned.desc(),
        Note.created_at.desc()
    ).offset(skip).limit(limit).all()

    return notes


@router.get(
    "/entity/{entity_type}/{entity_id}",
    response_model=List[NoteWithAuthor],
    dependencies=[Depends(require_permissions("notes", PermissionType.READ))]
)
async def get_notes_by_entity(
    entity_type: str,
    entity_id: int,
    include_replies: bool = True,
    include_internal: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all notes for a specific entity"""

    query = db.query(Note).filter(
        Note.entity_type == entity_type,
        Note.entity_id == entity_id,
        Note.is_deleted == False
    )

    # Only get top-level notes (not replies)
    if include_replies:
        query = query.filter(Note.parent_note_id == None)

    # Filter internal notes based on permissions
    # TODO: Add proper permission check for internal notes
    if not include_internal:
        query = query.filter(Note.is_internal == False)

    notes = query.order_by(
        Note.is_pinned.desc(),
        Note.created_at.desc()
    ).all()

    # Enrich with author info and counts
    result = []
    for note in notes:
        note_dict = NoteWithAuthor.from_orm(note).dict()

        # Add author name if available
        if note.author:
            note_dict['author_name'] = note.author.client_id
            note_dict['author_email'] = note.author.email

        # Add counts
        note_dict['replies_count'] = note.replies_count
        note_dict['reaction_count'] = note.reaction_count

        result.append(NoteWithAuthor(**note_dict))

    return result


@router.get(
    "/{note_id}",
    response_model=NoteResponse,
    dependencies=[Depends(require_permissions("notes", PermissionType.READ))]
)
async def get_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get note by ID"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    if note.is_deleted:
        raise HTTPException(status_code=404, detail="Note has been deleted")

    return note


@router.get(
    "/{note_id}/thread",
    response_model=NoteThread,
    dependencies=[Depends(require_permissions("notes", PermissionType.READ))]
)
async def get_note_thread(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get note with all replies (thread view)"""
    note = db.query(Note).filter(
        Note.id == note_id,
        Note.is_deleted == False
    ).first()

    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    # Build thread with replies
    note_dict = NoteWithAuthor.from_orm(note).dict()

    if note.author:
        note_dict['author_name'] = note.author.client_id
        note_dict['author_email'] = note.author.email

    note_dict['replies_count'] = note.replies_count
    note_dict['reaction_count'] = note.reaction_count

    # Get all non-deleted replies
    replies = []
    if hasattr(note, 'replies'):
        for reply in note.replies:
            if not reply.is_deleted:
                reply_dict = NoteWithAuthor.from_orm(reply).dict()
                if reply.author:
                    reply_dict['author_name'] = reply.author.client_id
                    reply_dict['author_email'] = reply.author.email
                replies.append(NoteWithAuthor(**reply_dict))

    note_dict['replies'] = replies

    return NoteThread(**note_dict)


@router.post(
    "/",
    response_model=NoteResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permissions("notes", PermissionType.WRITE))]
)
async def create_note(
    note_data: NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new note"""

    # Prepare note data
    note_dict = note_data.model_dump()

    # Add creator
    note_dict['created_by'] = current_user.id

    # Extract mentions from content
    note = Note(**note_dict)

    # TODO: Implement mention extraction
    # mentioned_users = note.extract_mentions()
    # note.mentions = mentioned_users

    db.add(note)
    db.commit()
    db.refresh(note)

    # Invalidate cache
    invalidate_cache("notes:list:*")
    invalidate_cache(f"notes:entity:*entity_type={note_dict['entity_type']}*entity_id={note_dict['entity_id']}*")

    return note


@router.put(
    "/{note_id}",
    response_model=NoteResponse,
    dependencies=[Depends(require_permissions("notes", PermissionType.WRITE))]
)
async def update_note(
    note_id: int,
    note_data: NoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a note (only by creator or admin)"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    if note.is_deleted:
        raise HTTPException(status_code=400, detail="Cannot update deleted note")

    # Check if user is the creator
    # TODO: Add admin check
    if note.created_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own notes"
        )

    update_data = note_data.model_dump(exclude_unset=True)

    # Apply updates
    for field, value in update_data.items():
        setattr(note, field, value)

    # Mark as edited
    note.is_edited = True
    from datetime import datetime
    note.edited_at = datetime.utcnow()

    db.commit()
    db.refresh(note)

    # Invalidate cache
    invalidate_cache("notes:list:*")
    invalidate_cache(f"notes:detail:*note_id={note_id}*")
    invalidate_cache(f"notes:entity:*entity_type={note.entity_type}*entity_id={note.entity_id}*")

    return note


@router.delete(
    "/{note_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_permissions("notes", PermissionType.WRITE))]
)
async def delete_note(
    note_id: int,
    hard_delete: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a note (soft delete by default)"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    # Check if user is the creator or admin
    # TODO: Add admin check
    if note.created_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only delete your own notes"
        )

    if hard_delete:
        db.delete(note)
        db.commit()
    else:
        # Soft delete
        note.soft_delete(current_user.id)
        db.commit()

    # Invalidate cache
    invalidate_cache("notes:list:*")
    invalidate_cache(f"notes:detail:*note_id={note_id}*")
    invalidate_cache(f"notes:entity:*entity_type={note.entity_type}*entity_id={note.entity_id}*")

    return None


@router.post(
    "/{note_id}/restore",
    response_model=NoteResponse,
    dependencies=[Depends(require_permissions("notes", PermissionType.WRITE))]
)
async def restore_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Restore a soft-deleted note"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    if not note.is_deleted:
        raise HTTPException(status_code=400, detail="Note is not deleted")

    # Check if user is the creator or admin
    if note.created_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only restore your own notes"
        )

    note.restore()
    db.commit()
    db.refresh(note)

    return note


@router.post(
    "/{note_id}/pin",
    response_model=NoteResponse,
    dependencies=[Depends(require_permissions("notes", PermissionType.WRITE))]
)
async def pin_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Pin a note to the top"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    note.is_pinned = True
    db.commit()
    db.refresh(note)

    return note


@router.post(
    "/{note_id}/unpin",
    response_model=NoteResponse,
    dependencies=[Depends(require_permissions("notes", PermissionType.WRITE))]
)
async def unpin_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Unpin a note"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    note.is_pinned = False
    db.commit()
    db.refresh(note)

    return note


@router.post(
    "/{note_id}/reactions",
    response_model=NoteResponse,
    dependencies=[Depends(require_permissions("notes", PermissionType.READ))]
)
async def add_reaction(
    note_id: int,
    reaction: NoteReaction,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Add a reaction to a note"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    note.add_reaction(reaction.reaction_type, current_user.id)
    db.commit()
    db.refresh(note)

    return note


@router.delete(
    "/{note_id}/reactions/{reaction_type}",
    response_model=NoteResponse,
    dependencies=[Depends(require_permissions("notes", PermissionType.READ))]
)
async def remove_reaction(
    note_id: int,
    reaction_type: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Remove a reaction from a note"""
    note = db.query(Note).filter(Note.id == note_id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    note.remove_reaction(reaction_type, current_user.id)
    db.commit()
    db.refresh(note)

    return note
