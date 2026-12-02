"""Load synthetic defense fixtures into an isolated local AutoStart Pro database."""
import json
import os
import secrets
from datetime import datetime, timedelta
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from uuid import uuid4
from zoneinfo import ZoneInfo


def main():
    base = os.environ.get("DEMO_API", "http://127.0.0.1:8080")
    address = urlsplit(base)
    if address.scheme != "http" or address.hostname not in {"127.0.0.1", "localhost", "::1"}:
        raise SystemExit("Use an isolated local API for demo data.")
    admin_email = os.environ["BOOTSTRAP_ADMIN_EMAIL"]
    admin_password = os.environ["BOOTSTRAP_ADMIN_PASSWORD"]

    def call(path, *, method="GET", data=None, token=None, status=200):
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        if data is not None:
            headers["Content-Type"] = "application/json"
        request = Request(f"{base.rstrip('/')}/api/v1/{path}", method=method, headers=headers,
                          data=json.dumps(data).encode("utf-8") if data is not None else None)
        try:
            with urlopen(request, timeout=10) as response:
                if response.status != status:
                    raise RuntimeError(f"{method} {path}: expected {status}, got {response.status}")
                return json.load(response) if status != 204 else None
        except HTTPError as error:
            raise RuntimeError(f"{method} {path}: HTTP {error.code}") from error

    def sign_in(email, password):
        return call("auth/login", method="POST", data={"email": email, "password": password})["accessToken"]

    admin = sign_in(admin_email, admin_password)
    suffix = secrets.token_hex(4)
    accounts = {}

    def add_account(key, name):
        email = f"{key}.{suffix}@example.test"
        password = secrets.token_urlsafe(20)
        account = call("auth/register", method="POST", status=201,
                       data={"email": email, "password": password, "displayName": name})
        accounts[key] = {"email": email, "password": password}
        return account

    manager_account = add_account("manager", "Демо-менеджер")
    call(f"admin/users/{manager_account['id']}/access", method="PATCH", token=admin,
         data={"role": "MANAGER", "blocked": False})
    manager = sign_in(**accounts["manager"])

    enrolled = {}
    for key, name, category in [("student", "Демо-курсант", "B"), ("reserve", "Демо-курсант 2", "B")]:
        account = add_account(key, name)
        request_id = str(uuid4())
        call("applications", method="POST", status=204,
             data={"requestId": request_id, "category": category, "name": name,
                   "phone": "+375000000001" if key == "student" else "+375000000002",
                   "email": account["email"]})
        path = f"manager/applications/{request_id}"
        call(path, method="PATCH", status=204, token=manager, data={"version": 0, "status": "IN_REVIEW"})
        call(path, method="PATCH", status=204, token=manager,
             data={"version": 1, "status": "APPROVED", "comment": "Демонстрационная заявка"})
        enrolled[key] = call(path + "/enrollment", method="POST", token=manager,
                             data={"email": account["email"]})["number"]

    instructor = call("manager/resources/INSTRUCTOR", method="POST", status=201, token=manager,
                      data={"code": f"I-{suffix}", "name": "Демо-инструктор", "categories": ["B"]})
    vehicle = call("manager/resources/VEHICLE", method="POST", status=201, token=manager,
                   data={"code": f"V-{suffix}", "name": "Учебный автомобиль · механика", "categories": ["B"]})
    now = datetime.now(ZoneInfo("Europe/Minsk"))
    start = (now + timedelta(days=1)).replace(hour=13, minute=0, second=0, microsecond=0)
    slot_id = call("manager/schedule", method="POST", status=201, token=manager,
                   data={"kind": "PRACTICE", "category": "B", "instructorId": instructor["id"],
                         "vehicleId": vehicle["id"], "startsAt": start.isoformat(), "capacity": 1, "durationMinutes": 60})

    number = enrolled["student"]
    day = now.date().isoformat()
    call(f"manager/progress/{number}/results", method="POST", status=204, token=manager,
         data={"requestId": str(uuid4()), "kind": "INTERNAL_EXAM",
               "details": {"occurredOn": day, "passed": True, "note": "Демонстрационный результат"}})
    call(f"manager/payments/{number}/tuition", method="PUT", status=204, token=manager,
         data={"amountMinor": 30000, "previousMinor": None})
    call(f"manager/payments/{number}", method="POST", status=204, token=manager,
         data={"requestId": str(uuid4()), "amountMinor": 12550, "receivedOn": day})
    print(json.dumps({"accounts": accounts, "slotId": slot_id, "startsAt": start.isoformat(),
                      "enrollments": enrolled}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
