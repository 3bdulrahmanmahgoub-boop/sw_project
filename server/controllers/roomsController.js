const { db } = require('../db');
const { AppError } = require('../middleware/errorHandler');
const {
  requireString,
  optionalString,
  parsePositiveInt,
  parsePositiveNumber,
  validateEnum,
  parsePagination,
  parseSort,
} = require('../utils/validation');
const { logActivity } = require('../utils/activityLogger');

const ROOM_TYPES = ['Single', 'Double', 'Suite', 'Deluxe'];
const ROOM_STATUSES = ['available', 'occupied', 'cleaning', 'maintenance'];
const SORT_COLUMNS = {
  room_number: 'room_number',
  room_type: 'room_type',
  floor: 'floor',
  nightly_price: 'nightly_price',
  capacity: 'capacity',
  status: 'status',
  view_type: 'view_type',
};

function parseAmenitiesInput(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed.map((i) => String(i).trim()).filter(Boolean) : [];
      } catch {
        return [];
      }
    }
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function hydrateRoom(row) {
  if (!row) return row;
  let amenities = [];
  try {
    amenities = JSON.parse(row.amenities || '[]');
    if (!Array.isArray(amenities)) amenities = [];
  } catch {
    amenities = [];
  }
  return { ...row, amenities };
}

