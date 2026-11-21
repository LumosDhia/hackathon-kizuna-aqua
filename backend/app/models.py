import re
from datetime import date, datetime, timezone

from sqlalchemy import JSON, Boolean, Date, DateTime, UniqueConstraint, Float, ForeignKey, Integer, String, false
from sqlalchemy.orm import Mapped, declared_attr, mapped_column, relationship, selectinload

from .db import Base


def now() -> datetime:
    return datetime.now(timezone.utc)


class Attribution:
    created_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    created_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), default=now)
    created_by_role: Mapped[str | None] = mapped_column(String(20))
    updated_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    updated_by_role: Mapped[str | None] = mapped_column(String(20))
    _legacy_actor = ""

    @declared_attr
    def created_by(cls) -> Mapped["User | None"]:
        return relationship("User", foreign_keys=[cls.created_by_id])

    @declared_attr
    def last_editor(cls) -> Mapped["User | None"]:
        return relationship("User", foreign_keys=[cls.updated_by_id])

    @property
    def entered_by(self) -> dict[str, str | None] | None:
        actor = self.created_by
        if self.created_by_id is None and self._legacy_actor:
            actor = getattr(self, self._legacy_actor)
        if self.created_by_role is None and actor is not None:
            from .farm_access import FIXTURE_ACCOUNTS
            if actor.email in FIXTURE_ACCOUNTS:
                return None
        return actor_out(actor, self.created_at, self.created_by_role)

    @property
    def updated_by(self) -> dict[str, str | None] | None:
        if (self.created_by_id, self.created_at, self.created_by_role) == (
            self.updated_by_id, self.updated_at, self.updated_by_role,
        ):
            return None
        return actor_out(self.last_editor, self.updated_at, self.updated_by_role)

    def record_edit(self, user: "User", role: str, *, at: datetime | None = None) -> None:
        self.last_editor = user
        self.updated_by_role = role
        self.updated_at = at if at is not None else now()


def actor_out(user: "User | None", at: datetime | None, role: str | None) -> dict[str, str | None] | None:
    if user is None or at is None:
        return None
    timestamp = (at if at.tzinfo else at.replace(tzinfo=timezone.utc)).astimezone(timezone.utc)
    return {"name": user.name or "Unnamed user", "at": timestamp.isoformat().replace("+00:00", "Z"), "role": role}


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(200), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120), default="")
    password_hash: Mapped[str] = mapped_column(String(300))
    role: Mapped[str] = mapped_column(String(20), default="user")      # admin | user
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    account_type: Mapped[str] = mapped_column(String(10), default="farmer")        # farmer | worker
    photo: Mapped[str | None] = mapped_column(String(120), nullable=True)   # file name in uploads/people, never a path
    memberships: Mapped[list["FarmMember"]] = relationship(back_populates="user", cascade="all, delete-orphan", foreign_keys="FarmMember.user_id")


class FarmMember(Attribution, Base):
    __tablename__ = "farm_members"
    __table_args__ = (UniqueConstraint("user_id", "farm_id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    farm_id: Mapped[int] = mapped_column(ForeignKey("farms.id"), index=True)
    role: Mapped[str] = mapped_column(String(20), default="viewer")    # viewer | technician | manager | owner
    user: Mapped["User"] = relationship(back_populates="memberships", foreign_keys=[user_id])


class Livestock(Attribution, Base):
    __tablename__ = "livestock"
    __table_args__ = (UniqueConstraint("farm_id", "species", "place"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    farm_id: Mapped[int] = mapped_column(ForeignKey("farms.id"), index=True)
    species: Mapped[str] = mapped_column(String(20))
    count: Mapped[int] = mapped_column(Integer, default=0)
    place: Mapped[str] = mapped_column(String(60), default="")                      # barn, pasture, pen: animals of one species are grouped by it
    # where the farmer drew this herd's pen on their drawing (fractions 0..1 of the drawing); null when not drawn
    box_x: Mapped[float | None] = mapped_column(Float, nullable=True)
    box_y: Mapped[float | None] = mapped_column(Float, nullable=True)
    box_w: Mapped[float | None] = mapped_column(Float, nullable=True)
    box_h: Mapped[float | None] = mapped_column(Float, nullable=True)


