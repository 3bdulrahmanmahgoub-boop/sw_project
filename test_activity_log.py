"""Tests for: listActivityLogs"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class ActivityLogTests(unittest.TestCase):
    def test_admin_can_read(self):
        self.assertEqual(h.api("GET", "/activity-logs", token=h.admin)[0], 200)

    def test_receptionist_forbidden(self):
        self.assertEqual(h.api("GET", "/activity-logs", token=h.reception)[0], 403)


if __name__ == "__main__":
    unittest.main()
