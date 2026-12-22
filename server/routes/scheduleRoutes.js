const express = require('express');
const {
  getMonthlySchedule,
  listAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
} = require('../controllers/scheduleController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/schedule', getMonthlySchedule);
router.get('/appointments', listAppointments);
router.post('/appointments', createAppointment);
router.put('/appointments/:id', updateAppointment);
router.delete('/appointments/:id', deleteAppointment);

module.exports = router;
