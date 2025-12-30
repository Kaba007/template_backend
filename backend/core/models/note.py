# backend/core/models/note.py
from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime,
    ForeignKey, Text, Index, JSON
)
from sqlalchemy.orm import relationship

from .base import Base


class Note(Base):
    """
    Poznámky/Komentáře ke kterékoli entitě v systému.

    Polymorphic - může být připojen k Lead, Deal, Company, Contact, Invoice, atd.
    Podporuje @mentions uživatelů.
    """
    __tablename__ = "notes"

    id = Column(Integer, primary_key=True, autoincrement=True)

    # =====================================================
    # POLYMORPHIC ENTITY (co je komentováno)
    # =====================================================
    entity_type = Column(String(50), nullable=False, index=True)
    """
    Typ entity, ke které je poznámka přiřazena:
    - "lead"
    - "deal"
    - "company"
    - "contact"
    - "invoice"
    - "activity"
    - "product"
    """

    entity_id = Column(Integer, nullable=False, index=True)
    """ID entity (lead_id, deal_id, company_id, atd.)"""

    # =====================================================
    # OBSAH
    # =====================================================
    content = Column(Text, nullable=False)  # Text poznámky (podporuje Markdown)
    content_html = Column(Text)  # Rendered HTML (pro rychlejší zobrazení)

    # =====================================================
    # TYP POZNÁMKY
    # =====================================================
    is_pinned = Column(Boolean, default=False, index=True)  # Připnutá poznámka (zobrazí se nahoře)
    is_internal = Column(Boolean, default=False)  # Interní poznámka (neviditelná pro zákazníka)

    # =====================================================
    # MENTIONS (@username)
    # =====================================================
    mentions = Column(JSON, default=list)
    """
    Seznam user_id, kteří byli @zmíněni v poznámce.
    Automaticky se vyextrahuje z content.
    Formát: [123, 456, 789]
    """

    # =====================================================
    # ATTACHMENTS
    # =====================================================
    attachments = Column(JSON, default=list)
    """
    Seznam příloh k poznámce.
    Formát: [
        {"file_name": "document.pdf", "file_path": "/uploads/...", "size": 12345},
        ...
    ]
    """

    # =====================================================
    # REACTIONS/LIKES (optional pro budoucnost)
    # =====================================================
    reactions = Column(JSON, default=dict)
    """
    Reakce na poznámku.
    Formát: {
        "like": [user_id1, user_id2],
        "heart": [user_id3],
        ...
    }
    """

    # =====================================================
    # THREADING (odpovědi na poznámky)
    # =====================================================
    parent_note_id = Column(
        Integer,
        ForeignKey("notes.id", ondelete="CASCADE"),
        nullable=True,
        index=True
    )  # Pokud je toto odpověď na jinou poznámku

    # =====================================================
    # METADATA
    # =====================================================
    tags = Column(JSON, default=list)  # Štítky pro kategorizaci poznámek

    # =====================================================
    # EDIT TRACKING
    # =====================================================
    is_edited = Column(Boolean, default=False)  # Byla poznámka upravena?
    edited_at = Column(DateTime, nullable=True)  # Kdy byla naposledy upravena

    # =====================================================
    # AUDIT
    # =====================================================
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    created_by = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=False,
        index=True
    )

    # Soft delete
    is_deleted = Column(Boolean, default=False, index=True)
    deleted_at = Column(DateTime, nullable=True)
    deleted_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    __table_args__ = (
        Index('idx_note_entity', 'entity_type', 'entity_id'),
        Index('idx_note_created', 'created_at'),
        Index('idx_note_author', 'created_by'),
        Index('idx_note_parent', 'parent_note_id'),
        Index('idx_note_pinned', 'entity_type', 'entity_id', 'is_pinned'),
    )

    # =====================================================
    # RELATIONSHIPS
    # =====================================================
    author = relationship("User", foreign_keys=[created_by], backref="notes_created")
    deleter = relationship("User", foreign_keys=[deleted_by])

    # Threading - odpovědi
    parent = relationship("Note", remote_side=[id], backref="replies")

    def __repr__(self):
        return f"<Note(id={self.id}, entity_type='{self.entity_type}', entity_id={self.entity_id})>"

    def __str__(self):
        preview = self.content[:50] + "..." if len(self.content) > 50 else self.content
        return f"Note by {self.created_by}: {preview}"

    @property
    def display_name(self):
        """Zobrazovací jméno poznámky"""
        preview = self.content[:100] + "..." if len(self.content) > 100 else self.content
        icon = "📌" if self.is_pinned else "💬"
        return f"{icon} {preview}"

    @property
    def replies_count(self):
        """Počet odpovědí na tuto poznámku"""
        if not hasattr(self, 'replies'):
            return 0
        return len([r for r in self.replies if not r.is_deleted])

    @property
    def reaction_count(self):
        """Celkový počet reakcí"""
        if not self.reactions:
            return 0
        return sum(len(users) for users in self.reactions.values())

    def soft_delete(self, user_id: int):
        """Soft delete poznámky"""
        self.is_deleted = True
        self.deleted_at = datetime.utcnow()
        self.deleted_by = user_id

    def restore(self):
        """Obnoví smazanou poznámku"""
        self.is_deleted = False
        self.deleted_at = None
        self.deleted_by = None

    def extract_mentions(self):
        """
        Extrahuje @mentions z content a uloží do mentions pole.

        Formát: @username nebo @[User Name]
        Returns: List of mentioned user IDs (pokud jsou v DB)
        """
        import re

        # Najdi všechny @mentions
        pattern = r'@(\w+)|@\[([^\]]+)\]'
        matches = re.findall(pattern, self.content or "")

        # Flatten matches
        mentioned_usernames = [m[0] or m[1] for m in matches]

        # TODO: V reálné implementaci by se zde hledaly user IDs podle usernames
        # Pro teď vrátíme jen usernames
        return mentioned_usernames

    def add_reaction(self, reaction_type: str, user_id: int):
        """
        Přidá reakci k poznámce.

        Args:
            reaction_type: Typ reakce (like, heart, thumbs_up, atd.)
            user_id: ID uživatele
        """
        if not self.reactions:
            self.reactions = {}

        if reaction_type not in self.reactions:
            self.reactions[reaction_type] = []

        if user_id not in self.reactions[reaction_type]:
            self.reactions[reaction_type].append(user_id)

    def remove_reaction(self, reaction_type: str, user_id: int):
        """
        Odebere reakci z poznámky.

        Args:
            reaction_type: Typ reakce
            user_id: ID uživatele
        """
        if not self.reactions or reaction_type not in self.reactions:
            return

        if user_id in self.reactions[reaction_type]:
            self.reactions[reaction_type].remove(user_id)

        # Pokud už není žádná reakce tohoto typu, odstraň celý klíč
        if not self.reactions[reaction_type]:
            del self.reactions[reaction_type]
