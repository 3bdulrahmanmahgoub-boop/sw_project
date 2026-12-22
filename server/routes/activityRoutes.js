const express = require('express');
const { listActivityLogs } = require('../controllers/activityController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('admin'));
router.get('/', listActivityLogs);

module.exports = router;
