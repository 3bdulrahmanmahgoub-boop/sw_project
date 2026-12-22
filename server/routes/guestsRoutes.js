const express = require('express');
const {
  listGuests,
  getGuest,
  createGuest,
  updateGuest,
  deleteGuest,
} = require('../controllers/guestsController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', listGuests);
router.get('/:id', getGuest);
router.post('/', createGuest);
router.put('/:id', updateGuest);
router.delete('/:id', requireRole('admin'), deleteGuest);

module.exports = router;
