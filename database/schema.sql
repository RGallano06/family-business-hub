CREATE DATABASE IF NOT EXISTS family_business_hub;
USE family_business_hub;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('owner', 'staff') NOT NULL DEFAULT 'staff',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS balut_products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  category ENUM('egg', 'pastil', 'drink') NOT NULL,
  uses_batching BOOLEAN NOT NULL DEFAULT FALSE,
  selling_price DECIMAL(8,2) NOT NULL,
  capital_cost DECIMAL(8,2) NOT NULL,
  display_order INT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS balut_price_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  selling_price DECIMAL(8,2) NOT NULL,
  capital_cost DECIMAL(8,2) NOT NULL,
  effective_date DATE NOT NULL,
  FOREIGN KEY (product_id) REFERENCES balut_products(id)
);

CREATE TABLE IF NOT EXISTS balut_daily_tally (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  tally_date DATE NOT NULL,
  yesterday_qty INT NOT NULL DEFAULT 0,
  added_qty INT NOT NULL DEFAULT 0,
  remaining_qty INT NOT NULL,
  sold_qty INT NOT NULL,
  price_history_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES balut_products(id),
  FOREIGN KEY (price_history_id) REFERENCES balut_price_history(id),
  UNIQUE KEY unique_product_day (product_id, tally_date)
);

CREATE TABLE IF NOT EXISTS balut_batches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  restock_date DATE NOT NULL,
  quantity INT NOT NULL,
  remaining_quantity INT NOT NULL,
  FOREIGN KEY (product_id) REFERENCES balut_products(id)
);

CREATE TABLE IF NOT EXISTS balut_losses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  loss_date DATE NOT NULL,
  quantity INT NOT NULL,
  loss_type ENUM('thrown_out', 'sold_discount') NOT NULL,
  discount_price DECIMAL(8,2) NULL,
  reason VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES balut_products(id)
);

CREATE TABLE IF NOT EXISTS balut_adjustments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  adjustment_date DATE NOT NULL,
  expected_qty INT NOT NULL,
  actual_qty INT NOT NULL,
  note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES balut_products(id)
);

CREATE TABLE IF NOT EXISTS balut_capital_fund (
  id INT AUTO_INCREMENT PRIMARY KEY,
  balance DECIMAL(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS balut_purchases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  purchase_date DATE NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS balut_purchase_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  purchase_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  amount_spent DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (purchase_id) REFERENCES balut_purchases(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES balut_products(id)
);

CREATE TABLE IF NOT EXISTS sari_products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  selling_price DECIMAL(8,2) NOT NULL,
  capital_cost DECIMAL(8,2) NOT NULL,
  stock_qty INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sari_customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  contact_info VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sari_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NULL,
  transaction_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_status ENUM('paid', 'unpaid', 'partial') NOT NULL DEFAULT 'paid',
  FOREIGN KEY (customer_id) REFERENCES sari_customers(id)
);

CREATE TABLE IF NOT EXISTS sari_transaction_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transaction_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(8,2) NOT NULL,
  FOREIGN KEY (transaction_id) REFERENCES sari_transactions(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES sari_products(id)
);

CREATE TABLE IF NOT EXISTS sari_utang_ledger (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  transaction_id INT NULL,
  amount DECIMAL(10,2) NOT NULL,
  utang_date DATE NOT NULL,
  note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES sari_customers(id),
  FOREIGN KEY (transaction_id) REFERENCES sari_transactions(id)
);

CREATE TABLE IF NOT EXISTS sari_utang_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  utang_id INT NOT NULL,
  amount_paid DECIMAL(10,2) NOT NULL,
  payment_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (utang_id) REFERENCES sari_utang_ledger(id) ON DELETE CASCADE
);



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


SELECT * FROM balut_products;

SELECT * FROM balut_daily_tally;