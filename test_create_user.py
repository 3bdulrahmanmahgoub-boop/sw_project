"""Tests for: createUser"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class CreateUserTests(unittest.TestCase):
    def test_admin_creates_user(self):
        user = {"name": "New", "email": "new@hotel.local", "password": "secret123"}
        self.assertEqual(h.api("POST", "/users", user, h.admin)[0], 201)

    def test_short_password(self):
        user = {"name": "New", "email": "n2@hotel.local", "password": "123"}
        self.assertEqual(h.api("POST", "/users", user, h.admin)[0], 400)

    def test_receptionist_forbidden(self):
        self.assertEqual(h.api("POST", "/users", {}, h.reception)[0], 403)


if __name__ == "__main__":
    unittest.main()
