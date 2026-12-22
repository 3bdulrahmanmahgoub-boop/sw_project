const express = require('express');
const {
  listRooms,
  getRoom,
  createRoom,
  updateRoom,
  updateRoomStatus,
  deleteRoom,
} = require('../controllers/roomsController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', listRooms);
router.get('/:id', getRoom);
router.post('/', requireRole('admin'), createRoom);
router.put('/:id', requireRole('admin'), updateRoom);
router.patch('/:id/status', updateRoomStatus);
router.delete('/:id', requireRole('admin'), deleteRoom);

module.exports = router;
