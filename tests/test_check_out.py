"""Tests for: checkOutBooking"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class CheckOutTests(unittest.TestCase):
    def test_check_out(self):
        booking = h.ready_booking("930")
        h.api("POST", f"/bookings/{booking['id']}/check-in", token=h.reception)
        status, data = h.api("POST", f"/bookings/{booking['id']}/check-out", token=h.reception)
        self.assertEqual(status, 200)
        self.assertEqual(data["data"]["room_status"], "cleaning")

    def test_before_check_in(self):
        booking = h.ready_booking("931")
        status, _ = h.api("POST", f"/bookings/{booking['id']}/check-out", token=h.reception)
        self.assertEqual(status, 400)


if __name__ == "__main__":
    unittest.main()
