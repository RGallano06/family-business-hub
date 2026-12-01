// public/sari/sari.js
// Sari-sari module frontend logic goes here — Inventory, Customers,
// Transactions, Utang Ledger. Talks only to /api/sari/*.

fetch('/api/sari/ping', { credentials: 'same-origin' })
  .then((r) => r.json())
  .then((data) => console.log('sari module says:', data));
