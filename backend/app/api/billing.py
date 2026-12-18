"""Cashfree sandbox only. No client-supplied amounts or payment assertions."""
import base64
import hashlib
import hmac
import json
import re
from decimal import Decimal, InvalidOperation

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.auth import get_current_user
from app.core.config import Settings, get_settings
from app.db.models import CreditEntry, User
from app.db.session import get_session

billing_router = APIRouter(prefix="/api/v1/billing", tags=["billing"])
PACKS = {
    "starter": {"credits": 500, "rupees": 99},
    "creator": {"credits": 1500, "rupees": 249},
    "professional": {"credits": 5000, "rupees": 699},
}
ORDERS = "https://sandbox.cashfree.com/pg/orders"


class Purchase(BaseModel):
    model_config = ConfigDict(extra="forbid")
    pack: str
    phone: str = Field(pattern=r"^[6-9][0-9]{9}$")


def enabled(settings: Settings) -> bool:
    return bool(settings.CASHFREE_SANDBOX_APP_ID and settings.CASHFREE_SANDBOX_SECRET)


async def cashfree(settings: Settings, order: CreditEntry, phone: str | None = None) -> dict:
    if not enabled(settings):
        raise HTTPException(503, "Cashfree sandbox is not configured.")
    headers = {
        "x-client-id": settings.CASHFREE_SANDBOX_APP_ID,
        "x-client-secret": settings.CASHFREE_SANDBOX_SECRET,
        "x-api-version": "2025-01-01",
    }
    try:
        async with httpx.AsyncClient(timeout=12, headers=headers) as client:
            if phone:
                response = await client.post(ORDERS, json={
                    "order_id": order.id, "order_amount": order.rupees, "order_currency": "INR",
                    "customer_details": {"customer_id": order.user_id.hex, "customer_phone": phone},
                })
            else:
                response = await client.get(f"{ORDERS}/{order.id}")
            response.raise_for_status()
            data = response.json()
            if not isinstance(data, dict) or data.get("order_id") != order.id:
                raise ValueError
            return data
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502, "Could not confirm Cashfree order. Check its status before retrying.") from None


@billing_router.get("")
async def overview(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_session),
                   settings: Settings = Depends(get_settings)):
    entries = await db.scalars(select(CreditEntry).where(CreditEntry.user_id == user.id)
                               .order_by(CreditEntry.created_at.desc()).limit(100))
    return {
        "enabled": enabled(settings), "packs": PACKS, "balance": user.tokens_total - user.tokens_used,
        "entries": [{"id": e.id, "kind": e.kind, "credits": e.credits, "status": e.status,
                     "rupees": e.rupees, "created_at": e.created_at} for e in entries],
    }


@billing_router.post("/orders")
async def start(payload: Purchase, user: User = Depends(get_current_user),
                db: AsyncSession = Depends(get_session), settings: Settings = Depends(get_settings)):
    if payload.pack not in PACKS:
        raise HTTPException(422, "Unknown credit pack.")
    order = CreditEntry(user_id=user.id, kind="sandbox", status="pending", **PACKS[payload.pack])
    db.add(order)
    await db.flush()
    result = await cashfree(settings, order, payload.phone)
    session_id = result.get("payment_session_id")
    if not session_id:
        raise HTTPException(502, "Cashfree did not return a checkout session.")
    await db.commit()
    return {"id": order.id, "session_id": session_id}


async def settle(db: AsyncSession, settings: Settings, order: CreditEntry):
    if order.status != "pending":
        return {"status": order.status}
    data = await cashfree(settings, order)
    state = data.get("order_status")
    if state not in {"PAID", "EXPIRED", "TERMINATED"}:
        return {"status": "pending"}
    try:
        correct_amount = Decimal(str(data.get("order_amount"))) == order.rupees
    except InvalidOperation:
        correct_amount = False
    if not correct_amount or data.get("order_currency") != "INR" or (
        data.get("customer_details") or {}
    ).get("customer_id") != order.user_id.hex:
        raise HTTPException(409, "Order details do not match.")
    status = "posted" if state == "PAID" else "expired"
    # Only the winner of this conditional update can increment the balance.
    claimed = await db.scalar(update(CreditEntry).where(
        CreditEntry.id == order.id, CreditEntry.status == "pending"
    ).values(status=status).returning(CreditEntry.id))
    if claimed and status == "posted":
        await db.execute(update(User).where(User.id == order.user_id)
                         .values(tokens_total=User.tokens_total + order.credits))
    await db.commit()
    if not claimed:
        await db.refresh(order)
    return {"status": order.status}


@billing_router.post("/orders/{order_id}/verify")
async def verify(order_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_session),
                 settings: Settings = Depends(get_settings)):
    order = await db.get(CreditEntry, order_id)
    if not order or order.user_id != user.id or order.kind != "sandbox":
        raise HTTPException(404, "Order not found.")
    return await settle(db, settings, order)


@billing_router.post("/webhook")
async def webhook(request: Request, db: AsyncSession = Depends(get_session), settings: Settings = Depends(get_settings)):
    raw = await request.body()
    timestamp = request.headers.get("x-webhook-timestamp", "")
    signature = request.headers.get("x-webhook-signature", "")
    if not enabled(settings) or not re.fullmatch(r"[0-9]{10,13}", timestamp):
        raise HTTPException(401, "Invalid webhook.")
    digest = hmac.new(settings.CASHFREE_SANDBOX_SECRET.encode(), timestamp.encode() + raw, hashlib.sha256)
    if not hmac.compare_digest(base64.b64encode(digest.digest()), signature.encode()):
        raise HTTPException(401, "Invalid webhook.")
    try:
        event = json.loads(raw)
        if event["type"] != "PAYMENT_SUCCESS_WEBHOOK":
            return {"status": "ignored"}
        order_id = event["data"]["order"]["order_id"]
    except (ValueError, KeyError, TypeError):
        raise HTTPException(400, "Invalid event.") from None
    order = await db.get(CreditEntry, order_id)
    if not order or order.kind != "sandbox":
        return {"status": "ignored"}
    result = await settle(db, settings, order)
    if result["status"] == "pending":
        raise HTTPException(503, "Awaiting order confirmation.")
    return result
