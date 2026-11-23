"""Alembic migration 0011: author samples and generation/verification options on problems

Revision ID: 0011_problem_generation_options
Revises: 0010_ai_credentials
Create Date: 2026-11-23 10:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0011_problem_generation_options"
down_revision: Union[str, None] = "0010_ai_credentials"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("problems", sa.Column("sample_input", sa.Text(), nullable=True))
    op.add_column("problems", sa.Column("sample_output", sa.Text(), nullable=True))
    op.add_column("problems", sa.Column("brute_force_max_n", sa.Integer(), nullable=True))
    op.add_column("problems", sa.Column("stress_iterations", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("problems", "stress_iterations")
    op.drop_column("problems", "brute_force_max_n")
    op.drop_column("problems", "sample_output")
    op.drop_column("problems", "sample_input")
