// server/routes/balut.js
// Balut/pastil/drinks module API.
// Mounted at /api/balut in server.js, already behind requireAuth.

const express = require('express');
const router = express.Router();
const queries = require('../db/balut.queries');

router.get('/ping', (req, res) => {
  res.json({ module: 'balut', status: 'ok' });
});

// --- Products ---

router.get('/products', async (req, res) => {
  try {
    const products = await queries.listProducts();
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

router.post('/products', async (req, res) => {
  const { name, category, usesBatching, sellingPrice, capitalCost, displayOrder } = req.body;

  if (!name || !category || sellingPrice == null || capitalCost == null || displayOrder == null) {
    return res.status(400).json({ error: 'Missing required product fields.' });
  }

  try {
    const id = await queries.createProduct({
      name, category, usesBatching: !!usesBatching, sellingPrice, capitalCost, displayOrder
    });
    res.status(201).json({ id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create product.' });
  }
});

router.put('/products/:id/price', async (req, res) => {
  const { sellingPrice, capitalCost } = req.body;

  if (sellingPrice == null || capitalCost == null) {
    return res.status(400).json({ error: 'sellingPrice and capitalCost are required.' });
  }

  try {
    const product = await queries.getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    await queries.updateProductPrice(req.params.id, { sellingPrice, capitalCost });
    res.json({ message: 'Price updated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update price.' });
  }
});

// --- Daily tally ---

// GET /api/balut/daily-tally/2026-09-27
// Returns today's (or any date's) tally rows, one per product, with
// each product's suggested "yesterday" value pre-filled from the most
// recent prior entry — the frontend can override it before saving.
router.get('/daily-tally/:date', async (req, res) => {
  const { date } = req.params;

  try {
    const [products, existingTally] = await Promise.all([
      queries.listProducts(),
      queries.getTallyForDate(date)
    ]);

    const existingByProduct = new Map(existingTally.map((row) => [row.product_id, row]));

    const result = await Promise.all(products.map(async (product) => {
      const existing = existingByProduct.get(product.id);
      if (existing) {
        return {
          productId: product.id,
          name: product.name,
          category: product.category,
          usesBatching: !!product.uses_batching,
          yesterdayQty: existing.yesterday_qty,
          addedQty: existing.added_qty,
          remainingQty: existing.remaining_qty,
          soldQty: existing.sold_qty,
          saved: true
        };
      }

      const suggestedYesterday = await queries.getMostRecentRemaining(product.id, date);
      return {
        productId: product.id,
        name: product.name,
        category: product.category,
        usesBatching: !!product.uses_batching,
        yesterdayQty: suggestedYesterday,
        addedQty: 0,
        remainingQty: null,
        soldQty: null,
        saved: false
      };
    }));

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load daily tally.' });
  }
});

// POST /api/balut/daily-tally
// Saves (or updates) one product's tally entry for a given date.
// One product at a time — the frontend's per-column Save button calls
// this once per product in that column.
router.post('/daily-tally', async (req, res) => {
  const { productId, tallyDate, yesterdayQty, addedQty, remainingQty } = req.body;

  if (
    productId == null || !tallyDate ||
    yesterdayQty == null || addedQty == null || remainingQty == null
  ) {
    return res.status(400).json({ error: 'productId, tallyDate, yesterdayQty, addedQty, and remainingQty are required.' });
  }

  try {
    const { soldQty } = await queries.upsertDailyTally({
      productId, tallyDate, yesterdayQty, addedQty, remainingQty
    });
    res.json({ message: 'Tally saved.', soldQty });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save tally.' });
  }
});

module.exports = router;
