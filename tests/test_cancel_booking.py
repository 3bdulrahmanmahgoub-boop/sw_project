"""Tests for: cancelBooking"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class CancelTests(unittest.TestCase):
    def test_cancel_frees_room(self):
        booking = h.ready_booking("940")
        self.assertEqual(h.api("POST", f"/bookings/{booking['id']}/cancel", token=h.reception)[0], 200)
        self.assertEqual(h.new_booking(booking["room_id"], booking["guest_id"])[0], 201)

    def test_cancel_twice(self):
        booking = h.ready_booking("941")
        url = f"/bookings/{booking['id']}/cancel"
        h.api("POST", url, token=h.reception)
        self.assertEqual(h.api("POST", url, token=h.reception)[0], 400)


if __name__ == "__main__":
    unittest.main()
