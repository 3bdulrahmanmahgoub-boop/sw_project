const express = require('express');
const { getNotifications, globalSearch } = require('../controllers/systemController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/notifications', getNotifications);
router.get('/search', globalSearch);

module.exports = router;
