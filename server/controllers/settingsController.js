const { db } = require('../db');
const { AppError } = require('../middleware/errorHandler');
const {
  requireString,
  parseNonNegativeNumber,
  validateEnum,
  validateTimeString,
} = require('../utils/validation');
const { logActivity } = require('../utils/activityLogger');

const CURRENCIES = ['USD', 'EUR', 'GBP', 'AED', 'EGP', 'SAR'];

function getSettings(req, res, next) {
  try {
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    res.json({ data: settings });
  } catch (err) {
    next(err);
  }
}

function updateSettings(req, res, next) {
  try {
    const existing = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    if (!existing) {
      throw new AppError(404, 'Settings record not found.');
    }

    const hotelName =
      req.body.hotel_name !== undefined
        ? requireString(req.body.hotel_name, 'Hotel name')
        : existing.hotel_name;
    const hotelAddress =
      req.body.hotel_address !== undefined
        ? requireString(req.body.hotel_address, 'Hotel address')
        : existing.hotel_address;
    const hotelPhone =
      req.body.hotel_phone !== undefined
        ? requireString(req.body.hotel_phone, 'Hotel phone')
        : existing.hotel_phone;
    const hotelEmail =
      req.body.hotel_email !== undefined
        ? requireString(req.body.hotel_email, 'Hotel email')
        : existing.hotel_email;
    const taxRate =
      req.body.tax_rate !== undefined
        ? parseNonNegativeNumber(req.body.tax_rate, 'Tax rate')
        : existing.tax_rate;
    if (taxRate > 50) {
      throw new AppError(400, 'Tax rate cannot exceed 50%.');
    }
    const currency =
      req.body.currency !== undefined
        ? validateEnum(req.body.currency, CURRENCIES, 'Currency')
        : existing.currency;
    const checkInTime =
      req.body.check_in_time !== undefined
        ? validateTimeString(req.body.check_in_time, 'Check-in time')
        : existing.check_in_time;
    const checkOutTime =
      req.body.check_out_time !== undefined
        ? validateTimeString(req.body.check_out_time, 'Check-out time')
        : existing.check_out_time;

    db.prepare(
      `UPDATE settings
       SET hotel_name = ?, hotel_address = ?, hotel_phone = ?, hotel_email = ?,
           tax_rate = ?, currency = ?, check_in_time = ?, check_out_time = ?,
           updated_at = datetime('now')
       WHERE id = 1`
    ).run(
      hotelName,
      hotelAddress,
      hotelPhone,
      hotelEmail,
      taxRate,
      currency,
      checkInTime,
      checkOutTime
    );

    const updated = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    logActivity(
      req.user,
      'settings.updated',
      'settings',
      1,
      `Updated hotel settings (${hotelName}, tax ${taxRate}%, currency ${currency}).`
    );

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSettings,
  updateSettings,
};
