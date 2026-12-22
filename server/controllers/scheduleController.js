const { db } = require('../db');
const { AppError } = require('../middleware/errorHandler');
const {
  requireString,
  optionalString,
  parsePositiveInt,
  validateEnum,
  validateDateString,
  validateTimeString,
  getLocalTodayString,
  parsePagination,
} = require('../utils/validation');
const { logActivity } = require('../utils/activityLogger');

const TASK_TYPES = ['housekeeping', 'maintenance'];
const TASK_STATUSES = ['pending', 'in_progress', 'completed', 'cancelled'];
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function getMonthBounds(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    month: monthStr,
    daysInMonth: lastDay,
    startDate: `${monthStr}-01`,
    endDate: `${monthStr}-${String(lastDay).padStart(2, '0')}`,
  };
}

function getMonthlySchedule(req, res, next) {
  try {
    const monthParam = optionalString(req.query.month) || getLocalTodayString().slice(0, 7);
    if (!MONTH_RE.test(monthParam)) {
      throw new AppError(400, 'Month must use YYYY-MM format.');
    }

    const { daysInMonth, startDate, endDate } = getMonthBounds(monthParam);

    const rooms = db
      .prepare('SELECT id, room_number, room_type, floor, status FROM rooms ORDER BY room_number ASC')
      .all();

    const bookings = db
      .prepare(
        `SELECT b.id, b.room_id, b.guest_id, b.check_in_date, b.check_out_date, b.status, b.payment_status,
                g.full_name AS guest_name
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         WHERE b.status != 'cancelled'
           AND b.check_in_date <= ?
           AND b.check_out_date > ?
         ORDER BY b.check_in_date ASC`
      )
      .all(endDate, startDate);

    const appointments = db
      .prepare(
        `SELECT a.*, r.room_number, r.room_type
         FROM appointments a
         JOIN rooms r ON r.id = a.room_id
         WHERE a.scheduled_date BETWEEN ? AND ?
         ORDER BY a.scheduled_date ASC, a.scheduled_time ASC`
      )
      .all(startDate, endDate);

    res.json({
      month: monthParam,
      daysInMonth,
      startDate,
      endDate,
      rooms,
      bookings,
      appointments,
    });
  } catch (err) {
    next(err);
  }
}

function listAppointments(req, res, next) {
  try {
    const search = optionalString(req.query.search);
    const taskType = optionalString(req.query.task_type);
    const status = optionalString(req.query.status);
    const date = optionalString(req.query.date);

    const where = [];
    const params = [];

    if (search) {
      where.push('(a.title LIKE ? OR a.staff_name LIKE ? OR r.room_number LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }
    if (taskType) {
      validateEnum(taskType, TASK_TYPES, 'Task type');
      where.push('a.task_type = ?');
      params.push(taskType);
    }
    if (status) {
      validateEnum(status, TASK_STATUSES, 'Status');
      where.push('a.status = ?');
      params.push(status);
    }
    if (date) {
      validateDateString(date, 'Date');
      where.push('a.scheduled_date = ?');
      params.push(date);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const { page, limit, offset } = parsePagination(req.query);

    const total = db
      .prepare(
        `SELECT COUNT(*) AS count
         FROM appointments a
         JOIN rooms r ON r.id = a.room_id
         ${whereSql}`
      )
      .get(...params).count;

    const items = db
      .prepare(
        `SELECT a.*, r.room_number, r.room_type
         FROM appointments a
         JOIN rooms r ON r.id = a.room_id
         ${whereSql}
         ORDER BY a.scheduled_date DESC, a.scheduled_time ASC
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    res.json({
      data: items,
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

function createAppointment(req, res, next) {
  try {
    const roomId = parsePositiveInt(req.body.room_id, 'Room');
    const taskType = validateEnum(req.body.task_type, TASK_TYPES, 'Task type');
    const title = requireString(req.body.title, 'Title');
    const scheduledDate = validateDateString(req.body.scheduled_date, 'Scheduled date');
    const scheduledTime = validateTimeString(req.body.scheduled_time, 'Scheduled time');
    const staffName = requireString(req.body.staff_name, 'Staff member');
    const status = req.body.status
      ? validateEnum(req.body.status, TASK_STATUSES, 'Status')
      : 'pending';
    const notes = optionalString(req.body.notes);

    const room = db.prepare('SELECT id, room_number FROM rooms WHERE id = ?').get(roomId);
    if (!room) {
      throw new AppError(404, 'Selected room does not exist.');
    }

    const info = db
      .prepare(
        `INSERT INTO appointments
           (room_id, task_type, title, scheduled_date, scheduled_time, staff_name, status, notes, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(roomId, taskType, title, scheduledDate, scheduledTime, staffName, status, notes, req.user.id);

    const created = db
      .prepare(
        `SELECT a.*, r.room_number, r.room_type
         FROM appointments a
         JOIN rooms r ON r.id = a.room_id
         WHERE a.id = ?`
      )
      .get(info.lastInsertRowid);

    logActivity(
      req.user,
      'appointment.created',
      'appointment',
      created.id,
      `Assigned ${taskType} "${title}" on Room #${room.room_number} to ${staffName}.`
    );

    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
}

function updateAppointment(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Appointment ID');
    const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'Appointment not found.');
    }

    const roomId =
      req.body.room_id !== undefined
        ? parsePositiveInt(req.body.room_id, 'Room')
        : existing.room_id;
    const taskType =
      req.body.task_type !== undefined
        ? validateEnum(req.body.task_type, TASK_TYPES, 'Task type')
        : existing.task_type;
    const title =
      req.body.title !== undefined ? requireString(req.body.title, 'Title') : existing.title;
    const scheduledDate =
      req.body.scheduled_date !== undefined
        ? validateDateString(req.body.scheduled_date, 'Scheduled date')
        : existing.scheduled_date;
    const scheduledTime =
      req.body.scheduled_time !== undefined
        ? validateTimeString(req.body.scheduled_time, 'Scheduled time')
        : existing.scheduled_time;
    const staffName =
      req.body.staff_name !== undefined
        ? requireString(req.body.staff_name, 'Staff member')
        : existing.staff_name;
    const status =
      req.body.status !== undefined
        ? validateEnum(req.body.status, TASK_STATUSES, 'Status')
        : existing.status;
    const notes = req.body.notes !== undefined ? optionalString(req.body.notes) : existing.notes;

    const room = db.prepare('SELECT id, room_number FROM rooms WHERE id = ?').get(roomId);
    if (!room) {
      throw new AppError(404, 'Selected room does not exist.');
    }

    db.prepare(
      `UPDATE appointments
       SET room_id = ?, task_type = ?, title = ?, scheduled_date = ?, scheduled_time = ?,
           staff_name = ?, status = ?, notes = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(roomId, taskType, title, scheduledDate, scheduledTime, staffName, status, notes, id);

    const updated = db
      .prepare(
        `SELECT a.*, r.room_number, r.room_type
         FROM appointments a
         JOIN rooms r ON r.id = a.room_id
         WHERE a.id = ?`
      )
      .get(id);

    logActivity(
      req.user,
      'appointment.updated',
      'appointment',
      id,
      `Updated task "${title}" on Room #${room.room_number} (${status}).`
    );

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

function deleteAppointment(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'Appointment ID');
    const existing = db.prepare('SELECT id, title FROM appointments WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'Appointment not found.');
    }
    db.prepare('DELETE FROM appointments WHERE id = ?').run(id);
    logActivity(req.user, 'appointment.deleted', 'appointment', id, `Deleted task "${existing.title}".`);
    res.json({ message: 'Appointment deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMonthlySchedule,
  listAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
};
