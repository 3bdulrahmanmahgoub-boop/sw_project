const { db } = require('../db');

function logActivity(user, action, entityType, entityId, description) {
  try {
    db.prepare(
      `INSERT INTO activity_logs (user_id, user_name, user_role, action, entity_type, entity_id, description)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      user?.id || null,
      user?.name || 'System',
      user?.role || 'system',
      action,
      entityType,
      entityId || null,
      description
    );
  } catch (err) {
    console.error('Failed to write activity log:', err.message);
  }
}

module.exports = {
  logActivity,
};
