const express = require('express');
const { getSalesReport, exportSalesCsv } = require('../controllers/reportsController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/sales', getSalesReport);
router.get('/export', exportSalesCsv);

module.exports = router;
