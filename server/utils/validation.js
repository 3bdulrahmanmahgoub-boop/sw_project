const { AppError } = require('../middleware/errorHandler');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function requireString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(400, `${fieldName} is required.`);
  }
  return value.trim();
}

function optionalString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parsePositiveInt(value, fieldName) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(400, `${fieldName} must be a positive integer.`);
  }
  return num;
}

function parsePositiveNumber(value, fieldName) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new AppError(400, `${fieldName} must be greater than zero.`);
  }
  return Number(num.toFixed(2));
}

function parseNonNegativeNumber(value, fieldName) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(400, `${fieldName} must be zero or greater.`);
  }
  return Number(num.toFixed(2));
}

function validateEnum(value, allowed, fieldName) {
  if (!allowed.includes(value)) {
    throw new AppError(400, `${fieldName} must be one of: ${allowed.join(', ')}.`);
  }
  return value;
}

function validateDateString(value, fieldName) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) {
    throw new AppError(400, `${fieldName} must use YYYY-MM-DD format.`);
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new AppError(400, `${fieldName} is not a valid calendar date.`);
  }
  return value;
}

function validateTimeString(value, fieldName) {
  if (typeof value !== 'string' || !TIME_RE.test(value)) {
    throw new AppError(400, `${fieldName} must use HH:MM (24h) format.`);
  }
  return value;
}

function diffNights(checkInDate, checkOutDate) {
  const start = Date.parse(`${checkInDate}T00:00:00Z`);
  const end = Date.parse(`${checkOutDate}T00:00:00Z`);
  const nights = Math.round((end - start) / (1000 * 60 * 60 * 24));
  if (nights < 1) {
    throw new AppError(400, 'Check-out date must be after check-in date.');
  }
  return nights;
}

function getLocalTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function parseSort(query, columnMap, defaultOrderSql) {
  const sortBy = optionalString(query.sortBy);
  const sortDir = optionalString(query.sortDir).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  if (sortBy && columnMap[sortBy]) {
    return `${columnMap[sortBy]} ${sortDir}`;
  }
  return defaultOrderSql;
}

module.exports = {
  requireString,
  optionalString,
  parsePositiveInt,
  parsePositiveNumber,
  parseNonNegativeNumber,
  validateEnum,
  validateDateString,
  validateTimeString,
  diffNights,
  getLocalTodayString,
  parsePagination,
  parseSort,
};
