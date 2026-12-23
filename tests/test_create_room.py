"""Tests for: createRoom"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class CreateRoomTests(unittest.TestCase):
    def test_admin_creates_room(self):
        self.assertEqual(h.new_room("901")[0], 201)

    def test_duplicate_number(self):
        h.new_room("902")
        self.assertEqual(h.new_room("902")[0], 409)

    def test_receptionist_forbidden(self):
        self.assertEqual(h.api("POST", "/rooms", {}, h.reception)[0], 403)


if __name__ == "__main__":
    unittest.main()
