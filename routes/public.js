const router = require('express').Router();
const db = require('../db');

router.get('/categories', async (req, res) => {
  const [rows] = await db.query(`SELECT c.*, COUNT(p.id) AS products FROM categories c
    LEFT JOIN products p ON p.category_id=c.id AND p.active=1 GROUP BY c.id ORDER BY c.id`);
  res.json(rows);
});

router.get('/products', async (req, res) => {
  const { category, q, featured } = req.query;
  let sql = `SELECT p.*, c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.active=1`;
  const args = [];
  if (category) { sql += ' AND p.category_id=?'; args.push(category); }
  if (q) { sql += ' AND p.name LIKE ?'; args.push(`%${q}%`); }
  if (featured) sql += ' AND (p.featured=1 OR p.old_price IS NOT NULL)';
  sql += ' ORDER BY p.name';
  const [rows] = await db.query(sql, args);
  res.json(rows);
});

router.get('/products/:id', async (req, res) => {
  const [[row]] = await db.query('SELECT p.*, c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.id=? AND p.active=1', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Product not found.' });
  res.json(row);
});

router.get('/orders/track', async (req, res) => {
  const [[o]] = await db.query('SELECT id, status, total, method, created_at FROM orders WHERE id=? AND phone=?', [req.query.id || 0, req.query.phone || '']);
  if (!o) return res.status(404).json({ error: 'No order found with that number and phone.' });
  res.json(o);
});

router.post('/orders', async (req, res) => {
  const { name, phone, address, method, note, items } = req.body || {};
  if (!name || !phone || !Array.isArray(items) || !items.length)
    return res.status(400).json({ error: 'Name, phone and at least one item are required.' });
  if (method !== 'pickup' && !address)
    return res.status(400).json({ error: 'Please enter a delivery address.' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    let total = 0; const lines = [];
    for (const it of items) {
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      const [[p]] = await conn.query('SELECT * FROM products WHERE id=? AND active=1 FOR UPDATE', [it.id]);
      if (!p) throw new Error('A product in your cart is no longer available.');
      if (p.stock < qty) throw new Error(`Only ${p.stock} of ${p.name} left in stock.`);
      total += p.price * qty; lines.push([p, qty]);
    }
    const [r] = await conn.query('INSERT INTO orders (customer_name,phone,address,method,note,total) VALUES (?,?,?,?,?,?)',
      [name, phone, address || '', method === 'pickup' ? 'pickup' : 'delivery', note || '', total]);
    for (const [p, qty] of lines) {
      await conn.query('INSERT INTO order_items (order_id,product_id,name,price,qty) VALUES (?,?,?,?,?)', [r.insertId, p.id, p.name, p.price, qty]);
      await conn.query('UPDATE products SET stock=stock-? WHERE id=?', [qty, p.id]);
    }
    await conn.commit();
    res.json({ ok: true, orderId: r.insertId, total });
  } catch (e) {
    await conn.rollback();
    res.status(400).json({ error: e.message });
  } finally { conn.release(); }
});

router.post('/contact', async (req, res) => {
  const { name, phone, message } = req.body || {};
  if (!name || !phone || !message) return res.status(400).json({ error: 'Please fill in your name, contact and message.' });
  await db.query('INSERT INTO messages (name,contact,message) VALUES (?,?,?)', [name.slice(0, 120), phone.slice(0, 120), message.slice(0, 2000)]);
  res.json({ ok: true });
});

module.exports = router;
