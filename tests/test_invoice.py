"""Tests for: getBookingInvoice"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class InvoiceTests(unittest.TestCase):
    def test_get_invoice(self):
        booking = h.ready_booking("950")
        self.assertEqual(h.api("GET", f"/bookings/{booking['id']}/invoice", token=h.reception)[0], 200)

    def test_unknown_booking(self):
        self.assertEqual(h.api("GET", "/bookings/99999/invoice", token=h.reception)[0], 404)


if __name__ == "__main__":
    unittest.main()
