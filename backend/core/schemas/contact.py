# backend/core/schemas/contact.py
from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

from backend.core.models.contact import ContactRole


# ============ ContactPerson Schemas ============

class ContactPersonBase(BaseModel):
    """Base schema for ContactPerson"""
    company_id: int
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    full_name: Optional[str] = None
    position: Optional[str] = None
    department: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    linkedin_url: Optional[str] = None
    role: ContactRole = ContactRole.OTHER
    is_primary: bool = False
    is_decision_maker: bool = False
    preferred_contact_method: Optional[str] = None
    language: str = "cs"
    timezone: Optional[str] = None
    notes: Optional[str] = None
    tags: List[str] = []
    custom_fields: Dict[str, Any] = {}
    date_of_birth: Optional[datetime] = None


class ContactPersonCreate(ContactPersonBase):
    """Schema for creating a new contact person"""
    pass


class ContactPersonUpdate(BaseModel):
    """Schema for updating a contact person"""
    company_id: Optional[int] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: Optional[str] = None
    position: Optional[str] = None
    department: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    mobile: Optional[str] = None
    linkedin_url: Optional[str] = None
    role: Optional[ContactRole] = None
    is_primary: Optional[bool] = None
    is_decision_maker: Optional[bool] = None
    preferred_contact_method: Optional[str] = None
    language: Optional[str] = None
    timezone: Optional[str] = None
    notes: Optional[str] = None
    tags: Optional[List[str]] = None
    custom_fields: Optional[Dict[str, Any]] = None
    is_active: Optional[bool] = None
    date_of_birth: Optional[datetime] = None


class ContactPersonResponse(ContactPersonBase):
    """Schema for contact person response"""
    id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
    created_by: Optional[int] = None

    class Config:
        from_attributes = True


class ContactPersonListItem(BaseModel):
    """Simplified schema for listing contact persons"""
    id: int
    company_id: int
    first_name: str
    last_name: str
    full_name: Optional[str]
    position: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    mobile: Optional[str]
    role: ContactRole
    is_primary: bool
    is_decision_maker: bool
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ContactPersonWithCompany(ContactPersonResponse):
    """Contact person with company details"""
    company_name: Optional[str] = None

    class Config:
        from_attributes = True
