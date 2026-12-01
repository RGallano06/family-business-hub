// server/middleware/requireAuth.js
// Blocks access to protected pages/API routes unless a valid session
// exists. Applied to /shell, /balut, /sari static paths and to the
// /api/balut and /api/sari route namespaces in server.js.

module.exports = function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }

  // API requests get JSON, page requests get redirected to login.
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  return res.redirect('/login');
};
