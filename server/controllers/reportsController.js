const { db } = require('../db');
const { AppError } = require('../middleware/errorHandler');
const {
  optionalString,
  validateEnum,
  validateDateString,
  getLocalTodayString,
} = require('../utils/validation');

function addDays(dateStr, deltaDays) {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function parseReportFilters(query) {
  const today = getLocalTodayString();
  const groupBy = optionalString(query.groupBy) || 'day';
  validateEnum(groupBy, ['day', 'month'], 'groupBy');

  const startDate = optionalString(query.startDate) || addDays(today, -30);
  const endDate = optionalString(query.endDate) || addDays(today, 30);
  validateDateString(startDate, 'startDate');
  validateDateString(endDate, 'endDate');

  if (endDate < startDate) {
    throw new AppError(400, 'End date cannot be earlier than start date.');
  }

  return { groupBy, startDate, endDate };
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getSalesReport(req, res, next) {
  try {
    const { groupBy, startDate, endDate } = parseReportFilters(req.query);
    const periodExpr =
      groupBy === 'month' ? "substr(b.check_in_date, 1, 7)" : 'b.check_in_date';

    const timeline = db
      .prepare(
        `SELECT ${periodExpr} AS period,
                COUNT(*) AS bookingsCount,
                COALESCE(SUM(b.nights), 0) AS nights,
                ROUND(COALESCE(SUM(b.total_price), 0), 2) AS revenue
         FROM bookings b
         WHERE b.status != 'cancelled'
           AND b.check_in_date BETWEEN ? AND ?
         GROUP BY period
         ORDER BY period ASC`
      )
      .all(startDate, endDate);

    const byRoomType = db
      .prepare(
        `SELECT r.room_type AS roomType,
                COUNT(*) AS bookingsCount,
                COALESCE(SUM(b.nights), 0) AS nights,
                ROUND(COALESCE(SUM(b.total_price), 0), 2) AS revenue
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         WHERE b.status != 'cancelled'
           AND b.check_in_date BETWEEN ? AND ?
         GROUP BY r.room_type
         ORDER BY revenue DESC`
      )
      .all(startDate, endDate);

    const paymentRows = db
      .prepare(
        `SELECT b.payment_status AS paymentStatus,
                COUNT(*) AS bookingsCount,
                ROUND(COALESCE(SUM(b.total_price), 0), 2) AS amount
         FROM bookings b
         WHERE b.status != 'cancelled'
           AND b.check_in_date BETWEEN ? AND ?
         GROUP BY b.payment_status`
      )
      .all(startDate, endDate);

    const paymentMap = new Map(paymentRows.map((r) => [r.paymentStatus, r]));
    const paymentSummary = ['paid', 'partial', 'unpaid'].map((status) => ({
      paymentStatus: status,
      bookingsCount: paymentMap.get(status)?.bookingsCount || 0,
      amount: paymentMap.get(status)?.amount || 0,
    }));

    const totalsRow = db
      .prepare(
        `SELECT COUNT(*) AS totalBookings,
                COALESCE(SUM(nights), 0) AS totalNights,
                ROUND(COALESCE(SUM(total_price), 0), 2) AS totalRevenue,
                ROUND(COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_price ELSE 0 END), 0), 2) AS paidRevenue
         FROM bookings
         WHERE status != 'cancelled'
           AND check_in_date BETWEEN ? AND ?`
      )
      .get(startDate, endDate);

    const totalBookings = totalsRow.totalBookings || 0;
    const totalRevenue = totalsRow.totalRevenue || 0;
    const paidRevenue = totalsRow.paidRevenue || 0;

    res.json({
      filters: { groupBy, startDate, endDate },
      totals: {
        totalBookings,
        totalNights: totalsRow.totalNights || 0,
        totalRevenue,
        paidRevenue,
        outstandingRevenue: Number((totalRevenue - paidRevenue).toFixed(2)),
        averageBookingValue:
          totalBookings > 0 ? Number((totalRevenue / totalBookings).toFixed(2)) : 0,
      },
      timeline,
      byRoomType,
      paymentSummary,
    });
  } catch (err) {
    next(err);
  }
}

function exportSalesCsv(req, res, next) {
  try {
    const { startDate, endDate } = parseReportFilters(req.query);

    const rows = db
      .prepare(
        `SELECT b.id, g.full_name AS guest_name, r.room_number, r.room_type,
                b.check_in_date, b.check_out_date, b.nights, b.total_price,
                b.status, b.payment_status
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.status != 'cancelled'
           AND b.check_in_date BETWEEN ? AND ?
         ORDER BY b.check_in_date ASC, b.id ASC`
      )
      .all(startDate, endDate);

    const headers = [
      'Booking ID',
      'Guest Name',
      'Room Number',
      'Room Type',
      'Check-In',
      'Check-Out',
      'Nights',
      'Total Price',
      'Booking Status',
      'Payment Status',
    ];

    const lines = [headers.map(escapeCsvCell).join(',')];
    for (const row of rows) {
      lines.push(
        [
          row.id,
          row.guest_name,
          row.room_number,
          row.room_type,
          row.check_in_date,
          row.check_out_date,
          row.nights,
          row.total_price.toFixed(2),
          row.status,
          row.payment_status,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    const csv = lines.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="hotel-sales-${startDate}-to-${endDate}.csv"`
    );
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSalesReport,
  exportSalesCsv,
};
