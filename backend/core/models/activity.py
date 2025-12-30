# backend/core/models/activity.py
from datetime import datetime
from enum import Enum as PyEnum
from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime,
    ForeignKey, Text, Enum, Index, JSON
)
from sqlalchemy.orm import relationship

from .base import Base


class ActivityType(str, PyEnum):
    """Typ aktivity"""
    CALL = "call"                    # 📞 Telefonní hovor
    EMAIL = "email"                  # ✉️ Email
    MEETING = "meeting"              # 🤝 Schůzka
    TASK = "task"                    # ✅ Úkol
    NOTE = "note"                    # 📝 Poznámka
    DEMO = "demo"                    # 🖥️ Demo/Prezentace
    LUNCH = "lunch"                  # 🍽️ Oběd
    DEADLINE = "deadline"            # ⏰ Deadline


class ActivityStatus(str, PyEnum):
    """Status aktivity"""
    PLANNED = "planned"              # Naplánováno
    IN_PROGRESS = "in_progress"      # Probíhá
    COMPLETED = "completed"          # Dokončeno
    CANCELLED = "cancelled"          # Zrušeno
    OVERDUE = "overdue"              # Po termínu


class ActivityPriority(str, PyEnum):
    """Priorita aktivity"""
    LOW = "low"                      # Nízká
    NORMAL = "normal"                # Normální
    HIGH = "high"                    # Vysoká
    URGENT = "urgent"                # Urgentní


