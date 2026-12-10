require('express-async-errors');
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.get('/health', (req, res) => res.json({ ok: true }));
const DEMO = process.env.DEMO_MODE === 'true' || !process.env.DB_HOST;
if (DEMO) {
  console.log('DEMO MODE: no database configured, using built-in sample products. Admin is disabled.');
  app.use('/api/admin', (req, res) => res.status(503).json({ error: 'Admin is disabled in the preview.' }));
  app.use('/api', require('./demo'));
} else {
  app.use('/api', require('./routes/public'));
  app.use('/api/admin', require('./routes/admin'));
}
app.use(express.static(path.join(__dirname, 'public')));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 3000;
process.on('unhandledRejection', e => console.error('Unhandled rejection:', e));
app.listen(PORT, '0.0.0.0', () => console.log(`BIM Obaile running on port ${PORT}`));
