const { db } = require('../db');
const { optionalString, parsePagination } = require('../utils/validation');

function listActivityLogs(req, res, next) {
  try {
    const search = optionalString(req.query.search);
    const entityType = optionalString(req.query.entity_type);
    const where = [];
    const params = [];

    if (search) {
      where.push('(user_name LIKE ? OR action LIKE ? OR description LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }
    if (entityType) {
      where.push('entity_type = ?');
      params.push(entityType);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const { page, limit, offset } = parsePagination(req.query);

    const total = db
      .prepare(`SELECT COUNT(*) AS count FROM activity_logs ${whereSql}`)
      .get(...params).count;

    const logs = db
      .prepare(
        `SELECT * FROM activity_logs
         ${whereSql}
         ORDER BY created_at DESC, id DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    res.json({
      data: logs,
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

module.exports = {
  listActivityLogs,
};
