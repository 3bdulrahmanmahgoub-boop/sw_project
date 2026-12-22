const { db } = require('../db');
const { getLocalTodayString } = require('../utils/validation');

function addDays(dateStr, deltaDays) {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function getSummary(req, res, next) {
  try {
    const today = getLocalTodayString();
    const currentMonth = today.slice(0, 7);
    const next7Days = addDays(today, 7);

    const todayCheckIns = db
      .prepare(
        `SELECT b.id, b.check_in_date, b.check_out_date, b.status, b.payment_status, b.total_price,
                g.full_name AS guest_name, g.phone AS guest_phone, g.is_vip,
                r.room_number, r.room_type
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.check_in_date = ? AND b.status IN ('confirmed', 'checked_in')
         ORDER BY b.status ASC, r.room_number ASC`
      )
      .all(today);

    const todayCheckOuts = db
      .prepare(
        `SELECT b.id, b.check_in_date, b.check_out_date, b.status, b.payment_status, b.total_price,
                g.full_name AS guest_name, g.phone AS guest_phone, g.is_vip,
                r.room_number, r.room_type
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.check_out_date = ? AND b.status IN ('checked_in', 'checked_out')
         ORDER BY b.status ASC, r.room_number ASC`
      )
      .all(today);

    const upcomingArrivals = db
      .prepare(
        `SELECT b.id, b.check_in_date, b.check_out_date, b.nights, b.payment_status, b.total_price,
                g.full_name AS guest_name, g.phone AS guest_phone, g.is_vip,
                r.room_number, r.room_type
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.check_in_date > ? AND b.check_in_date <= ? AND b.status = 'confirmed'
         ORDER BY b.check_in_date ASC, r.room_number ASC
         LIMIT 8`
      )
      .all(today, next7Days);

    const roomCounts = db
      .prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available,
           SUM(CASE WHEN status = 'occupied' THEN 1 ELSE 0 END) AS occupied,
           SUM(CASE WHEN status = 'cleaning' THEN 1 ELSE 0 END) AS cleaning,
           SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) AS maintenance
         FROM rooms`
      )
      .get();

    const totalRooms = roomCounts.total || 0;
    const occupiedRooms = roomCounts.occupied || 0;
    const availableRooms = roomCounts.available || 0;
    const occupancyRate = totalRooms > 0 ? Number(((occupiedRooms / totalRooms) * 100).toFixed(1)) : 0;

    const monthRevenueRow = db
      .prepare(
        `SELECT
           COALESCE(SUM(total_price), 0) AS month_revenue,
           COUNT(*) AS month_bookings
         FROM bookings
         WHERE substr(check_in_date, 1, 7) = ?
           AND status != 'cancelled'`
      )
      .get(currentMonth);

    const vipInHouse = db
      .prepare(
        `SELECT COUNT(*) AS count
         FROM bookings b
         JOIN guests g ON g.id = b.guest_id
         WHERE b.status = 'checked_in' AND g.is_vip = 1`
      )
      .get().count;

    const unpaidStats = db
      .prepare(
        `SELECT COALESCE(SUM(total_price), 0) AS amount, COUNT(*) AS count
         FROM bookings
         WHERE status IN ('confirmed', 'checked_in')
           AND payment_status IN ('unpaid', 'partial')`
      )
      .get();

    const lateCheckOutsCount = db
      .prepare(
        `SELECT COUNT(*) AS count
         FROM bookings
         WHERE status = 'checked_in' AND check_out_date <= ?`
      )
      .get(today).count;

    const revenueByRoomType = db
      .prepare(
        `SELECT r.room_type AS roomType,
                COUNT(*) AS bookingsCount,
                ROUND(COALESCE(SUM(b.total_price), 0), 2) AS revenue
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         WHERE b.status != 'cancelled'
           AND substr(b.check_in_date, 1, 7) = ?
         GROUP BY r.room_type
         ORDER BY revenue DESC`
      )
      .all(currentMonth);

    // 14-day revenue and occupancy trend series ending today
    const windowStart = addDays(today, -13);
    const windowEnd = addDays(today, 1);

    const windowBookings = db
      .prepare(
        `SELECT check_in_date, check_out_date, nights, total_price
         FROM bookings
         WHERE status != 'cancelled'
           AND check_in_date < ?
           AND check_out_date > ?`
      )
      .all(windowEnd, windowStart);

    const chartData = [];
    for (let i = -13; i <= 0; i += 1) {
      const day = addDays(today, i);
      let dailyRevenue = 0;
      let occupiedOnDay = 0;

      for (const b of windowBookings) {
        if (b.check_in_date <= day && b.check_out_date > day) {
          occupiedOnDay += 1;
          dailyRevenue += b.nights > 0 ? b.total_price / b.nights : 0;
        }
      }

      const dayOccRate =
        totalRooms > 0 ? Number(((occupiedOnDay / totalRooms) * 100).toFixed(1)) : 0;

      chartData.push({
        date: day,
        label: day.slice(5),
        revenue: Number(dailyRevenue.toFixed(2)),
        occupiedRooms: occupiedOnDay,
        occupancyRate: dayOccRate,
      });
    }

    const pendingTasks = db
      .prepare(
        `SELECT COUNT(*) AS count
         FROM appointments
         WHERE scheduled_date = ? AND status IN ('pending', 'in_progress')`
      )
      .get(today).count;

    res.json({
      today,
      kpis: {
        checkInsToday: todayCheckIns.length,
        checkInsPending: todayCheckIns.filter((b) => b.status === 'confirmed').length,
        checkOutsToday: todayCheckOuts.length,
        checkOutsPending: todayCheckOuts.filter((b) => b.status === 'checked_in').length,
        occupancyRate,
        occupiedRooms,
        availableRooms,
        totalRooms,
        monthRevenue: Number((monthRevenueRow.month_revenue || 0).toFixed(2)),
        monthBookings: monthRevenueRow.month_bookings || 0,
        pendingTasksToday: pendingTasks,
        vipInHouse,
        unpaidActiveAmount: Number((unpaidStats.amount || 0).toFixed(2)),
        unpaidActiveCount: unpaidStats.count || 0,
        lateCheckOutsCount,
      },
      roomBreakdown: {
        available: availableRooms,
        occupied: occupiedRooms,
        cleaning: roomCounts.cleaning || 0,
        maintenance: roomCounts.maintenance || 0,
      },
      todayCheckIns,
      todayCheckOuts,
      upcomingArrivals,
      revenueByRoomType,
      chartData,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSummary,
};
