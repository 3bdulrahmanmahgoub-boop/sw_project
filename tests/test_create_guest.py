"""Tests for: createGuest"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class CreateGuestTests(unittest.TestCase):
    def test_create_guest(self):
        self.assertEqual(h.new_guest("a@test.com")[0], 201)

    def test_duplicate_email(self):
        h.new_guest("b@test.com")
        self.assertEqual(h.new_guest("b@test.com")[0], 409)

    def test_missing_data(self):
        self.assertEqual(h.api("POST", "/guests", {}, h.reception)[0], 400)


if __name__ == "__main__":
    unittest.main()
