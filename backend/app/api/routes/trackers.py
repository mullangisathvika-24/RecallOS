from datetime import date, timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import enforce_rate_limit, get_owner_id, require_api_key
from app.db import get_db
from app.models import Habit, LessonActivity
from app.schemas import (
    HabitCreate,
    HabitResponse,
    HabitToggleRequest,
    LessonCreate,
    LessonResponse,
    LessonToggleRequest,
)

router = APIRouter(
    tags=["trackers"],
    dependencies=[Depends(require_api_key), Depends(enforce_rate_limit)],
)


def _effective_owner(owner_id: str | None) -> str:
    return owner_id or "default"


@router.get("/habits", response_model=list[HabitResponse], summary="List habits")
async def list_habits(
    owner_id: str | None = Depends(get_owner_id),
    db: AsyncSession = Depends(get_db),
) -> list[HabitResponse]:
    eff_owner = _effective_owner(owner_id)
    stmt = (
        select(Habit)
        .where(Habit.owner_id == eff_owner)
        .order_by(Habit.created_at.asc())
    )
    rows = (await db.execute(stmt)).scalars().all()
    return [HabitResponse.model_validate(row) for row in rows]


@router.post(
    "/habits",
    response_model=HabitResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a habit",
)
async def create_habit(
    payload: HabitCreate,
    owner_id: str | None = Depends(get_owner_id),
    db: AsyncSession = Depends(get_db),
) -> HabitResponse:
    habit = Habit(owner_id=_effective_owner(owner_id), title=payload.title)
    db.add(habit)
    await db.commit()
    await db.refresh(habit)
    return HabitResponse.model_validate(habit)


@router.post(
    "/habits/{habit_id}/toggle",
    response_model=HabitResponse,
    summary="Toggle habit completion for a local YYYY-MM-DD date",
)
async def toggle_habit(
    habit_id: UUID,
    payload: HabitToggleRequest,
    owner_id: str | None = Depends(get_owner_id),
    db: AsyncSession = Depends(get_db),
) -> HabitResponse:
    habit = await db.get(Habit, habit_id)
    eff_owner = _effective_owner(owner_id)
    if habit is None or habit.owner_id != eff_owner:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Habit not found")

    target_date = payload.local_date
    if habit.last_completed_date == target_date:
        prev_day = (date.fromisoformat(target_date) - timedelta(days=1)).isoformat()
        habit.last_completed_date = prev_day if habit.streak > 1 else None
        habit.streak = max(0, habit.streak - 1)
    else:
        habit.last_completed_date = target_date
        habit.streak = habit.streak + 1

    await db.commit()
    await db.refresh(habit)
    return HabitResponse.model_validate(habit)


@router.get("/lessons", response_model=list[LessonResponse], summary="List lesson activities")
async def list_lessons(
    owner_id: str | None = Depends(get_owner_id),
    db: AsyncSession = Depends(get_db),
) -> list[LessonResponse]:
    eff_owner = _effective_owner(owner_id)
    stmt = (
        select(LessonActivity)
        .where(LessonActivity.owner_id == eff_owner)
        .order_by(LessonActivity.created_at.asc())
    )
    rows = (await db.execute(stmt)).scalars().all()
    return [LessonResponse.model_validate(row) for row in rows]


@router.post(
    "/lessons",
    response_model=LessonResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a lesson activity",
)
async def create_lesson(
    payload: LessonCreate,
    owner_id: str | None = Depends(get_owner_id),
    db: AsyncSession = Depends(get_db),
) -> LessonResponse:
    lesson = LessonActivity(
        owner_id=_effective_owner(owner_id),
        title=payload.title,
        completed_dates=[],
    )
    db.add(lesson)
    await db.commit()
    await db.refresh(lesson)
    return LessonResponse.model_validate(lesson)


@router.post(
    "/lessons/{lesson_id}/toggle",
    response_model=LessonResponse,
    summary="Toggle lesson activity completion for a local YYYY-MM-DD date",
)
async def toggle_lesson(
    lesson_id: UUID,
    payload: LessonToggleRequest,
    owner_id: str | None = Depends(get_owner_id),
    db: AsyncSession = Depends(get_db),
) -> LessonResponse:
    lesson = await db.get(LessonActivity, lesson_id)
    eff_owner = _effective_owner(owner_id)
    if lesson is None or lesson.owner_id != eff_owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lesson activity not found",
        )

    dates = list(lesson.completed_dates or [])
    if payload.local_date in dates:
        dates = [d for d in dates if d != payload.local_date]
    else:
        dates.append(payload.local_date)
        dates.sort()
    lesson.completed_dates = dates

    await db.commit()
    await db.refresh(lesson)
    return LessonResponse.model_validate(lesson)
