"""Tests for: exportSalesCsv"""
import unittest

import helpers as h


def setUpModule():
    h.start()


def tearDownModule():
    h.stop()


class ExportTests(unittest.TestCase):
    def test_export_csv(self):
        status, text = h.api("GET", "/reports/export?startDate=2030-01-01&endDate=2030-01-31", token=h.reception)
        self.assertEqual(status, 200)
        self.assertTrue(text.startswith("Booking ID"))

    def test_wrong_range(self):
        status, _ = h.api("GET", "/reports/export?startDate=2030-02-01&endDate=2030-01-01", token=h.reception)
        self.assertEqual(status, 400)


if __name__ == "__main__":
    unittest.main()
