"""Tests for: deleteRoom"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class DeleteRoomTests(unittest.TestCase):
    def test_delete_empty_room(self):
        room = h.new_room("903")[1]["data"]["id"]
        self.assertEqual(h.api("DELETE", f"/rooms/{room}", token=h.admin)[0], 200)

    def test_room_with_booking(self):
        booking = h.ready_booking("904")
        status, _ = h.api("DELETE", f"/rooms/{booking['room_id']}", token=h.admin)
        self.assertEqual(status, 409)


if __name__ == "__main__":
    unittest.main()
