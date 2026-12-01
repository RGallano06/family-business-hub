// server/routes/sari.js
// Sari-sari store module API — inventory, customers, transactions,
// utang (credit) ledger.
//
// Mounted at /api/sari in server.js, already behind requireAuth.
// Placeholder routes below — real endpoints get built out next.

const express = require('express');
const router = express.Router();

router.get('/ping', (req, res) => {
  res.json({ module: 'sari', status: 'ok' });
});

// TODO: GET  /products
// TODO: POST /products
// TODO: POST /stock-in
// TODO: POST /stock-out
// TODO: GET  /customers
// TODO: POST /customers
// TODO: POST /transactions
// TODO: GET  /utang/:customerId
// TODO: POST /utang/payment

module.exports = router;
