// API base for admin pages (same rule as app.js)
const API = window.API_BASE !== undefined ? window.API_BASE :
  (['localhost','127.0.0.1',''].includes(location.hostname) && location.port !== '3000' ? 'http://localhost:3000' : '');
