const express = require('express');
const {
  listBookings,
  getBooking,
  getBookingInvoice,
  createBooking,
  updateBooking,
  checkInBooking,
  checkOutBooking,
  cancelBooking,
} = require('../controllers/bookingsController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', listBookings);
router.get('/:id/invoice', getBookingInvoice);
router.get('/:id', getBooking);
router.post('/', createBooking);
router.put('/:id', updateBooking);
router.post('/:id/check-in', checkInBooking);
router.post('/:id/check-out', checkOutBooking);
router.post('/:id/cancel', cancelBooking);

module.exports = router;
