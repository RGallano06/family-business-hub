// server/server.js
// Entry point: sets up HTTPS (via mkcert certs), sessions, static file
// serving, and mounts the auth / balut / sari route namespaces.

require('dotenv').config();
const fs = require('fs');
const https = require('https');
const path = require('path');
const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);

const pool = require('./db/pool');
const requireAuth = require('./middleware/requireAuth');
const authRoutes = require('./routes/auth');
const balutRoutes = require('./routes/balut');
const sariRoutes = require('./routes/sari');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Sessions (stored in MySQL, not memory, so restarts don't log everyone out) ---
const sessionStore = new MySQLStore({}, pool);

app.use(session({
  key: 'fbh_session',
  secret: process.env.SESSION_SECRET,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    // NOTE: with mkcert HTTPS on local network, secure:true works because
    // the connection really is HTTPS. If you ever fall back to plain HTTP
    // for quick local testing, this must be set back to false or sessions
    // will silently fail to persist.
    secure: true,
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 8 // 8 hour session
  }
}));


// --- Static files ---

// Public: Login page and its local assets
app.use('/login', express.static(path.join(__dirname, '../public/login')));

// Public: PWA manifest
app.get('/manifest.json', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/manifest.json'));
});

// Public: Service worker
app.get('/service-worker.js', (req, res) => {
  res.setHeader('Service-Worker-Allowed', '/');
  res.sendFile(path.join(__dirname, '../public/service-worker.js'));
});

// Public: Icons only
app.use('/icons', express.static(path.join(__dirname, '../public/icons')));

// Protected: Application pages and their assets
app.use('/shell', requireAuth, express.static(path.join(__dirname, '../public/shell')));
app.use('/balut', requireAuth, express.static(path.join(__dirname, '../public/balut')));
app.use('/sari', requireAuth, express.static(path.join(__dirname, '../public/sari')));


// --- API routes ---
app.use('/api/auth', authRoutes);
app.use('/api/balut', requireAuth, balutRoutes);
app.use('/api/sari', requireAuth, sariRoutes);

// Root redirects to login; requireAuth on /shell will bounce logged-in
// users forward correctly once that middleware is filled in.
app.get('/', (req, res) => {
  res.redirect(req.session && req.session.userId ? '/shell' : '/login');
});

// --- HTTPS via mkcert certs ---
const PORT = process.env.PORT || 3443;
const key = fs.readFileSync(process.env.SSL_KEY_PATH);
const cert = fs.readFileSync(process.env.SSL_CERT_PATH);

https.createServer({ key, cert }, app).listen(PORT, '0.0.0.0', () => {
  console.log(`Family Business Hub running at https://localhost:${PORT}`);
  console.log('Also reachable on your LAN via your machine\'s local IP, same port.');
});
