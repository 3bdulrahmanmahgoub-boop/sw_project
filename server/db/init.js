require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });
const { db, initDatabase } = require('./index');

const reset = process.argv.includes('--reset');
const result = initDatabase({ reset });

const counts = {
  users: db.prepare('SELECT COUNT(*) AS c FROM users').get().c,
  rooms: db.prepare('SELECT COUNT(*) AS c FROM rooms').get().c,
  guests: db.prepare('SELECT COUNT(*) AS c FROM guests').get().c,
  bookings: db.prepare('SELECT COUNT(*) AS c FROM bookings').get().c,
  appointments: db.prepare('SELECT COUNT(*) AS c FROM appointments').get().c,
  booking_events: db.prepare('SELECT COUNT(*) AS c FROM booking_events').get().c,
  activity_logs: db.prepare('SELECT COUNT(*) AS c FROM activity_logs').get().c,
};

console.log(`Database ready at: ${result.dbFile}`);
console.log(`Seeded sample data: ${result.seeded ? 'yes' : 'already populated'}`);
console.table(counts);
