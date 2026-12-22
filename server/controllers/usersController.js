const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { AppError } = require('../middleware/errorHandler');
const { requireString, parsePositiveInt, validateEnum } = require('../utils/validation');
const { logActivity } = require('../utils/activityLogger');

const ROLES = ['admin', 'receptionist'];

function listUsers(req, res, next) {
  try {
    const users = db
      .prepare('SELECT id, name, email, role, created_at FROM users ORDER BY id ASC')
      .all();
    res.json({ data: users });
  } catch (err) {
    next(err);
  }
}

function createUser(req, res, next) {
  try {
    const name = requireString(req.body.name, 'Full name');
    const email = requireString(req.body.email, 'Email').toLowerCase();
    const password = requireString(req.body.password, 'Password');
    if (password.length < 6) {
      throw new AppError(400, 'Password must be at least 6 characters.');
    }
    const role = validateEnum(req.body.role || 'receptionist', ROLES, 'Role');
    const passwordHash = bcrypt.hashSync(password, 10);

    const info = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);

    const created = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(info.lastInsertRowid);

    logActivity(req.user, 'user.created', 'user', created.id, `Created ${role} account for ${name} (${email}).`);
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
}

function updateUser(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'User ID');
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'User not found.');
    }

    const name = req.body.name !== undefined ? requireString(req.body.name, 'Full name') : existing.name;
    const email =
      req.body.email !== undefined
        ? requireString(req.body.email, 'Email').toLowerCase()
        : existing.email;
    const role =
      req.body.role !== undefined ? validateEnum(req.body.role, ROLES, 'Role') : existing.role;

    if (existing.role === 'admin' && role !== 'admin') {
      const adminCount = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get().c;
      if (adminCount <= 1) {
        throw new AppError(409, 'Cannot demote the last remaining administrator.');
      }
    }

    let passwordHash = existing.password_hash;
    if (req.body.password && String(req.body.password).trim().length > 0) {
      const pw = String(req.body.password).trim();
      if (pw.length < 6) {
        throw new AppError(400, 'Password must be at least 6 characters.');
      }
      passwordHash = bcrypt.hashSync(pw, 10);
    }

    db.prepare('UPDATE users SET name = ?, email = ?, role = ?, password_hash = ? WHERE id = ?').run(
      name,
      email,
      role,
      passwordHash,
      id
    );

    const updated = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(id);

    logActivity(req.user, 'user.updated', 'user', id, `Updated user ${name} (${role}).`);
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

function deleteUser(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id, 'User ID');
    if (id === req.user.id) {
      throw new AppError(409, 'You cannot delete your own active account.');
    }

    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'User not found.');
    }

    if (existing.role === 'admin') {
      const adminCount = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get().c;
      if (adminCount <= 1) {
        throw new AppError(409, 'Cannot delete the last remaining administrator.');
      }
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    logActivity(req.user, 'user.deleted', 'user', id, `Deleted staff account ${existing.name} (${existing.email}).`);
    res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
};
