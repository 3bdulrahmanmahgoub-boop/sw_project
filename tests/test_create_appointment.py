"""Tests for: createAppointment"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class AppointmentTests(unittest.TestCase):
    def test_create_task(self):
        room = h.new_room("960")[1]["data"]["id"]
        task = {"room_id": room, "task_type": "maintenance", "title": "Fix AC",
                "scheduled_date": "2030-02-01", "scheduled_time": "10:00", "staff_name": "Ali"}
        self.assertEqual(h.api("POST", "/appointments", task, h.reception)[0], 201)

    def test_unknown_room(self):
        task = {"room_id": 99999, "task_type": "housekeeping", "title": "Clean",
                "scheduled_date": "2030-02-01", "scheduled_time": "10:00", "staff_name": "Ali"}
        self.assertEqual(h.api("POST", "/appointments", task, h.reception)[0], 404)


if __name__ == "__main__":
    unittest.main()
