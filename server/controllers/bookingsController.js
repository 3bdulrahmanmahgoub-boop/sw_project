const { db } = require('../db');
const { AppError } = require('../middleware/errorHandler');
const {
  optionalString,
  parsePositiveInt,
  parseNonNegativeNumber,
  validateEnum,
  validateDateString,
  diffNights,
  parsePagination,
  parseSort,
} = require('../utils/validation');
const { logActivity } = require('../utils/activityLogger');

const BOOKING_STATUSES = ['confirmed', 'checked_in', 'checked_out', 'cancelled'];
const PAYMENT_STATUSES = ['unpaid', 'partial', 'paid'];
const PAYMENT_METHODS = ['cash', 'card', 'bank_transfer', 'corporate'];

const EXTRA_SERVICES_CATALOG = {
  breakfast: { key: 'breakfast', label: 'Daily Breakfast', price: 18 },
  laundry: { key: 'laundry', label: 'Express Laundry', price: 25 },
  airport_pickup: { key: 'airport_pickup', label: 'Airport Pickup', price: 45 },
};

const SORT_COLUMNS = {
  id: 'b.id',
  guest_name: 'g.full_name',
  room_number: 'r.room_number',
  check_in_date: 'b.check_in_date',
  check_out_date: 'b.check_out_date',
  total_price: 'b.total_price',
  status: 'b.status',
  payment_status: 'b.payment_status',
};

const BOOKING_SELECT = `
  SELECT b.*,
         g.full_name AS guest_name, g.email AS guest_email, g.phone AS guest_phone,
         g.id_number AS guest_id_number, g.id_type AS guest_id_type, g.nationality AS guest_nationality,
         g.is_vip AS guest_is_vip,
         r.room_number, r.room_type, r.nightly_price, r.status AS room_status,
         r.floor AS room_floor, r.view_type AS room_view_type, r.bed_type AS room_bed_type
  FROM bookings b
  JOIN guests g ON g.id = b.guest_id
  JOIN rooms r ON r.id = b.room_id
`;

function hydrateBooking(row) {
  if (!row) return row;
  let extraServices = [];
  try {
    extraServices = JSON.parse(row.extra_services || '[]');
    if (!Array.isArray(extraServices)) extraServices = [];
  } catch {
    extraServices = [];
  }
  const roomSubtotal = Number(((row.nights || 0) * (row.nightly_price || 0)).toFixed(2));
  return {
    ...row,
    extra_services: extraServices,
    room_subtotal: roomSubtotal,
  };
}

function resolveExtraServices(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const resolved = [];
  for (const item of input) {
    const key = typeof item === 'string' ? item : item?.key;
    if (key && EXTRA_SERVICES_CATALOG[key] && !seen.has(key)) {
      seen.add(key);
      resolved.push(EXTRA_SERVICES_CATALOG[key]);
    }
  }
  return resolved;
}

function getConfiguredTaxRate() {
  const row = db.prepare('SELECT tax_rate FROM settings WHERE id = 1').get();
  return row ? Number(row.tax_rate || 0) : 0;
}

function recordBookingEvent(bookingId, status, note, actorName) {
  db.prepare(
    `INSERT INTO booking_events (booking_id, status, note, actor_name)
     VALUES (?, ?, ?, ?)`
  ).run(bookingId, status, note || '', actorName || 'System');
}

function findOverlappingBooking(roomId, checkInDate, checkOutDate, excludeId = null) {
  const params = [roomId, checkOutDate, checkInDate];
  let excludeClause = '';
  if (excludeId !== null) {
    excludeClause = 'AND id != ?';
    params.push(excludeId);
  }

  return db
    .prepare(
      `SELECT id, check_in_date, check_out_date
       FROM bookings
       WHERE room_id = ?
         AND status != 'cancelled'
         AND check_in_date < ?
         AND check_out_date > ?
         ${excludeClause}
       LIMIT 1`
    )
    .get(...params);
}

