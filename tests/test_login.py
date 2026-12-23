"""Tests for: login"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class LoginTests(unittest.TestCase):
    def test_valid_login(self):
        status, data = h.api("POST", "/auth/login", {"email": "admin@hotel.local", "password": "admin123"})
        self.assertEqual(status, 200)
        self.assertIn("token", data)

    def test_wrong_password(self):
        status, _ = h.api("POST", "/auth/login", {"email": "admin@hotel.local", "password": "wrong"})
        self.assertEqual(status, 401)

    def test_no_token(self):
        self.assertEqual(h.api("GET", "/rooms")[0], 401)


if __name__ == "__main__":
    unittest.main()
