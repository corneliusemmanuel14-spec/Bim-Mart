// Creates the database, tables, an admin account and sample products.
require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const categories = [
  ['Groceries', '🛒'], ['Fresh Produce', '🥬'], ['Meat & Fish', '🥩'], ['Dairy & Eggs', '🥛'],
  ['Bakery', '🍞'], ['Drinks', '🧃'], ['Household', '🧼'], ['Beauty & Care', '🧴']
];
// [name, category, price (NGN), unit, emoji, oldPrice|null, stock]
const products = [
  ['Vegetable Oil', 'Groceries', 4800, '1.5L', '🛢️', 5400, 80], ['Long Grain Rice', 'Groceries', 52000, '50kg bag', '🍚', null, 25],
  ['Spaghetti', 'Groceries', 1100, '500g', '🍝', null, 200], ['Tomato Paste', 'Groceries', 650, 'tin', '🥫', null, 300],
  ['Granulated Sugar', 'Groceries', 2300, '1kg', '🧂', 2500, 120], ['Garri (White)', 'Groceries', 1800, '2kg', '🌾', null, 90],
  ['Indomie Noodles', 'Groceries', 4600, 'carton of 40', '🍜', null, 60], ['Baked Beans', 'Groceries', 1250, 'tin', '🫘', null, 100],
  ['Tomatoes', 'Fresh Produce', 1500, 'basket', '🍅', null, 40], ['Plantain', 'Fresh Produce', 2000, 'bunch', '🍌', null, 35],
  ['Onions', 'Fresh Produce', 1200, 'kg', '🧅', null, 70], ['Pepper (Tatashe)', 'Fresh Produce', 1800, 'kg', '🌶️', null, 30],
  ['Sweet Potato', 'Fresh Produce', 900, 'kg', '🍠', null, 50], ['Oranges', 'Fresh Produce', 1000, '6 pieces', '🍊', null, 60],
  ['Chicken (Whole)', 'Meat & Fish', 7500, 'each', '🍗', 8200, 45], ['Beef', 'Meat & Fish', 6800, 'kg', '🥩', null, 40],
  ['Titus Fish', 'Meat & Fish', 5200, 'kg', '🐟', null, 55], ['Turkey Wings', 'Meat & Fish', 6200, 'kg', '🍖', null, 30],
  ['Fresh Milk', 'Dairy & Eggs', 1900, '1L', '🥛', null, 80], ['Eggs', 'Dairy & Eggs', 3900, 'crate of 30', '🥚', 4200, 50],
  ['Butter', 'Dairy & Eggs', 2400, '250g', '🧈', null, 60], ['Cheddar Cheese', 'Dairy & Eggs', 3100, '200g', '🧀', null, 40],
  ['Sliced Bread', 'Bakery', 1800, 'large loaf', '🍞', null, 70], ['Croissant', 'Bakery', 700, 'each', '🥐', null, 50],
  ['Meat Pie', 'Bakery', 900, 'each', '🥧', null, 60], ['Doughnut', 'Bakery', 500, 'each', '🍩', null, 80],
  ['Bottled Water', 'Drinks', 2400, 'pack of 12', '💧', null, 150], ['Orange Juice', 'Drinks', 1700, '1L', '🧃', 1900, 90],
  ['Soft Drink', 'Drinks', 3600, 'pack of 12', '🥤', null, 100], ['Malt Drink', 'Drinks', 6300, 'pack of 24', '🍺', null, 70],
  ['Detergent Powder', 'Household', 2800, '2kg', '🧼', 3100, 85], ['Toilet Tissue', 'Household', 2600, 'pack of 10', '🧻', null, 90],
  ['Dish Soap', 'Household', 1100, '750ml', '🍽️', null, 100], ['Bleach', 'Household', 950, '1L', '🧴', null, 100],
  ['Toothpaste', 'Beauty & Care', 1300, 'tube', '🪥', null, 120], ['Body Lotion', 'Beauty & Care', 3500, '400ml', '🧴', 3900, 60],
  ['Bathing Soap', 'Beauty & Care', 2200, 'pack of 6', '🧼', null, 100], ['Hand Sanitiser', 'Beauty & Care', 1500, '250ml', '🧴', null, 90]
];

(async () => {
  const dbName = process.env.DB_NAME || 'bim_supermarket';
  const c = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '',
    port: Number(process.env.DB_PORT) || 3306,
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined
  });
  await c.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4`);
  await c.query(`USE \`${dbName}\``);
  await c.query(`CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(120) UNIQUE NOT NULL, password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP) CHARACTER SET utf8mb4`);
  await c.query(`CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(80) UNIQUE NOT NULL, emoji VARCHAR(16) DEFAULT '🛒') CHARACTER SET utf8mb4`);
  await c.query(`CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY, category_id INT, name VARCHAR(120) NOT NULL, unit VARCHAR(40) DEFAULT '',
    price DECIMAL(10,2) NOT NULL, old_price DECIMAL(10,2) NULL, stock INT DEFAULT 0, emoji VARCHAR(16) DEFAULT '🛒',
    image_url VARCHAR(255) NULL, featured TINYINT(1) DEFAULT 0, active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL) CHARACTER SET utf8mb4`);
  await c.query(`CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY, customer_name VARCHAR(120) NOT NULL, phone VARCHAR(30) NOT NULL,
    address VARCHAR(255), method ENUM('delivery','pickup') DEFAULT 'delivery', note VARCHAR(255),
    total DECIMAL(12,2) NOT NULL, status ENUM('new','processing','ready','completed','cancelled') DEFAULT 'new',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP) CHARACTER SET utf8mb4`);
  await c.query(`CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NOT NULL, product_id INT, name VARCHAR(120) NOT NULL,
    price DECIMAL(10,2) NOT NULL, qty INT NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE) CHARACTER SET utf8mb4`);

  await c.query(`CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL, contact VARCHAR(120) NOT NULL, message TEXT NOT NULL,
    is_read TINYINT(1) DEFAULT 0, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP) CHARACTER SET utf8mb4`);

  const email = process.env.ADMIN_EMAIL || 'admin@bimobaile.com';
  const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'ChangeMe123!', 10);
  await c.query('INSERT INTO admins (email, password_hash) VALUES (?,?) ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash)', [email, hash]);

  for (const [n, e] of categories) await c.query('INSERT IGNORE INTO categories (name, emoji) VALUES (?,?)', [n, e]);
  const [[{ count }]] = await c.query('SELECT COUNT(*) AS count FROM products');
  if (!count) {
    const [cats] = await c.query('SELECT id, name FROM categories');
    const map = Object.fromEntries(cats.map(x => [x.name, x.id]));
    for (const [n, cat, p, u, em, old, st] of products) {
      await c.query('INSERT INTO products (category_id,name,unit,price,old_price,stock,emoji,featured) VALUES (?,?,?,?,?,?,?,?)',
        [map[cat], n, u, p, old, st, em, old ? 1 : 0]);
    }
  }
  console.log(`Database "${dbName}" is ready. Admin login: ${email}`);
  await c.end();
})().catch(e => { console.error('Setup failed:', e.message); process.exit(1); });
