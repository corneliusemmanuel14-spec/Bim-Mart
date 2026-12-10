const router = require('express').Router();
const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');

const SECRET = process.env.JWT_SECRET || 'dev-secret';
const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '..', 'uploads'),
    filename: (req, f, cb) => cb(null, Date.now() + path.extname(f.originalname).toLowerCase())
  }),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, f, cb) => cb(null, /image\/(jpeg|png|webp|gif)/.test(f.mimetype))
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const [[a]] = await db.query('SELECT * FROM admins WHERE email=?', [email || '']);
  if (!a || !(await bcrypt.compare(password || '', a.password_hash)))
    return res.status(401).json({ error: 'Wrong email or password.' });
  res.json({ token: jwt.sign({ id: a.id, email: a.email }, SECRET, { expiresIn: '12h' }) });
});

router.use((req, res, next) => {
  try { req.admin = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET); next(); }
  catch { res.status(401).json({ error: 'Please log in again.' }); }
});

router.get('/stats', async (req, res) => {
  const [[o]] = await db.query(`SELECT COUNT(*) AS orders, COALESCE(SUM(CASE WHEN status<>'cancelled' THEN total END),0) AS revenue,
    SUM(status='new') AS newOrders FROM orders`);
  const [[p]] = await db.query('SELECT COUNT(*) AS products, SUM(stock<=10) AS lowStock FROM products WHERE active=1');
  const [[m]] = await db.query('SELECT COUNT(*) AS unread FROM messages WHERE is_read=0');
  const [recent] = await db.query('SELECT id, customer_name, total, status, created_at FROM orders ORDER BY id DESC LIMIT 6');
  const [low] = await db.query('SELECT id, name, stock FROM products WHERE active=1 AND stock<=10 ORDER BY stock LIMIT 6');
  res.json({ ...o, ...p, ...m, recent, low });
});

router.get('/products', async (req, res) => {
  const [rows] = await db.query('SELECT p.*, c.name AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.id DESC');
  res.json(rows);
});

const fields = b => [b.category_id || null, b.name, b.unit || '', b.price, b.old_price || null, b.stock || 0,
  b.emoji || '🛒', b.featured ? 1 : 0, b.active === '0' || b.active === 0 ? 0 : 1];

router.post('/products', upload.single('image'), async (req, res) => {
  if (!req.body.name || !req.body.price) return res.status(400).json({ error: 'Name and price are required.' });
  const img = req.file ? '/uploads/' + req.file.filename : null;
  const [r] = await db.query(`INSERT INTO products (category_id,name,unit,price,old_price,stock,emoji,featured,active,image_url)
    VALUES (?,?,?,?,?,?,?,?,?,?)`, [...fields(req.body), img]);
  res.json({ id: r.insertId });
});

router.put('/products/:id', upload.single('image'), async (req, res) => {
  let sql = `UPDATE products SET category_id=?,name=?,unit=?,price=?,old_price=?,stock=?,emoji=?,featured=?,active=?`;
  const args = fields(req.body);
  if (req.file) { sql += ',image_url=?'; args.push('/uploads/' + req.file.filename); }
  await db.query(sql + ' WHERE id=?', [...args, req.params.id]);
  res.json({ ok: true });
});

router.delete('/products/:id', async (req, res) => {
  await db.query('UPDATE products SET active=0 WHERE id=?', [req.params.id]); // soft delete keeps order history
  res.json({ ok: true });
});

router.get('/categories', async (req, res) => { const [r] = await db.query('SELECT * FROM categories ORDER BY id'); res.json(r); });
router.post('/categories', async (req, res) => {
  if (!req.body.name) return res.status(400).json({ error: 'Category name is required.' });
  await db.query('INSERT INTO categories (name, emoji) VALUES (?,?)', [req.body.name, req.body.emoji || '🛒']);
  res.json({ ok: true });
});
router.delete('/categories/:id', async (req, res) => { await db.query('DELETE FROM categories WHERE id=?', [req.params.id]); res.json({ ok: true }); });

router.get('/orders', async (req, res) => {
  const [orders] = await db.query('SELECT * FROM orders ORDER BY id DESC LIMIT 200');
  const [items] = await db.query('SELECT * FROM order_items WHERE order_id IN (SELECT id FROM (SELECT id FROM orders ORDER BY id DESC LIMIT 200) t)');
  orders.forEach(o => o.items = items.filter(i => i.order_id === o.id));
  res.json(orders);
});
router.put('/orders/:id', async (req, res) => {
  if (!['new', 'processing', 'ready', 'completed', 'cancelled'].includes(req.body.status)) return res.status(400).json({ error: 'Invalid status.' });
  await db.query('UPDATE orders SET status=? WHERE id=?', [req.body.status, req.params.id]);
  res.json({ ok: true });
});

router.get('/messages', async (req, res) => { const [r] = await db.query('SELECT * FROM messages ORDER BY id DESC LIMIT 200'); res.json(r); });
router.put('/messages/:id', async (req, res) => { await db.query('UPDATE messages SET is_read=1 WHERE id=?', [req.params.id]); res.json({ ok: true }); });
router.delete('/messages/:id', async (req, res) => { await db.query('DELETE FROM messages WHERE id=?', [req.params.id]); res.json({ ok: true }); });

router.post('/password', async (req, res) => {
  const { current, next } = req.body || {};
  if (!next || next.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  const [[a]] = await db.query('SELECT * FROM admins WHERE id=?', [req.admin.id]);
  if (!(await bcrypt.compare(current || '', a.password_hash))) return res.status(400).json({ error: 'Current password is wrong.' });
  await db.query('UPDATE admins SET password_hash=? WHERE id=?', [await bcrypt.hash(next, 10), a.id]);
  res.json({ ok: true });
});

module.exports = router;
