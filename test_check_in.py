"""Tests for: checkInBooking"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class CheckInTests(unittest.TestCase):
    def test_check_in(self):
        booking = h.ready_booking("920")
        status, data = h.api("POST", f"/bookings/{booking['id']}/check-in", token=h.reception)
        self.assertEqual(status, 200)
        self.assertEqual(data["data"]["room_status"], "occupied")

    def test_check_in_twice(self):
        booking = h.ready_booking("921")
        url = f"/bookings/{booking['id']}/check-in"
        h.api("POST", url, token=h.reception)
        self.assertEqual(h.api("POST", url, token=h.reception)[0], 400)


if __name__ == "__main__":
    unittest.main()
