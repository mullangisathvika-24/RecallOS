"""add habits and lesson_activities tables

Revision ID: 9a4c2d1e8b7f
Revises: f16d96b437ef
Create Date: 2026-12-28 13:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '9a4c2d1e8b7f'
down_revision: Union[str, Sequence[str], None] = 'f16d96b437ef'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        'habits',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('owner_id', sa.String(length=128), server_default=sa.text("'default'"), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('streak', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('last_completed_date', sa.String(length=10), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_habits_owner_id', 'habits', ['owner_id'], unique=False)

    op.create_table(
        'lesson_activities',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('owner_id', sa.String(length=128), server_default=sa.text("'default'"), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('completed_dates', postgresql.JSONB(astext_type=sa.Text()), server_default=sa.text("'[]'::jsonb"), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_lesson_activities_owner_id', 'lesson_activities', ['owner_id'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index('ix_lesson_activities_owner_id', table_name='lesson_activities')
    op.drop_table('lesson_activities')
    op.drop_index('ix_habits_owner_id', table_name='habits')
    op.drop_table('habits')
