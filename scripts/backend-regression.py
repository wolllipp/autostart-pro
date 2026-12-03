"""Run against a fresh AutoStart API database with a bootstrap administrator."""

import json
import os
from datetime import datetime, timedelta, timezone
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo


BASE = os.environ.get("TEST_API_URL", "http://127.0.0.1:8080").rstrip("/") + "/api/v1/"


def request(path, expected, method="GET", data=None, token=None):
    headers = {"Accept": "application/json"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    if token is not None:
        headers["Authorization"] = "Bearer " + token
    req = Request(
        BASE + path, method=method, headers=headers,
        data=json.dumps(data).encode() if data is not None else None,
    )
    try:
        response = urlopen(req, timeout=10)
    except HTTPError as error:
        response = error
    with response:
        raw = response.read()
        assert response.status == expected, (method, path, expected, response.status, raw)
        body = json.loads(raw) if raw else None
        if expected == 400:
            assert body["status"] == 400 and body["code"], body
            assert UUID(body["requestId"])
            assert response.headers["X-Request-ID"] == body["requestId"], body
        return body


def login(email, password):
    return request("auth/login", 200, "POST", {"email": email, "password": password})["accessToken"]


def assert_field(error, code, field):
    assert error["code"] == code, error
    assert any(issue["field"] == field and issue["code"] for issue in error["fields"]), error


def main():
    admin = login(os.environ["BOOTSTRAP_ADMIN_EMAIL"], os.environ["BOOTSTRAP_ADMIN_PASSWORD"])
    email = f"regression-{uuid4()}@example.test"
    password = "Regression-Test-Password-123"
    request("auth/register", 201, "POST", dict(email=email, password=password, displayName="Test Learner"))
    student = login(email, password)
    application = dict(requestId=str(uuid4()), category="B", name="Test Learner",
                       phone="+375291234567", email=email)
    invalid = request("applications", 400, "POST", dict(application, phone="letters"))
    assert_field(invalid, "VALIDATION_FAILED", "phone")
    request("applications", 204, "POST", application)
    application_path = "manager/applications/" + application["requestId"]
    request(application_path, 204, "PATCH", dict(version=0, status="IN_REVIEW"), admin)
    request(application_path, 204, "PATCH", dict(version=1, status="APPROVED"), admin)
    enrollment = request(application_path + "/enrollment", 200, "POST", dict(email=email), admin)

    payment_path = "manager/payments/" + str(enrollment["number"])
    request(payment_path + "/tuition", 204, "PUT", dict(amountMinor=30000), admin)
    today = datetime.now(ZoneInfo("Europe/Minsk")).date().isoformat()
    payment = dict(requestId=str(uuid4()), amountMinor=123, receivedOn=today)
    invalid = request(payment_path, 400, "POST", dict(payment, amountMinor=123.99), admin)
    assert_field(invalid, "INVALID_BODY", "amountMinor")
    ledger = request("student/payments", 200, token=student)
    assert ledger["paidMinor"] == 0 and ledger["entries"] == [], ledger
    request(payment_path, 204, "POST", payment, admin)
    ledger = request("student/payments", 200, token=student)
    assert ledger["paidMinor"] == 123 and len(ledger["entries"]) == 1, ledger

    suffix = uuid4().hex[:8].upper()
    instructor = request("manager/resources/INSTRUCTOR", 201, "POST",
                         dict(code="I" + suffix, name="Test Instructor", categories=["B"]), admin)
    vehicle = request("manager/resources/VEHICLE", 201, "POST",
                      dict(code="V" + suffix, name="Test Vehicle", categories=["B"]), admin)
    start = (datetime.now(timezone.utc) + timedelta(days=2)).replace(microsecond=0)
    slot = dict(kind="PRACTICE", category="B", instructorId=instructor["id"], vehicleId=vehicle["id"],
                startsAt=start.isoformat(), durationMinutes=60, capacity=1)
    invalid = request("manager/schedule", 400, "POST", dict(slot, durationMinutes=60.99), admin)
    assert_field(invalid, "INVALID_BODY", "durationMinutes")
    slot_id = request("manager/schedule", 201, "POST", slot, admin)
    request(f"student/schedule/{slot_id}/bookings", 200, "POST", dict(requestId=str(uuid4())), student)
    progress = request("student/progress", 200, token=student)
    assert progress["plannedMinutes"] == 60, progress

    for start_date, end_date in (
        ("+999999999-12-30", "+999999999-12-31"),
        ("+999999998-12-30", "+999999998-12-31"),
        ("0000-12-31", "0001-01-01"),
        ("2025-01-02", "2025-01-01"),
    ):
        query = urlencode({"from": start_date, "to": end_date})
        error = request("manager/dashboard?" + query, 400, token=admin)
        assert error["code"] == "BAD_REQUEST", error
    for day in ("0001-01-01", "9999-12-31", today):
        request(f"manager/dashboard?from={day}&to={day}", 200, token=admin)
    assert_field(request("manager/dashboard?from=invalid&to=" + today, 400, token=admin),
                 "INVALID_PARAMETER", "from")
    print("Backend HTTP regression passed: validation, enrollment, payments, booking and dashboard")


if __name__ == "__main__":
    main()
