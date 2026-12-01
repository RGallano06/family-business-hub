// server/db/auth.queries.js
// All SQL touching the users table lives here — routes/auth.js calls
// these functions instead of writing SQL inline.

const pool = require('./pool');

async function findUserByUsername(username) {
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE username = ? LIMIT 1',
    [username]
  );
  return rows[0] || null;
}

async function countUsers() {
  const [rows] = await pool.query('SELECT COUNT(*) AS count FROM users');
  return rows[0].count;
}

async function createUser({ username, passwordHash, role }) {
  const [result] = await pool.query(
    'INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)',
    [username, passwordHash, role]
  );
  return result.insertId;
}

module.exports = {
  findUserByUsername,
  countUsers,
  createUser
};
