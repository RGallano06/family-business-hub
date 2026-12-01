// server/db/balut.queries.js
// All SQL for balut_* tables lives here.

const pool = require('./pool');

// --- Products ---

async function listProducts({ activeOnly = true } = {}) {
  const sql = activeOnly
    ? 'SELECT * FROM balut_products WHERE is_active = TRUE ORDER BY display_order ASC'
    : 'SELECT * FROM balut_products ORDER BY display_order ASC';
  const [rows] = await pool.query(sql);
  return rows;
}

async function getProductById(productId) {
  const [rows] = await pool.query(
    'SELECT * FROM balut_products WHERE id = ? LIMIT 1',
    [productId]
  );
  return rows[0] || null;
}

async function createProduct({ name, category, usesBatching, sellingPrice, capitalCost, displayOrder }) {
  const [result] = await pool.query(
    `INSERT INTO balut_products (name, category, uses_batching, selling_price, capital_cost, display_order)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, category, usesBatching, sellingPrice, capitalCost, displayOrder]
  );

  // Every new product needs a starting price_history row, since
  // daily_tally.price_history_id is required (NOT NULL).
  await pool.query(
    `INSERT INTO balut_price_history (product_id, selling_price, capital_cost, effective_date)
     VALUES (?, ?, ?, CURDATE())`,
    [result.insertId, sellingPrice, capitalCost]
  );

  return result.insertId;
}

// --- Price history ---

async function updateProductPrice(productId, { sellingPrice, capitalCost }) {
  // Update the live price on the product...
  await pool.query(
    'UPDATE balut_products SET selling_price = ?, capital_cost = ? WHERE id = ?',
    [sellingPrice, capitalCost, productId]
  );
  // ...and log a new price_history row so today onward uses this price,
  // while past daily_tally rows keep pointing at their original one.
  const [result] = await pool.query(
    `INSERT INTO balut_price_history (product_id, selling_price, capital_cost, effective_date)
     VALUES (?, ?, ?, CURDATE())`,
    [productId, sellingPrice, capitalCost]
  );
  return result.insertId;
}

async function getCurrentPriceHistoryId(productId) {
  const [rows] = await pool.query(
    `SELECT id FROM balut_price_history
     WHERE product_id = ? AND effective_date <= CURDATE()
     ORDER BY effective_date DESC, id DESC
     LIMIT 1`,
    [productId]
  );
  return rows[0] ? rows[0].id : null;
}

async function getPriceHistoryIdForDate(productId, tallyDate) {
  const [rows] = await pool.query(
    `SELECT id FROM balut_price_history
     WHERE product_id = ? AND effective_date <= ?
     ORDER BY effective_date DESC, id DESC
     LIMIT 1`,
    [productId, tallyDate]
  );

  return rows[0] ? rows[0].id : null;
}


// --- Daily tally ---

async function getTallyForDate(date) {
  const [rows] = await pool.query(
    `SELECT t.*, p.name, p.category, p.uses_batching
     FROM balut_daily_tally t
     JOIN balut_products p ON p.id = t.product_id
     WHERE t.tally_date = ?
     ORDER BY p.display_order ASC`,
    [date]
  );
  return rows;
}

async function getMostRecentRemaining(productId, beforeDate) {
  // Used to auto-suggest "Yesterday" for a product when a new tally
  // day is opened — looks back to the most recent prior entry, not
  // strictly "yesterday", to handle gaps in recording.
  const [rows] = await pool.query(
    `SELECT remaining_qty FROM balut_daily_tally
     WHERE product_id = ? AND tally_date < ?
     ORDER BY tally_date DESC
     LIMIT 1`,
    [productId, beforeDate]
  );
  return rows[0] ? rows[0].remaining_qty : 0;
}

async function upsertDailyTally({ productId, tallyDate, yesterdayQty, addedQty, remainingQty }) {
  const priceHistoryId = await getPriceHistoryIdForDate(productId, tallyDate);
  if (!priceHistoryId) {
    throw new Error(`No price history found for product ${productId} — cannot save tally.`);
  }

  const soldQty = yesterdayQty + addedQty - remainingQty;

  // One row per product per day (unique_product_day) — re-saving the
  // same day updates it instead of duplicating.
  await pool.query(
    `INSERT INTO balut_daily_tally
       (product_id, tally_date, yesterday_qty, added_qty, remaining_qty, sold_qty, price_history_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       yesterday_qty = VALUES(yesterday_qty),
       added_qty = VALUES(added_qty),
       remaining_qty = VALUES(remaining_qty),
       sold_qty = VALUES(sold_qty),
       price_history_id = VALUES(price_history_id)`,
    [productId, tallyDate, yesterdayQty, addedQty, remainingQty, soldQty, priceHistoryId]
  );

  return { soldQty };
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProductPrice,
  getCurrentPriceHistoryId,
  getPriceHistoryIdForDate,
  getTallyForDate,
  getMostRecentRemaining,
  upsertDailyTally
};
