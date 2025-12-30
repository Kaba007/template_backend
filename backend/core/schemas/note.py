# backend/core/schemas/note.py
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# ============ Note Schemas ============

class NoteBase(BaseModel):
    """Base schema for Note"""
    entity_type: str = Field(..., min_length=1, max_length=50)
    entity_id: int
    content: str = Field(..., min_length=1)
    content_html: Optional[str] = None
    is_pinned: bool = False
    is_internal: bool = False
    mentions: List[int] = []
    attachments: List[Dict[str, Any]] = []
    tags: List[str] = []
    parent_note_id: Optional[int] = None


class NoteCreate(NoteBase):
    """Schema for creating a new note"""
    pass


class NoteUpdate(BaseModel):
    """Schema for updating a note"""
    content: Optional[str] = None
    content_html: Optional[str] = None
    is_pinned: Optional[bool] = None
    is_internal: Optional[bool] = None
    mentions: Optional[List[int]] = None
    attachments: Optional[List[Dict[str, Any]]] = None
    tags: Optional[List[str]] = None


class NoteResponse(NoteBase):
    """Schema for note response"""
    id: int
    reactions: Dict[str, List[int]] = {}
    is_edited: bool = False
    edited_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    created_by: int
    is_deleted: bool = False
    deleted_at: Optional[datetime] = None
    deleted_by: Optional[int] = None

    class Config:
        from_attributes = True


class NoteListItem(BaseModel):
    """Simplified schema for listing notes"""
    id: int
    entity_type: str
    entity_id: int
    content: str
    is_pinned: bool
    is_internal: bool
    created_at: datetime
    created_by: int
    is_deleted: bool
    parent_note_id: Optional[int] = None

    class Config:
        from_attributes = True


class NoteWithAuthor(NoteResponse):
    """Note with author details"""
    author_name: Optional[str] = None
    author_email: Optional[str] = None
    replies_count: int = 0
    reaction_count: int = 0

    class Config:
        from_attributes = True


class NoteReaction(BaseModel):
    """Schema for adding/removing reaction"""
    reaction_type: str = Field(..., min_length=1, max_length=20)


class NoteThread(NoteWithAuthor):
    """Note with all replies (thread view)"""
    replies: List['NoteWithAuthor'] = []

    class Config:
        from_attributes = True
