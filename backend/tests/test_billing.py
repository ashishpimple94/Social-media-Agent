import base64
import hashlib
import hmac
import json
import time

import httpx
import pytest

from app.api import billing

ROOT = "/api/v1/billing"
BUY = {"pack": "starter", "phone": "9876543210"}


async def login(signup, email):
    token = (await signup(email)).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_credit_pack_prices():
    assert billing.PACKS == {
        "starter": {"credits": 100, "rupees": 99},
        "creator": {"credits": 350, "rupees": 299},
        "professional": {"credits": 850, "rupees": 699},
    }


async def test_disabled_checkout(client, google_signup, test_settings):
    test_settings.CASHFREE_SANDBOX_SECRET = ""
    headers = await login(google_signup, "disabled@example.com")
    assert not (await client.get(ROOT, headers=headers)).json()["enabled"]
    assert (await client.post(ROOT + "/orders", headers=headers, json=BUY)).status_code == 503
    assert not (await client.get(ROOT, headers=headers)).json()["entries"]


@pytest.mark.parametrize("webhook_first", [True, False])
async def test_sandbox(client, google_signup, test_settings, monkeypatch, webhook_first):
    owner = await login(google_signup, "owner@example.com")
    other = await login(google_signup, "other@example.com")
    test_settings.CASHFREE_SANDBOX_APP_ID = "test"
    test_settings.CASHFREE_SANDBOX_SECRET = "test-secret"
    data = {}

    def provider(request):
        assert request.url.host == "sandbox.cashfree.com"
        assert request.headers["x-client-id"] == "test"
        if request.method == "POST":
            data.update(json.loads(request.content))
            assert data["order_amount"] == 99 and data["order_currency"] == "INR"
            return httpx.Response(200, json={**data, "payment_session_id": "test_session"})
        assert request.url.path.endswith(data["order_id"])
        return httpx.Response(200, json=data)

    original = httpx.AsyncClient
    monkeypatch.setattr(billing.httpx, "AsyncClient",
                        lambda **kwargs: original(transport=httpx.MockTransport(provider), **kwargs))
    url = ROOT + "/orders"
    assert (await client.post(url, json={**BUY, "credits": 99999}, headers=owner)).status_code == 422
    order = (await client.post(url, json=BUY, headers=owner)).json()
    assert order["session_id"] == "test_session"
    verify = url + "/" + order["id"] + "/verify"
    assert (await client.post(verify, headers=other)).status_code == 404
    assert (await client.get(ROOT, headers=other)).json()["entries"] == []
    data["order_status"] = "ACTIVE"
    assert (await client.post(verify, headers=owner)).json()["status"] == "pending"
    data.update(order_status="PAID", order_amount=1)
    assert (await client.post(verify, headers=owner)).status_code == 409
    data.update(order_amount=99, order_currency="USD")
    assert (await client.post(verify, headers=owner)).status_code == 409
    data["order_currency"] = "INR"
    raw = json.dumps({"type": "PAYMENT_SUCCESS_WEBHOOK", "data": {"order": {"order_id": order["id"]}}}).encode()
    timestamp = str(int(time.time() * 1000))
    digest = hmac.new(b"test-secret", timestamp.encode() + raw, hashlib.sha256)
    headers = {"x-webhook-timestamp": timestamp, "x-webhook-signature": base64.b64encode(digest.digest()).decode()}
    assert (await client.post(ROOT + "/webhook", content=raw + b" ", headers=headers)).status_code == 401
    assert (await client.get(ROOT, headers=owner)).json()["balance"] == 10
    if not webhook_first:
        assert (await client.post(verify, headers=owner)).json()["status"] == "posted"
    for _ in range(2):
        assert (await client.post(ROOT + "/webhook", content=raw, headers=headers)).json()["status"] == "posted"
    assert (await client.post(verify, headers=owner)).json()["status"] == "posted"
    result = (await client.get(ROOT, headers=owner)).json()
    assert result["balance"] == 110 and len(result["entries"]) == 1
    assert (await client.get(ROOT, headers=other)).json()["balance"] == 10