function listBookings(req, res, next) {
  try {
    const search = optionalString(req.query.search);
    const status = optionalString(req.query.status);
    const paymentStatus = optionalString(req.query.payment_status);
    const paymentMethod = optionalString(req.query.payment_method);
    const fromDate = optionalString(req.query.from_date);
    const toDate = optionalString(req.query.to_date);
    const orderSql = parseSort(req.query, SORT_COLUMNS, 'b.check_in_date DESC, b.id DESC');

    const where = [];
    const params = [];

    if (search) {
      where.push('(g.full_name LIKE ? OR r.room_number LIKE ? OR g.phone LIKE ? OR CAST(b.id AS TEXT) = ?)');
      const term = `%${search}%`;
      params.push(term, term, term, search);
    }
    if (status) {
      validateEnum(status, BOOKING_STATUSES, 'Booking status');
      where.push('b.status = ?');
      params.push(status);
    }
    if (paymentStatus) {
      validateEnum(paymentStatus, PAYMENT_STATUSES, 'Payment status');
      where.push('b.payment_status = ?');
      params.push(paymentStatus);
    }
    if (paymentMethod) {
      validateEnum(paymentMethod, PAYMENT_METHODS, 'Payment method');
      where.push('b.payment_method = ?');
      params.push(paymentMethod);
    }
    if (fromDate) {
      validateDateString(fromDate, 'From date');
      where.push('b.check_out_date >= ?');
      params.push(fromDate);
    }
    if (toDate) {
      validateDateString(toDate, 'To date');
      where.push('b.check_in_date <= ?');
      params.push(toDate);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const { page, limit, offset } = parsePagination(req.query);

    const total = db
      .prepare(
        `SELECT COUNT(*) AS count
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         JOIN rooms r ON r.id = b.room_id
         ${whereSql}`
      )
      .get(...params).count;

    const bookings = db
      .prepare(
        `${BOOKING_SELECT}
         ${whereSql}
         ORDER BY ${orderSql}
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset)
      .map(hydrateBooking);

    res.json({
      data: bookings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

function getBooking(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Booking ID');
    const row = db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id);
    if (!row) {
      throw new AppError(404, 'Booking not found.');
    }
    const events = db
      .prepare('SELECT * FROM booking_events WHERE booking_id = ? ORDER BY created_at ASC, id ASC')
      .all(id);

    res.json({ data: { ...hydrateBooking(row), events } });
  } catch (err) {
    next(err);
  }
}

function getBookingInvoice(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Booking ID');
    const row = db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id);
    if (!row) {
      throw new AppError(404, 'Booking not found.');
    }
    const hotel = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    const events = db
      .prepare('SELECT * FROM booking_events WHERE booking_id = ? ORDER BY created_at ASC, id ASC')
      .all(id);

    res.json({
      data: {
        booking: hydrateBooking(row),
        hotel,
        events,
      },
    });
  } catch (err) {
    next(err);
  }
}

function computePricing({ nights, nightlyPrice, extraServices, discountAmount, taxRate }) {
  const roomSubtotal = nights * nightlyPrice;
  const extrasTotal = extraServices.reduce((sum, s) => sum + Number(s.price || 0), 0);
  const gross = roomSubtotal + extrasTotal;
  const cappedDiscount = Math.min(discountAmount, gross);
  const taxable = Math.max(0, gross - cappedDiscount);
  const taxAmount = Number((taxable * (taxRate / 100)).toFixed(2));
  const totalPrice = Number((taxable + taxAmount).toFixed(2));
  return {
    extrasTotal: Number(extrasTotal.toFixed(2)),
    discountAmount: Number(cappedDiscount.toFixed(2)),
    taxRate,
    taxAmount,
    totalPrice,
  };
}

function createBooking(req, res, next) {
  try {
    const guestId = parsePositiveInt(req.body.guest_id, 'Guest');
    const roomId = parsePositiveInt(req.body.room_id, 'Room');
    const checkInDate = validateDateString(req.body.check_in_date, 'Check-in date');
    const checkOutDate = validateDateString(req.body.check_out_date, 'Check-out date');
    const paymentStatus = req.body.payment_status
      ? validateEnum(req.body.payment_status, PAYMENT_STATUSES, 'Payment status')
      : 'unpaid';
    const paymentMethod = req.body.payment_method
      ? validateEnum(req.body.payment_method, PAYMENT_METHODS, 'Payment method')
      : 'card';
    const guestsCount =
      req.body.guests_count !== undefined
        ? parsePositiveInt(req.body.guests_count, 'Number of guests')
        : 1;
    const discountAmount =
      req.body.discount_amount !== undefined
        ? parseNonNegativeNumber(req.body.discount_amount, 'Discount')
        : 0;
    const extraServices = resolveExtraServices(req.body.extra_services);
    const notes = optionalString(req.body.notes);

    const guest = db.prepare('SELECT id, full_name FROM guests WHERE id = ?').get(guestId);
    if (!guest) {
      throw new AppError(404, 'Selected guest does not exist.');
    }

    const room = db
      .prepare('SELECT id, room_number, nightly_price, capacity, status FROM rooms WHERE id = ?')
      .get(roomId);
    if (!room) {
      throw new AppError(404, 'Selected room does not exist.');
    }
    if (guestsCount > room.capacity) {
      throw new AppError(
        400,
        `Room #${room.room_number} supports up to ${room.capacity} guests.`
      );
    }

    const nights = diffNights(checkInDate, checkOutDate);
    const conflict = findOverlappingBooking(roomId, checkInDate, checkOutDate);
    if (conflict) {
      throw new AppError(
        409,
        `Room ${room.room_number} is already booked from ${conflict.check_in_date} to ${conflict.check_out_date}.`
      );
    }

    const taxRate = getConfiguredTaxRate();
    const pricing = computePricing({
      nights,
      nightlyPrice: room.nightly_price,
      extraServices,
      discountAmount,
      taxRate,
    });

    const info = db
      .prepare(
        `INSERT INTO bookings
           (guest_id, room_id, check_in_date, check_out_date, nights, guests_count,
            extra_services, extras_total, discount_amount, tax_rate, tax_amount,
            total_price, status, payment_status, payment_method, notes, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?, ?, ?)`
      )
      .run(
        guestId,
        roomId,
        checkInDate,
        checkOutDate,
        nights,
        guestsCount,
        JSON.stringify(extraServices),
        pricing.extrasTotal,
        pricing.discountAmount,
        pricing.taxRate,
        pricing.taxAmount,
        pricing.totalPrice,
        paymentStatus,
        paymentMethod,
        notes,
        req.user.id
      );

    const bookingId = Number(info.lastInsertRowid);
    recordBookingEvent(
      bookingId,
      'confirmed',
      `Reservation created for ${nights} nights (${checkInDate} → ${checkOutDate})`,
      req.user.name
    );
    logActivity(
      req.user,
      'booking.created',
      'booking',
      bookingId,
      `Created reservation #${bookingId} for ${guest.full_name} in Room #${room.room_number} ($${pricing.totalPrice}).`
    );

    const created = hydrateBooking(db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(bookingId));
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
}

function updateBooking(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Booking ID');
    const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'Booking not found.');
    }

    const guestId =
      req.body.guest_id !== undefined
        ? parsePositiveInt(req.body.guest_id, 'Guest')
        : existing.guest_id;
    const roomId =
      req.body.room_id !== undefined
        ? parsePositiveInt(req.body.room_id, 'Room')
        : existing.room_id;
    const checkInDate =
      req.body.check_in_date !== undefined
        ? validateDateString(req.body.check_in_date, 'Check-in date')
        : existing.check_in_date;
    const checkOutDate =
      req.body.check_out_date !== undefined
        ? validateDateString(req.body.check_out_date, 'Check-out date')
        : existing.check_out_date;
    const paymentStatus =
      req.body.payment_status !== undefined
        ? validateEnum(req.body.payment_status, PAYMENT_STATUSES, 'Payment status')
        : existing.payment_status;
    const paymentMethod =
      req.body.payment_method !== undefined
        ? validateEnum(req.body.payment_method, PAYMENT_METHODS, 'Payment method')
        : existing.payment_method || 'card';
    const guestsCount =
      req.body.guests_count !== undefined
        ? parsePositiveInt(req.body.guests_count, 'Number of guests')
        : existing.guests_count || 1;
    const discountAmount =
      req.body.discount_amount !== undefined
        ? parseNonNegativeNumber(req.body.discount_amount, 'Discount')
        : Number(existing.discount_amount || 0);
    const extraServices =
      req.body.extra_services !== undefined
        ? resolveExtraServices(req.body.extra_services)
        : JSON.parse(existing.extra_services || '[]');
    const notes = req.body.notes !== undefined ? optionalString(req.body.notes) : existing.notes;

    const datesOrRoomChanged =
      roomId !== existing.room_id ||
      checkInDate !== existing.check_in_date ||
      checkOutDate !== existing.check_out_date;

    if (datesOrRoomChanged && (existing.status === 'checked_out' || existing.status === 'cancelled')) {
      throw new AppError(400, 'Cannot modify dates or room for a checked-out or cancelled booking.');
    }

    const guest = db.prepare('SELECT id, full_name FROM guests WHERE id = ?').get(guestId);
    if (!guest) {
      throw new AppError(404, 'Selected guest does not exist.');
    }

    const room = db
      .prepare('SELECT id, room_number, nightly_price, capacity FROM rooms WHERE id = ?')
      .get(roomId);
    if (!room) {
      throw new AppError(404, 'Selected room does not exist.');
    }
    if (guestsCount > room.capacity) {
      throw new AppError(
        400,
        `Room #${room.room_number} supports up to ${room.capacity} guests.`
      );
    }

    const nights = diffNights(checkInDate, checkOutDate);
    if (existing.status !== 'cancelled') {
      const conflict = findOverlappingBooking(roomId, checkInDate, checkOutDate, id);
      if (conflict) {
        throw new AppError(
          409,
          `Room ${room.room_number} is already booked from ${conflict.check_in_date} to ${conflict.check_out_date}.`
        );
      }
    }

    const taxRate = Number(existing.tax_rate ?? getConfiguredTaxRate());
    const pricing = computePricing({
      nights,
      nightlyPrice: room.nightly_price,
      extraServices,
      discountAmount,
      taxRate,
    });

    db.prepare(
      `UPDATE bookings
       SET guest_id = ?, room_id = ?, check_in_date = ?, check_out_date = ?,
           nights = ?, guests_count = ?, extra_services = ?, extras_total = ?,
           discount_amount = ?, tax_rate = ?, tax_amount = ?, total_price = ?,
           payment_status = ?, payment_method = ?, notes = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      guestId,
      roomId,
      checkInDate,
      checkOutDate,
      nights,
      guestsCount,
      JSON.stringify(extraServices),
      pricing.extrasTotal,
      pricing.discountAmount,
      pricing.taxRate,
      pricing.taxAmount,
      pricing.totalPrice,
      paymentStatus,
      paymentMethod,
      notes,
      id
    );

    recordBookingEvent(
      id,
      'updated',
      `Reservation details updated (Total $${pricing.totalPrice}, payment ${paymentStatus})`,
      req.user.name
    );
    logActivity(
      req.user,
      'booking.updated',
      'booking',
      id,
      `Updated booking #${id} for ${guest.full_name} (Room #${room.room_number}, $${pricing.totalPrice}).`
    );

    const updated = hydrateBooking(db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id));
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

