// server/routes/auth.js
// Registration, login, logout, and "am I logged in" check.
// First registered account is forced to 'owner'; every account after
// that defaults to 'staff' — no self-service owner creation.

const express = require('express');
const bcrypt = require('bcrypt');
const { findUserByUsername, countUsers, createUser } = require('../db/auth.queries');

const router = express.Router();
const SALT_ROUNDS = 12;

router.post('/register', async (req, res) => {
  const { username, password, confirmPassword } = req.body;

  if (!username || !password || !confirmPassword) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  const existing = await findUserByUsername(username);
  if (existing) {
    return res.status(409).json({ error: 'That username is already taken.' });
  }

  const existingCount = await countUsers();
  const role = existingCount === 0 ? 'owner' : 'staff';

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  await createUser({ username, passwordHash, role });

  res.status(201).json({ message: 'Account created. You can now log in.' });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const user = await findUserByUsername(username);
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  req.session.userId = user.id;
  req.session.username = user.username;
  req.session.role = user.role;

  res.json({ message: 'Logged in.', username: user.username, role: user.role });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('fbh_session');
    res.json({ message: 'Logged out.' });
  });
});

router.get('/me', (req, res) => {
  if (req.session && req.session.userId) {
    return res.json({
      loggedIn: true,
      username: req.session.username,
      role: req.session.role
    });
  }
  res.json({ loggedIn: false });
});

module.exports = router;
