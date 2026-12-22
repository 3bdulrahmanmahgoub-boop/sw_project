const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../db');
const { AppError } = require('../middleware/errorHandler');
const { requireString } = require('../utils/validation');

function login(req, res, next) {
  try {
    const email = requireString(req.body.email, 'Email').toLowerCase();
    const password = requireString(req.body.password, 'Password');

    const user = db
      .prepare('SELECT id, name, email, password_hash, role FROM users WHERE lower(email) = ?')
      .get(email);

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const token = jwt.sign(
      {
        sub: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '12h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
}

function me(req, res) {
  res.json({ user: req.user });
}

module.exports = {
  login,
  me,
};
