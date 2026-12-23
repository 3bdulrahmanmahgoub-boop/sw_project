"""Tests for: updateRoomStatus"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class RoomStatusTests(unittest.TestCase):
    def test_set_maintenance(self):
        room = h.new_room("905")[1]["data"]["id"]
        status, data = h.api("PATCH", f"/rooms/{room}/status", {"status": "maintenance"}, h.reception)
        self.assertEqual(status, 200)
        self.assertEqual(data["data"]["status"], "maintenance")

    def test_invalid_status(self):
        room = h.new_room("906")[1]["data"]["id"]
        status, _ = h.api("PATCH", f"/rooms/{room}/status", {"status": "broken"}, h.reception)
        self.assertEqual(status, 400)


if __name__ == "__main__":
    unittest.main()
