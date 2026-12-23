"""Shared setup for all GrandStay tests. Not a test file by itself."""
import json
import os
import shutil
import subprocess
import tempfile
import time
import urllib.error
import urllib.request

SERVER_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server")
PORT = 5055
BASE = f"http://localhost:{PORT}/api"

server = None
temp_dir = None
admin = None
reception = None


def api(method, path, body=None, token=None):
    """Send a request and return (status_code, data)."""
    request = urllib.request.Request(BASE + path, method=method)
    request.add_header("Content-Type", "application/json")
    if token:
        request.add_header("Authorization", "Bearer " + token)
    data = json.dumps(body).encode() if body is not None else None
    try:
        with urllib.request.urlopen(request, data, timeout=10) as response:
            status, raw = response.status, response.read().decode()
            is_json = "json" in response.headers.get("Content-Type", "")
    except urllib.error.HTTPError as error:
        status, raw, is_json = error.code, error.read().decode(), True
    return status, json.loads(raw) if is_json else raw


def start():
    global server, temp_dir, admin, reception
    temp_dir = tempfile.mkdtemp()
    env = dict(os.environ, PORT=str(PORT), JWT_SECRET="test-secret",
               DB_PATH=os.path.join(temp_dir, "test.db"))
    server = subprocess.Popen(["node", "server.js"], cwd=SERVER_DIR, env=env)
    for _ in range(50):
        if server.poll() is not None:
            raise RuntimeError("Server stopped. Did you run npm install in server/?")
        try:
            api("GET", "/health")
            break
        except urllib.error.URLError:
            time.sleep(0.2)
    admin = api("POST", "/auth/login",
                {"email": "admin@hotel.local", "password": "admin123"})[1]["token"]
    api("POST", "/users", {"name": "Test Reception", "email": "test@hotel.local",
                           "password": "secret123", "role": "receptionist"}, admin)
    reception = api("POST", "/auth/login",
                    {"email": "test@hotel.local", "password": "secret123"})[1]["token"]


def stop():
    server.terminate()
    server.wait()
    shutil.rmtree(temp_dir, ignore_errors=True)


def new_room(number="901"):
    room = {"room_number": number, "room_type": "Double", "floor": 9,
            "nightly_price": 100, "capacity": 2}
    return api("POST", "/rooms", room, admin)


def new_guest(email="guest@test.com"):
    guest = {"full_name": "Test Guest", "email": email,
             "phone": "0100000000", "id_number": "A123"}
    return api("POST", "/guests", guest, reception)


def new_booking(room_id, guest_id, check_in="2030-01-10", check_out="2030-01-13"):
    booking = {"room_id": room_id, "guest_id": guest_id,
               "check_in_date": check_in, "check_out_date": check_out}
    return api("POST", "/bookings", booking, reception)


def ready_booking(number):
    """Create a room, a guest and a booking; return the booking data."""
    room = new_room(number)[1]["data"]["id"]
    guest = new_guest(f"g{number}@test.com")[1]["data"]["id"]
    return new_booking(room, guest)[1]["data"]