class Activity(Base):
    """
    Aktivity - sledování všech interakcí s leads, deals, companies, contacts.

    Podporuje:
    - Telefonní hovory
    - Emaily
    - Schůzky
    - Úkoly
    - Poznámky
    - Dema/Prezentace
    """
    __tablename__ = "activities"

    id = Column(Integer, primary_key=True, autoincrement=True)

    # =====================================================
    # TYP A STATUS
    # =====================================================
    activity_type = Column(Enum(ActivityType), nullable=False, index=True)
    status = Column(Enum(ActivityStatus), default=ActivityStatus.PLANNED, nullable=False, index=True)
    priority = Column(Enum(ActivityPriority), default=ActivityPriority.NORMAL, nullable=False)

    # =====================================================
    # ZÁKLADNÍ ÚDAJE
    # =====================================================
    title = Column(String(255), nullable=False, index=True)
    description = Column(Text)

    # =====================================================
    # POLYMORPHIC ENTITY (k čemu se aktivita vztahuje)
    # =====================================================
    entity_type = Column(String(50), nullable=True, index=True)
    """
    Typ entity, ke které je aktivita přiřazena:
    - "lead"
    - "deal"
    - "company"
    - "invoice"
    - None (pro obecné úkoly)
    """

    entity_id = Column(Integer, nullable=True, index=True)
    """ID entity (lead_id, deal_id, company_id, atd.)"""

    # Contact Person (konkrétní osoba, se kterou komunikujeme) - kept separate
    # This is WHO we're talking to, not WHAT it's about
    contact_id = Column(Integer, ForeignKey("contact_persons.id", ondelete="SET NULL"), nullable=True, index=True)

    # =====================================================
    # ČAS A DURATION
    # =====================================================
    scheduled_at = Column(DateTime, nullable=True, index=True)  # Kdy je naplánováno
    started_at = Column(DateTime, nullable=True)  # Kdy začalo
    completed_at = Column(DateTime, nullable=True, index=True)  # Kdy skončilo
    due_date = Column(DateTime, nullable=True, index=True)  # Termín (pro úkoly)

    duration_minutes = Column(Integer, nullable=True)  # Délka v minutách

    # =====================================================
    # VÝSLEDEK/OUTCOME
    # =====================================================
    outcome = Column(Text)  # Výsledek aktivity (co se dohodlo, co bylo řečeno)
    next_action = Column(String(255))  # Co je další krok?
    next_action_date = Column(DateTime, nullable=True)  # Kdy má být další akce

    # =====================================================
    # EMAIL SPECIFICS (pokud activity_type == EMAIL)
    # =====================================================
    email_subject = Column(String(255))
    email_to = Column(String(255))
    email_from = Column(String(255))
    email_cc = Column(Text)  # Comma-separated
    email_opened_at = Column(DateTime, nullable=True)  # Kdy byl email otevřen
    email_clicked_at = Column(DateTime, nullable=True)  # Kdy byl link v emailu kliknut

    # =====================================================
    # MEETING SPECIFICS (pokud activity_type == MEETING)
    # =====================================================
    meeting_location = Column(String(255))  # Místo schůzky nebo URL (pro online)
    meeting_url = Column(String(500))  # Google Meet, Zoom, Teams link

    # =====================================================
    # CALL SPECIFICS (pokud activity_type == CALL)
    # =====================================================
    call_phone_number = Column(String(50))
    call_direction = Column(String(20))  # inbound, outbound
    call_duration_seconds = Column(Integer)

    # =====================================================
    # PARTICIPANTS
    # =====================================================
    participants = Column(JSON, default=list)  # List of user IDs who participated

    # =====================================================
    # REMINDER
    # =====================================================
    reminder_at = Column(DateTime, nullable=True, index=True)  # Kdy připomenout
    reminder_sent = Column(Boolean, default=False)  # Byla připomínka odeslána?

    # =====================================================
    # PŘIŘAZENÍ
    # =====================================================
    assigned_to = Column(
        String(100),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )  # Komu je aktivita přiřazena

    # =====================================================
    # METADATA
    # =====================================================
    tags = Column(JSON, default=list)
    custom_fields = Column(JSON, default=dict)

    # =====================================================
    # AUTOMATION
    # =====================================================
    is_automated = Column(Boolean, default=False)  # Byla vytvořena automaticky?
    automation_source = Column(String(100))  # email_integration, calendar_sync, webhook, ...

    # =====================================================
    # AUDIT
    # =====================================================
    is_active = Column(Boolean, default=True, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    created_by = Column(String(100), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    __table_args__ = (
        Index('idx_activity_type_status', 'activity_type', 'status'),
        Index('idx_activity_entity', 'entity_type', 'entity_id'),
        Index('idx_activity_contact', 'contact_id'),
        Index('idx_activity_assigned', 'assigned_to', 'status'),
        Index('idx_activity_scheduled', 'scheduled_at', 'status'),
        Index('idx_activity_due', 'due_date', 'status'),
    )

    # =====================================================
    # RELATIONSHIPS
    # =====================================================
    # Note: Polymorphic relationships (entity_type/entity_id) don't use SQLAlchemy relationship()
    # Access via manual queries or hybrid properties

    contact = relationship("ContactPerson", back_populates="activities", foreign_keys=[contact_id])
    assignee = relationship("User", foreign_keys=[assigned_to])
    creator = relationship("User", foreign_keys=[created_by])

    def __repr__(self):
        return f"<Activity(id={self.id}, type={self.activity_type}, title='{self.title}')>"

    def __str__(self):
        return f"{self.activity_type.value}: {self.title}"

    @property
    def display_name(self):
        """Zobrazovací jméno s ikonou podle typu"""
        type_icon = {
            ActivityType.CALL: "📞",
            ActivityType.EMAIL: "✉️",
            ActivityType.MEETING: "🤝",
            ActivityType.TASK: "✅",
            ActivityType.NOTE: "📝",
            ActivityType.DEMO: "🖥️",
            ActivityType.LUNCH: "🍽️",
            ActivityType.DEADLINE: "⏰",
        }.get(self.activity_type, "📋")
        return f"{type_icon} {self.title}"

    @property
    def is_overdue(self):
        """Je aktivita po termínu?"""
        if self.status in [ActivityStatus.COMPLETED, ActivityStatus.CANCELLED]:
            return False

        check_date = self.due_date or self.scheduled_at
        if not check_date:
            return False

        return datetime.utcnow() > check_date

    def get_entity(self, db_session):
        """
        Získá entitu, ke které je aktivita navázána.

        Args:
            db_session: SQLAlchemy session

        Returns:
            Entity object (Lead, Deal, Company, etc.) or None
        """
        if not self.entity_type or not self.entity_id:
            return None

        # Import here to avoid circular imports
        entity_map = {
            "lead": ("Lead", "leads"),
            "deal": ("Deal", "deals"),
            "company": ("Company", "companies"),
            "invoice": ("Invoice", "invoices"),
        }

        if self.entity_type not in entity_map:
            return None

        model_name, table_name = entity_map[self.entity_type]

        # Dynamically get the model class
        from backend.core.models.lead import Lead
        from backend.core.models.deal import Deal
        from backend.core.models.company import Company
        from backend.core.models.invocie import Invoice

        model_class = {
            "lead": Lead,
            "deal": Deal,
            "company": Company,
            "invoice": Invoice,
        }.get(self.entity_type)

        if model_class:
            return db_session.query(model_class).filter_by(id=self.entity_id).first()

        return None

    def mark_completed(self, outcome: str = None):
        """Označí aktivitu jako dokončenou"""
        self.status = ActivityStatus.COMPLETED
        self.completed_at = datetime.utcnow()
        if outcome:
            self.outcome = outcome

    def mark_cancelled(self):
        """Označí aktivitu jako zrušenou"""
        self.status = ActivityStatus.CANCELLED
        self.completed_at = datetime.utcnow()

    def update_status_by_schedule(self):
        """Automaticky aktualizuje status podle scheduled_at a due_date"""
        if self.status in [ActivityStatus.COMPLETED, ActivityStatus.CANCELLED]:
            return

        now = datetime.utcnow()

        # Pokud je po termínu
        check_date = self.due_date or self.scheduled_at
        if check_date and now > check_date:
            self.status = ActivityStatus.OVERDUE
