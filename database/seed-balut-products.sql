USE family_business_hub;

INSERT INTO balut_products (name, category, uses_batching, selling_price, capital_cost, display_order)
VALUES
  ('Balut', 'egg', TRUE, 18.00, 12.00, 1),
  ('Penoy', 'egg', TRUE, 15.00, 10.00, 2),
  ('Eco²', 'egg', TRUE, 15.00, 10.00, 3),
  ('Pastil', 'pastil', FALSE, 20.00, 12.00, 4),
  ('Mineral Small', 'drink', FALSE, 15.00, 10.00, 5),
  ('Mineral Big', 'drink', FALSE, 25.00, 18.00, 6),
  ('Softdrink Bottle', 'drink', FALSE, 20.00, 14.00, 7),
  ('Softdrink Plastic', 'drink', FALSE, 15.00, 10.00, 8);

-- Every product needs a starting price_history row — daily_tally
-- requires one (price_history_id is NOT NULL) before any tally can
-- be saved for that product.
INSERT INTO balut_price_history (product_id, selling_price, capital_cost, effective_date)
SELECT id, selling_price, capital_cost, CURDATE()
FROM balut_products;

-- Capital fund starts at zero — adjust this if you're seeding with
-- actual cash on hand already set aside for restocking.
INSERT INTO balut_capital_fund (balance) VALUES (0.00);
