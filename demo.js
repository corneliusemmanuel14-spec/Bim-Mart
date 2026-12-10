// Demo mode: used when DB_HOST is not set (or DEMO_MODE=true). Everything lives in memory, no database needed.
const router = require('express').Router();
const DATA = require('./demo-data.json');
const categories = DATA.categories.map(([name, emoji], i) => ({ id: i + 1, name, emoji }));
const catId = Object.fromEntries(categories.map(c => [c.name, c.id]));
const products = DATA.products.map(([name, cat, price, unit, emoji, old, stock], i) => ({
  id: i + 1, category_id: catId[cat], category: cat, name, unit, price, old_price: old, stock, emoji,
  image_url: null, featured: old ? 1 : 0, active: 1
}));
const orders = [];

router.get('/categories', (req, res) =>
  res.json(categories.map(c => ({ ...c, products: products.filter(p => p.category_id === c.id).length }))));

router.get('/products', (req, res) => {
  const { category, q, featured } = req.query;
  let r = products.slice();
  if (category) r = r.filter(p => String(p.category_id) === String(category));
  if (q) r = r.filter(p => p.name.toLowerCase().includes(String(q).toLowerCase()));
  if (featured) r = r.filter(p => p.featured || p.old_price);
  res.json(r.sort((a, b) => a.name.localeCompare(b.name)));
});

router.get('/products/:id', (req, res) => {
  const p = products.find(x => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Product not found.' });
  res.json(p);
});

router.post('/orders', (req, res) => {
  const { name, phone, address, method, items } = req.body || {};
  if (!name || !phone || !Array.isArray(items) || !items.length)
    return res.status(400).json({ error: 'Name, phone and at least one item are required.' });
  if (method !== 'pickup' && !address) return res.status(400).json({ error: 'Please enter a delivery address.' });
  let total = 0;
  for (const it of items) {
    const p = products.find(x => x.id === Number(it.id));
    if (!p) return res.status(400).json({ error: 'A product in your cart is no longer available.' });
    total += p.price * Math.max(1, parseInt(it.qty, 10) || 1);
  }
  const o = { id: 1000 + orders.length + 1, phone, status: 'new', total, method: method === 'pickup' ? 'pickup' : 'delivery', created_at: new Date() };
  orders.push(o);
  res.json({ ok: true, orderId: o.id, total });
});

router.get('/orders/track', (req, res) => {
  const o = orders.find(x => String(x.id) === String(req.query.id) && x.phone === req.query.phone);
  if (!o) return res.status(404).json({ error: 'No order found with that number and phone.' });
  res.json(o);
});

router.post('/contact', (req, res) => {
  const { name, phone, message } = req.body || {};
  if (!name || !phone || !message) return res.status(400).json({ error: 'Please fill in your name, contact and message.' });
  res.json({ ok: true });
});

module.exports = router;
