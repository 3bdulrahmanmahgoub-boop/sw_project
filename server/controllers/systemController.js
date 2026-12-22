const { db } = require('../db');
const { optionalString, getLocalTodayString } = require('../utils/validation');

function getNotifications(req, res, next) {
  try {
    const today = getLocalTodayString();

    const arrivalsToday = db
      .prepare(
        `SELECT b.id, b.check_in_date, g.full_name AS guest_name, r.room_number
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.check_in_date = ? AND b.status = 'confirmed'
         ORDER BY r.room_number ASC`
      )
      .all(today);

    const lateCheckOuts = db
      .prepare(
        `SELECT b.id, b.check_out_date, g.full_name AS guest_name, r.room_number
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.check_out_date <= ? AND b.status = 'checked_in'
         ORDER BY b.check_out_date ASC`
      )
      .all(today);

    const unpaidBookings = db
      .prepare(
        `SELECT b.id, b.total_price, b.payment_status, b.status, g.full_name AS guest_name, r.room_number
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.status IN ('confirmed', 'checked_in')
           AND b.payment_status IN ('unpaid', 'partial')
         ORDER BY b.check_in_date ASC
         LIMIT 8`
      )
      .all();

    const items = [];

    lateCheckOuts.forEach((b) => {
      const overdue = b.check_out_date < today;
      items.push({
        id: `late-${b.id}`,
        type: overdue ? 'danger' : 'warning',
        category: overdue ? 'Overdue Check-Out' : 'Check-Out Due Today',
        title: `Room #${b.room_number} — ${b.guest_name}`,
        subtitle: `Scheduled departure ${b.check_out_date}`,
        link: '/bookings',
      });
    });

    arrivalsToday.forEach((b) => {
      items.push({
        id: `arrival-${b.id}`,
        type: 'info',
        category: 'Arrival Today',
        title: `Room #${b.room_number} — ${b.guest_name}`,
        subtitle: `Confirmed booking #${b.id} awaiting check-in`,
        link: '/bookings',
      });
    });

    unpaidBookings.forEach((b) => {
      items.push({
        id: `unpaid-${b.id}`,
        type: 'warning',
        category: b.payment_status === 'unpaid' ? 'Unpaid Booking' : 'Partial Payment',
        title: `Booking #${b.id} (${b.guest_name})`,
        subtitle: `Room #${b.room_number} • Balance on $${Number(b.total_price).toFixed(2)}`,
        link: `/bookings/${b.id}/invoice`,
      });
    });

    res.json({
      count: items.length,
      summary: {
        arrivalsToday: arrivalsToday.length,
        lateCheckOuts: lateCheckOuts.length,
        unpaidBookings: unpaidBookings.length,
      },
      items,
    });
  } catch (err) {
    next(err);
  }
}

function globalSearch(req, res, next) {
  try {
    const q = optionalString(req.query.q);
    if (q.length < 2) {
      return res.json({ rooms: [], guests: [], bookings: [] });
    }

    const term = `%${q}%`;
    const numericId = /^\d+$/.test(q) ? Number(q) : -1;

    const rooms = db
      .prepare(
        `SELECT id, room_number, room_type, floor, status, nightly_price, view_type
         FROM rooms
         WHERE room_number LIKE ? OR room_type LIKE ? OR view_type LIKE ?
         ORDER BY room_number ASC
         LIMIT 5`
      )
      .all(term, term, term);

    const guests = db
      .prepare(
        `SELECT id, full_name, email, phone, is_vip
         FROM guests
         WHERE full_name LIKE ? OR email LIKE ? OR phone LIKE ? OR id_number LIKE ?
         ORDER BY full_name ASC
         LIMIT 5`
      )
      .all(term, term, term, term);

    const bookings = db
      .prepare(
        `SELECT b.id, b.check_in_date, b.check_out_date, b.status, b.total_price,
                g.full_name AS guest_name, r.room_number
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.id = ? OR g.full_name LIKE ? OR r.room_number LIKE ?
         ORDER BY b.check_in_date DESC
         LIMIT 5`
      )
      .all(numericId, term, term);

    return res.json({ rooms, guests, bookings });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getNotifications,
  globalSearch,
};
