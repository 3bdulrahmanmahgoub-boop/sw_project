const { db } = require('../db');
const { AppError } = require('../middleware/errorHandler');
const {
  requireString,
  optionalString,
  parsePositiveInt,
  validateEnum,
  parsePagination,
  parseSort,
} = require('../utils/validation');
const { logActivity } = require('../utils/activityLogger');

const ID_TYPES = ['Passport', 'National ID', 'Driver License'];
const SORT_COLUMNS = {
  full_name: 'g.full_name',
  total_stays: 'total_stays',
  total_spent: 'total_spent',
  last_stay: 'last_stay',
  is_vip: 'g.is_vip',
  created_at: 'g.created_at',
};

function parseVipFlag(value) {
  return value === true || value === 1 || value === '1' || value === 'true' ? 1 : 0;
}

function listGuests(req, res, next) {
  try {
    const search = optionalString(req.query.search);
    const vip = optionalString(req.query.vip);
    const all = req.query.all === 'true';
    const orderSql = parseSort(req.query, SORT_COLUMNS, 'g.created_at DESC, g.id DESC');

    const where = [];
    const params = [];

    if (search) {
      where.push('(g.full_name LIKE ? OR g.email LIKE ? OR g.phone LIKE ? OR g.id_number LIKE ? OR g.nationality LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term, term);
    }
    if (vip === 'true' || vip === '1') {
      where.push('g.is_vip = 1');
    } else if (vip === 'false' || vip === '0') {
      where.push('g.is_vip = 0');
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

    if (all) {
      const guests = db
        .prepare(`SELECT id, full_name, email, phone, is_vip FROM guests g ${whereSql} ORDER BY full_name ASC`)
        .all(...params);
      return res.json({ data: guests });
    }

    const { page, limit, offset } = parsePagination(req.query);
    const total = db
      .prepare(`SELECT COUNT(*) AS count FROM guests g ${whereSql}`)
      .get(...params).count;

    const guests = db
      .prepare(
        `SELECT g.*,
                COUNT(CASE WHEN b.status != 'cancelled' THEN 1 END) AS total_stays,
                COALESCE(SUM(CASE WHEN b.status != 'cancelled' THEN b.total_price ELSE 0 END), 0) AS total_spent,
                MAX(b.check_in_date) AS last_stay
         FROM guests g
         LEFT JOIN bookings b ON b.guest_id = g.id
         ${whereSql}
         GROUP BY g.id
         ORDER BY ${orderSql}
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    return res.json({
      data: guests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

function getGuest(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Guest ID');
    const guest = db.prepare('SELECT * FROM guests WHERE id = ?').get(id);
    if (!guest) {
      throw new AppError(404, 'Guest not found.');
    }

    const bookings = db
      .prepare(
        `SELECT b.*, r.room_number, r.room_type, r.nightly_price
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         WHERE b.guest_id = ?
         ORDER BY b.check_in_date DESC, b.id DESC`
      )
      .all(id);

    res.json({ data: { ...guest, bookings } });
  } catch (err) {
    next(err);
  }
}

function createGuest(req, res, next) {
  try {
    const fullName = requireString(req.body.full_name, 'Full name');
    const email = requireString(req.body.email, 'Email').toLowerCase();
    const phone = requireString(req.body.phone, 'Phone');
    const idNumber = requireString(req.body.id_number, 'ID / Passport number');
    const idType = req.body.id_type
      ? validateEnum(req.body.id_type, ID_TYPES, 'ID type')
      : 'Passport';
    const nationality = optionalString(req.body.nationality);
    const isVip = parseVipFlag(req.body.is_vip);
    const notes = optionalString(req.body.notes);

    const info = db
      .prepare(
        `INSERT INTO guests (full_name, email, phone, id_number, id_type, nationality, is_vip, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(fullName, email, phone, idNumber, idType, nationality, isVip, notes);

    const created = db.prepare('SELECT * FROM guests WHERE id = ?').get(info.lastInsertRowid);
    logActivity(req.user, 'guest.created', 'guest', created.id, `Added guest profile for ${fullName}.`);
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
}

function updateGuest(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Guest ID');
    const existing = db.prepare('SELECT * FROM guests WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'Guest not found.');
    }

    const fullName =
      req.body.full_name !== undefined
        ? requireString(req.body.full_name, 'Full name')
        : existing.full_name;
    const email =
      req.body.email !== undefined
        ? requireString(req.body.email, 'Email').toLowerCase()
        : existing.email;
    const phone =
      req.body.phone !== undefined ? requireString(req.body.phone, 'Phone') : existing.phone;
    const idNumber =
      req.body.id_number !== undefined
        ? requireString(req.body.id_number, 'ID / Passport number')
        : existing.id_number;
    const idType =
      req.body.id_type !== undefined
        ? validateEnum(req.body.id_type, ID_TYPES, 'ID type')
        : existing.id_type || 'Passport';
    const nationality =
      req.body.nationality !== undefined ? optionalString(req.body.nationality) : existing.nationality;
    const isVip =
      req.body.is_vip !== undefined ? parseVipFlag(req.body.is_vip) : existing.is_vip;
    const notes = req.body.notes !== undefined ? optionalString(req.body.notes) : existing.notes;

    db.prepare(
      `UPDATE guests
       SET full_name = ?, email = ?, phone = ?, id_number = ?, id_type = ?, nationality = ?, is_vip = ?, notes = ?
       WHERE id = ?`
    ).run(fullName, email, phone, idNumber, idType, nationality, isVip, notes, id);

    const updated = db.prepare('SELECT * FROM guests WHERE id = ?').get(id);
    logActivity(req.user, 'guest.updated', 'guest', id, `Updated guest profile for ${fullName}.`);
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

function deleteGuest(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Guest ID');
    const existing = db.prepare('SELECT * FROM guests WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'Guest not found.');
    }

    db.prepare('DELETE FROM guests WHERE id = ?').run(id);
    logActivity(req.user, 'guest.deleted', 'guest', id, `Deleted guest profile for ${existing.full_name}.`);
    res.json({ message: 'Guest deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listGuests,
  getGuest,
  createGuest,
  updateGuest,
  deleteGuest,
};