function listRooms(req, res, next) {
  try {
    const search = optionalString(req.query.search);
    const status = optionalString(req.query.status);
    const roomType = optionalString(req.query.room_type);
    const viewType = optionalString(req.query.view_type);
    const all = req.query.all === 'true';
    const orderSql = parseSort(req.query, SORT_COLUMNS, 'room_number ASC');

    const where = [];
    const params = [];

    if (search) {
      where.push('(room_number LIKE ? OR notes LIKE ? OR room_type LIKE ? OR view_type LIKE ? OR description LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term, term);
    }
    if (status) {
      validateEnum(status, ROOM_STATUSES, 'Status');
      where.push('status = ?');
      params.push(status);
    }
    if (roomType) {
      validateEnum(roomType, ROOM_TYPES, 'Room type');
      where.push('room_type = ?');
      params.push(roomType);
    }
    if (viewType) {
      where.push('view_type = ?');
      params.push(viewType);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

    if (all) {
      const rooms = db
        .prepare(`SELECT * FROM rooms ${whereSql} ORDER BY ${orderSql}`)
        .all(...params)
        .map(hydrateRoom);
      return res.json({ data: rooms });
    }

    const { page, limit, offset } = parsePagination(req.query);
    const total = db
      .prepare(`SELECT COUNT(*) AS count FROM rooms ${whereSql}`)
      .get(...params).count;

    const rooms = db
      .prepare(`SELECT * FROM rooms ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`)
      .all(...params, limit, offset)
      .map(hydrateRoom);

    return res.json({
      data: rooms,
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

function getRoom(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Room ID');
    const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
    if (!room) {
      throw new AppError(404, 'Room not found.');
    }
    res.json({ data: hydrateRoom(room) });
  } catch (err) {
    next(err);
  }
}

function createRoom(req, res, next) {
  try {
    const roomNumber = requireString(req.body.room_number, 'Room number');
    const roomType = validateEnum(req.body.room_type, ROOM_TYPES, 'Room type');
    const floor = parsePositiveInt(req.body.floor, 'Floor');
    const nightlyPrice = parsePositiveNumber(req.body.nightly_price, 'Nightly price');
    const capacity = parsePositiveInt(req.body.capacity, 'Capacity');
    const status = req.body.status
      ? validateEnum(req.body.status, ROOM_STATUSES, 'Status')
      : 'available';
    const notes = optionalString(req.body.notes);
    const viewType = optionalString(req.body.view_type) || 'City';
    const bedType = optionalString(req.body.bed_type) || 'Queen';
    const amenities = JSON.stringify(parseAmenitiesInput(req.body.amenities));
    const description = optionalString(req.body.description);

    const info = db
      .prepare(
        `INSERT INTO rooms (room_number, room_type, floor, nightly_price, capacity, status, notes, view_type, bed_type, amenities, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        roomNumber,
        roomType,
        floor,
        nightlyPrice,
        capacity,
        status,
        notes,
        viewType,
        bedType,
        amenities,
        description
      );

    const created = hydrateRoom(
      db.prepare('SELECT * FROM rooms WHERE id = ?').get(info.lastInsertRowid)
    );
    logActivity(
      req.user,
      'room.created',
      'room',
      created.id,
      `Added Room #${created.room_number} (${created.room_type}, $${created.nightly_price}/night).`
    );
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
}

function updateRoom(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Room ID');
    const existing = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'Room not found.');
    }

    const roomNumber =
      req.body.room_number !== undefined
        ? requireString(req.body.room_number, 'Room number')
        : existing.room_number;
    const roomType =
      req.body.room_type !== undefined
        ? validateEnum(req.body.room_type, ROOM_TYPES, 'Room type')
        : existing.room_type;
    const floor =
      req.body.floor !== undefined ? parsePositiveInt(req.body.floor, 'Floor') : existing.floor;
    const nightlyPrice =
      req.body.nightly_price !== undefined
        ? parsePositiveNumber(req.body.nightly_price, 'Nightly price')
        : existing.nightly_price;
    const capacity =
      req.body.capacity !== undefined
        ? parsePositiveInt(req.body.capacity, 'Capacity')
        : existing.capacity;
    const status =
      req.body.status !== undefined
        ? validateEnum(req.body.status, ROOM_STATUSES, 'Status')
        : existing.status;
    const notes = req.body.notes !== undefined ? optionalString(req.body.notes) : existing.notes;
    const viewType =
      req.body.view_type !== undefined
        ? optionalString(req.body.view_type) || 'City'
        : existing.view_type;
    const bedType =
      req.body.bed_type !== undefined
        ? optionalString(req.body.bed_type) || 'Queen'
        : existing.bed_type;
    const amenities =
      req.body.amenities !== undefined
        ? JSON.stringify(parseAmenitiesInput(req.body.amenities))
        : existing.amenities;
    const description =
      req.body.description !== undefined
        ? optionalString(req.body.description)
        : existing.description;

    db.prepare(
      `UPDATE rooms
       SET room_number = ?, room_type = ?, floor = ?, nightly_price = ?, capacity = ?, status = ?, notes = ?,
           view_type = ?, bed_type = ?, amenities = ?, description = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      roomNumber,
      roomType,
      floor,
      nightlyPrice,
      capacity,
      status,
      notes,
      viewType,
      bedType,
      amenities,
      description,
      id
    );

    const updated = hydrateRoom(db.prepare('SELECT * FROM rooms WHERE id = ?').get(id));
    logActivity(req.user, 'room.updated', 'room', id, `Updated Room #${updated.room_number} details.`);
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

function updateRoomStatus(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Room ID');
    const existing = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'Room not found.');
    }

    const status = validateEnum(req.body.status, ROOM_STATUSES, 'Status');
    db.prepare(`UPDATE rooms SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
      status,
      id
    );

    const updated = hydrateRoom(db.prepare('SELECT * FROM rooms WHERE id = ?').get(id));
    logActivity(
      req.user,
      'room.status_updated',
      'room',
      id,
      `Changed Room #${updated.room_number} status from ${existing.status} to ${status}.`
    );
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

function deleteRoom(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Room ID');
    const existing = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'Room not found.');
    }

    const activeBooking = db
      .prepare(
        `SELECT id FROM bookings WHERE room_id = ? AND status IN ('confirmed', 'checked_in') LIMIT 1`
      )
      .get(id);
    if (activeBooking) {
      throw new AppError(409, 'Cannot delete a room that has active or upcoming bookings.');
    }

    db.prepare('DELETE FROM rooms WHERE id = ?').run(id);
    logActivity(req.user, 'room.deleted', 'room', id, `Deleted Room #${existing.room_number}.`);
    res.json({ message: 'Room deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listRooms,
  getRoom,
  createRoom,
  updateRoom,
  updateRoomStatus,
  deleteRoom,
};