const runCheckIn = db.transaction((bookingId, actorName) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  if (!booking) {
    throw new AppError(404, 'Booking not found.');
  }
  if (booking.status !== 'confirmed') {
    throw new AppError(400, `Only confirmed bookings can be checked in (current: ${booking.status}).`);
  }

  const room = db.prepare('SELECT id, room_number, status FROM rooms WHERE id = ?').get(booking.room_id);
  if (!room) {
    throw new AppError(404, 'Assigned room not found.');
  }
  if (room.status === 'maintenance') {
    throw new AppError(409, `Room ${room.room_number} is currently under maintenance.`);
  }
  if (room.status === 'occupied') {
    throw new AppError(409, `Room ${room.room_number} is still marked occupied. Check out the previous guest first.`);
  }

  db.prepare(`UPDATE bookings SET status = 'checked_in', updated_at = datetime('now') WHERE id = ?`).run(
    bookingId
  );
  db.prepare(`UPDATE rooms SET status = 'occupied', updated_at = datetime('now') WHERE id = ?`).run(
    booking.room_id
  );
  recordBookingEvent(bookingId, 'checked_in', `Checked into Room #${room.room_number}`, actorName);
});

const runCheckOut = db.transaction((bookingId, actorName) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  if (!booking) {
    throw new AppError(404, 'Booking not found.');
  }
  if (booking.status !== 'checked_in') {
    throw new AppError(400, `Only checked-in bookings can be checked out (current: ${booking.status}).`);
  }

  const room = db.prepare('SELECT room_number FROM rooms WHERE id = ?').get(booking.room_id);

  db.prepare(`UPDATE bookings SET status = 'checked_out', updated_at = datetime('now') WHERE id = ?`).run(
    bookingId
  );
  db.prepare(`UPDATE rooms SET status = 'cleaning', updated_at = datetime('now') WHERE id = ?`).run(
    booking.room_id
  );
  recordBookingEvent(
    bookingId,
    'checked_out',
    `Checked out of Room #${room ? room.room_number : booking.room_id}; room queued for cleaning`,
    actorName
  );
});

