# backend/core/models/contact.py
from datetime import datetime
from enum import Enum as PyEnum
from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime,
    ForeignKey, Text, Enum, Index, JSON
)
from sqlalchemy.orm import relationship

from .base import Base


class ContactRole(str, PyEnum):
    """Role kontaktní osoby ve firmě"""
    DECISION_MAKER = "decision_maker"      # Rozhodovací pravomoc
    TECHNICAL_CONTACT = "technical"        # Technický kontakt
    FINANCIAL_CONTACT = "financial"        # Finanční kontakt
    BILLING_CONTACT = "billing"            # Fakturační kontakt
    PRIMARY_CONTACT = "primary"            # Hlavní kontakt
    SECONDARY_CONTACT = "secondary"        # Sekundární kontakt
    OTHER = "other"                        # Jiné


class ContactPerson(Base):
    """
    Kontaktní osoby ve firmách.

    Jedna společnost (Company) může mít více kontaktních osob.
    Používá se pro trackování komunikace s konkrétními lidmi.
    """
    __tablename__ = "contact_persons"

    id = Column(Integer, primary_key=True, autoincrement=True)

    # =====================================================
    # VAZBA NA SPOLEČNOST
    # =====================================================
    company_id = Column(
        Integer,
        ForeignKey("companies.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    # =====================================================
    # OSOBNÍ ÚDAJE
    # =====================================================
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    full_name = Column(String(255))  # Auto-computed: first_name + last_name

    # Pozice ve firmě
    position = Column(String(255))  # např. "CEO", "CTO", "Procurement Manager"
    department = Column(String(100))  # Oddělení

    # =====================================================
    # KONTAKTNÍ ÚDAJE
    # =====================================================
    email = Column(String(255), index=True)
    phone = Column(String(50))
    mobile = Column(String(50))

    # Sociální sítě
    linkedin_url = Column(String(255))

    # =====================================================
    # ROLE A DŮLEŽITOST
    # =====================================================
    role = Column(Enum(ContactRole), default=ContactRole.OTHER, nullable=False)
    is_primary = Column(Boolean, default=False, index=True)  # Hlavní kontakt pro společnost
    is_decision_maker = Column(Boolean, default=False)  # Má rozhodovací pravomoc?

    # =====================================================
    # PREFERENCE
    # =====================================================
    preferred_contact_method = Column(String(50))  # email, phone, mobile, linkedin
    language = Column(String(10), default="cs")  # cs, en, de, ...
    timezone = Column(String(50))  # Europe/Prague, ...

    # =====================================================
    # POZNÁMKY
    # =====================================================
    notes = Column(Text)  # Poznámky o osobě
    tags = Column(JSON, default=list)  # Štítky
    custom_fields = Column(JSON, default=dict)  # Vlastní pole

    # =====================================================
    # STATUS
    # =====================================================
    is_active = Column(Boolean, default=True, nullable=False, index=True)

    # =====================================================
    # METADATA
    # =====================================================
    # Birthday for relationship building
    date_of_birth = Column(DateTime, nullable=True)

    # =====================================================
    # AUDIT
    # =====================================================
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    created_by = Column(String(100), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    __table_args__ = (
        Index('idx_contact_company', 'company_id'),
        Index('idx_contact_email', 'email'),
        Index('idx_contact_name', 'first_name', 'last_name'),
        Index('idx_contact_primary', 'company_id', 'is_primary'),
    )

    # =====================================================
    # RELATIONSHIPS
    # =====================================================
    company = relationship("Company", backref="contacts", foreign_keys=[company_id])
    creator = relationship("User", foreign_keys=[created_by])

    # Activities with this contact
    activities = relationship("Activity", back_populates="contact", foreign_keys="Activity.contact_id")

    def __repr__(self):
        return f"<ContactPerson(id={self.id}, name='{self.full_name}', company_id={self.company_id})>"

    def __str__(self):
        return self.full_name or f"{self.first_name} {self.last_name}"

    @property
    def display_name(self):
        """Zobrazovací jméno s pozicí"""
        name = self.full_name or f"{self.first_name} {self.last_name}"
        if self.position:
            return f"{name} ({self.position})"
        return name

    @property
    def display_name_with_company(self):
        """Zobrazovací jméno včetně firmy"""
        name = self.display_name
        if self.company:
            return f"{name} - {self.company.name}"
        return name

    def set_as_primary(self, db_session):
        """
        Nastaví tento kontakt jako primární a zruší primary u ostatních v této společnosti.

        Args:
            db_session: SQLAlchemy session
        """
        # Zruš primary u všech ostatních kontaktů této společnosti
        db_session.query(ContactPerson).filter(
            ContactPerson.company_id == self.company_id,
            ContactPerson.id != self.id
        ).update({"is_primary": False})

        # Nastav tento jako primary
        self.is_primary = True
