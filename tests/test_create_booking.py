"""Tests for: createBooking"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class CreateBookingTests(unittest.TestCase):
    def test_price_includes_tax(self):
        booking = h.ready_booking("910")
        self.assertEqual(booking["nights"], 3)
        self.assertEqual(booking["total_price"], 330)  # 3 x 100 + 10% tax

    def test_overlap_blocked(self):
        booking = h.ready_booking("911")
        status, _ = h.new_booking(booking["room_id"], booking["guest_id"], "2030-01-12", "2030-01-15")
        self.assertEqual(status, 409)

    def test_wrong_dates(self):
        booking = h.ready_booking("912")
        status, _ = h.new_booking(booking["room_id"], booking["guest_id"], "2030-03-10", "2030-03-09")
        self.assertEqual(status, 400)


if __name__ == "__main__":
    unittest.main()