function checkInBooking(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Booking ID');
    runCheckIn(id, req.user.name);
    const updated = hydrateBooking(db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id));
    logActivity(
      req.user,
      'booking.checked_in',
      'booking',
      id,
      `Checked in ${updated.guest_name} to Room #${updated.room_number}.`
    );
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

function checkOutBooking(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Booking ID');
    runCheckOut(id, req.user.name);
    const updated = hydrateBooking(db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id));
    logActivity(
      req.user,
      'booking.checked_out',
      'booking',
      id,
      `Checked out ${updated.guest_name} from Room #${updated.room_number}.`
    );
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

function cancelBooking(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Booking ID');
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
    if (!booking) {
      throw new AppError(404, 'Booking not found.');
    }
    if (booking.status !== 'confirmed') {
      throw new AppError(400, `Cannot cancel a booking with status '${booking.status}'.`);
    }

    db.prepare(`UPDATE bookings SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?`).run(id);
    recordBookingEvent(id, 'cancelled', 'Reservation cancelled', req.user.name);
    const updated = hydrateBooking(db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(id));
    logActivity(
      req.user,
      'booking.cancelled',
      'booking',
      id,
      `Cancelled booking #${id} for ${updated.guest_name} (Room #${updated.room_number}).`
    );
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listBookings,
  getBooking,
  getBookingInvoice,
  createBooking,
  updateBooking,
  checkInBooking,
  checkOutBooking,
  cancelBooking,
};
