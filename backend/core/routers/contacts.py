# backend/core/routers/contacts.py
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.core.services.auth import get_current_user, require_permissions
from backend.core.db import get_db
from backend.core.models.auth import User, PermissionType
from backend.core.models.contact import ContactPerson, ContactRole
from backend.core.models.company import Company
from backend.core.schemas.contact import (
    ContactPersonCreate,
    ContactPersonUpdate,
    ContactPersonResponse,
    ContactPersonListItem,
    ContactPersonWithCompany
)
from backend.core.middleware.cache import cache, invalidate_cache

router = APIRouter()


# =====================================================
# CONTACT PERSON ENDPOINTS
# =====================================================

@router.get(
    "/",
    response_model=List[ContactPersonListItem],
    dependencies=[Depends(require_permissions("contacts", PermissionType.READ))]
)
@cache(ttl=300, prefix="contacts:list")
async def list_contacts(
    skip: int = 0,
    limit: int = 100,
    company_id: Optional[int] = None,
    is_primary: Optional[bool] = None,
    is_decision_maker: Optional[bool] = None,
    role: Optional[ContactRole] = None,
    is_active: Optional[bool] = True,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all contact persons with optional filtering"""
    query = db.query(ContactPerson)

    # Filters
    if company_id is not None:
        query = query.filter(ContactPerson.company_id == company_id)

    if is_primary is not None:
        query = query.filter(ContactPerson.is_primary == is_primary)

    if is_decision_maker is not None:
        query = query.filter(ContactPerson.is_decision_maker == is_decision_maker)

    if role is not None:
        query = query.filter(ContactPerson.role == role)

    if is_active is not None:
        query = query.filter(ContactPerson.is_active == is_active)

    # Search by name or email
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            (ContactPerson.first_name.ilike(search_filter)) |
            (ContactPerson.last_name.ilike(search_filter)) |
            (ContactPerson.email.ilike(search_filter))
        )

    contacts = query.order_by(
        ContactPerson.is_primary.desc(),
        ContactPerson.created_at.desc()
    ).offset(skip).limit(limit).all()

    return contacts


@router.get(
    "/{contact_id}",
    response_model=ContactPersonResponse,
    dependencies=[Depends(require_permissions("contacts", PermissionType.READ))]
)
@cache(ttl=300, prefix="contacts:detail")
async def get_contact(
    contact_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get contact person by ID"""
    contact = db.query(ContactPerson).filter(ContactPerson.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact person not found")

    return contact


@router.post(
    "/",
    response_model=ContactPersonResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permissions("contacts", PermissionType.WRITE))]
)
async def create_contact(
    contact_data: ContactPersonCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new contact person"""

    # Verify company exists
    company = db.query(Company).filter(Company.id == contact_data.company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    # Prepare contact data
    contact_dict = contact_data.model_dump()

    # Auto-generate full_name if not provided
    if not contact_dict.get('full_name'):
        contact_dict['full_name'] = f"{contact_dict['first_name']} {contact_dict['last_name']}"

    # Add creator
    contact_dict['created_by'] = current_user.id

    # If this is set as primary, unset others
    if contact_dict.get('is_primary'):
        db.query(ContactPerson).filter(
            ContactPerson.company_id == contact_data.company_id
        ).update({"is_primary": False})

    contact = ContactPerson(**contact_dict)
    db.add(contact)
    db.commit()
    db.refresh(contact)

    # Invalidate cache
    invalidate_cache("contacts:list:*")
    invalidate_cache(f"contacts:primary:*company_id={contact_data.company_id}*")
    invalidate_cache(f"contacts:decision-makers:*company_id={contact_data.company_id}*")

    return contact


@router.put(
    "/{contact_id}",
    response_model=ContactPersonResponse,
    dependencies=[Depends(require_permissions("contacts", PermissionType.WRITE))]
)
async def update_contact(
    contact_id: int,
    contact_data: ContactPersonUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a contact person"""
    contact = db.query(ContactPerson).filter(ContactPerson.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact person not found")

    update_data = contact_data.model_dump(exclude_unset=True)

    # If changing company, verify it exists
    if 'company_id' in update_data:
        company = db.query(Company).filter(Company.id == update_data['company_id']).first()
        if not company:
            raise HTTPException(status_code=404, detail="Company not found")

    # If setting as primary, unset others in the same company
    if update_data.get('is_primary'):
        db.query(ContactPerson).filter(
            ContactPerson.company_id == contact.company_id,
            ContactPerson.id != contact_id
        ).update({"is_primary": False})

    # Update full_name if first_name or last_name changed
    if 'first_name' in update_data or 'last_name' in update_data:
        first_name = update_data.get('first_name', contact.first_name)
        last_name = update_data.get('last_name', contact.last_name)
        update_data['full_name'] = f"{first_name} {last_name}"

    # Apply updates
    for field, value in update_data.items():
        setattr(contact, field, value)

    db.commit()
    db.refresh(contact)

    # Invalidate cache
    invalidate_cache("contacts:list:*")
    invalidate_cache(f"contacts:detail:*contact_id={contact_id}*")
    invalidate_cache(f"contacts:primary:*company_id={contact.company_id}*")
    invalidate_cache(f"contacts:decision-makers:*company_id={contact.company_id}*")

    return contact


@router.delete(
    "/{contact_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_permissions("contacts", PermissionType.WRITE))]
)
async def delete_contact(
    contact_id: int,
    soft_delete: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a contact person (soft delete by default)"""
    contact = db.query(ContactPerson).filter(ContactPerson.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact person not found")

    if soft_delete:
        contact.is_active = False
        db.commit()
    else:
        db.delete(contact)
        db.commit()

    # Invalidate cache
    invalidate_cache("contacts:list:*")
    invalidate_cache(f"contacts:detail:*contact_id={contact_id}*")
    invalidate_cache(f"contacts:primary:*company_id={contact.company_id}*")
    invalidate_cache(f"contacts:decision-makers:*company_id={contact.company_id}*")

    return None


@router.post(
    "/{contact_id}/set-primary",
    response_model=ContactPersonResponse,
    dependencies=[Depends(require_permissions("contacts", PermissionType.WRITE))]
)
async def set_as_primary(
    contact_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Set this contact as the primary contact for their company"""
    contact = db.query(ContactPerson).filter(ContactPerson.id == contact_id).first()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact person not found")

    # Use the model method
    contact.set_as_primary(db)
    db.commit()
    db.refresh(contact)

    # Invalidate cache
    invalidate_cache("contacts:list:*")
    invalidate_cache(f"contacts:detail:*contact_id={contact_id}*")
    invalidate_cache(f"contacts:primary:*company_id={contact.company_id}*")

    return contact


@router.get(
    "/company/{company_id}/primary",
    response_model=Optional[ContactPersonResponse],
    dependencies=[Depends(require_permissions("contacts", PermissionType.READ))]
)
@cache(ttl=300, prefix="contacts:primary")
async def get_primary_contact(
    company_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get the primary contact for a company"""
    contact = db.query(ContactPerson).filter(
        ContactPerson.company_id == company_id,
        ContactPerson.is_primary == True,
        ContactPerson.is_active == True
    ).first()

    return contact


@router.get(
    "/company/{company_id}/decision-makers",
    response_model=List[ContactPersonListItem],
    dependencies=[Depends(require_permissions("contacts", PermissionType.READ))]
)
@cache(ttl=300, prefix="contacts:decision-makers")
async def get_decision_makers(
    company_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all decision makers for a company"""
    contacts = db.query(ContactPerson).filter(
        ContactPerson.company_id == company_id,
        ContactPerson.is_decision_maker == True,
        ContactPerson.is_active == True
    ).order_by(ContactPerson.is_primary.desc()).all()

    return contacts
