require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { db, initDatabase } = require('./db');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const roomsRoutes = require('./routes/roomsRoutes');
const bookingsRoutes = require('./routes/bookingsRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const reportsRoutes = require('./routes/reportsRoutes');
const guestsRoutes = require('./routes/guestsRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const usersRoutes = require('./routes/usersRoutes');
const activityRoutes = require('./routes/activityRoutes');
const systemRoutes = require('./routes/systemRoutes');

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  const row = db.prepare('SELECT 1 AS ok').get();
  res.json({ status: 'ok', db: row && row.ok === 1 ? 'connected' : 'unknown' });
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/rooms', roomsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api', scheduleRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/guests', guestsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/activity-logs', activityRoutes);
app.use('/api', systemRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Hotel Management API listening on http://localhost:${PORT}`);
});
