"""phase17_18

Revision ID: c3d4e5f6a7b8
Revises: b2c3d4e5f6a7
Create Date: 2026-12-27 12:20:00.000000
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "c3d4e5f6a7b8"
down_revision = "b2c3d4e5f6a7"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("orders", sa.Column("discount_irr", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("orders", sa.Column("promo_code", sa.String(length=40), nullable=True))
    op.add_column("orders", sa.Column("auto_renew", sa.Boolean(), nullable=False, server_default=sa.false()))

    op.create_table(
        "promo_codes",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("code", sa.String(length=40), nullable=False),
        sa.Column("kind", sa.String(length=16), nullable=False, server_default="percent"),
        sa.Column("value", sa.Integer(), nullable=False, server_default="10"),
        sa.Column("max_uses", sa.Integer(), nullable=True),
        sa.Column("used_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("product_id", sa.String(length=36), sa.ForeignKey("products.id", ondelete="SET NULL"), nullable=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_promo_codes_code", "promo_codes", ["code"], unique=True)

    op.create_table(
        "stock_alerts",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("product_id", sa.String(length=36), sa.ForeignKey("products.id", ondelete="CASCADE"), nullable=False),
        sa.Column("plan_id", sa.String(length=36), sa.ForeignKey("plans.id", ondelete="CASCADE"), nullable=True),
        sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("telegram_id", sa.BigInteger(), nullable=True),
        sa.Column("status", sa.String(length=16), nullable=False, server_default="pending"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("notified_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_stock_alerts_product_id", "stock_alerts", ["product_id"])
    op.create_index("ix_stock_alerts_plan_id", "stock_alerts", ["plan_id"])
    op.create_index("ix_stock_alerts_status", "stock_alerts", ["status"])

    op.create_table(
        "bundles",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("slug", sa.String(length=80), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("plan_ids", sa.JSON(), nullable=False),
        sa.Column("discount_percent", sa.Integer(), nullable=False, server_default="10"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_bundles_slug", "bundles", ["slug"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_bundles_slug", table_name="bundles")
    op.drop_table("bundles")
    op.drop_index("ix_stock_alerts_status", table_name="stock_alerts")
    op.drop_index("ix_stock_alerts_plan_id", table_name="stock_alerts")
    op.drop_index("ix_stock_alerts_product_id", table_name="stock_alerts")
    op.drop_table("stock_alerts")
    op.drop_index("ix_promo_codes_code", table_name="promo_codes")
    op.drop_table("promo_codes")
    op.drop_column("orders", "auto_renew")
    op.drop_column("orders", "promo_code")
    op.drop_column("orders", "discount_irr")
