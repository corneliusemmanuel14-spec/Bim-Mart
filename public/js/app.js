// Shared: header, full-screen menu, footer, cart, helpers.
// When the page is opened with VS Code Live Server (or any other static server) the API is on port 3000.
const API = window.API_BASE !== undefined ? window.API_BASE :
  (['localhost','127.0.0.1',''].includes(location.hostname) && location.port !== '3000' ? 'http://localhost:3000' : '');
const CONFIG = {
  whatsapp: '2348000000000',               // TODO: replace with the real BIMMART Obaile WhatsApp number
  address: 'BIMMART, Obaile, Akure, Ondo State, Nigeria', // TODO: add the exact street address from the owner,
  hours: 'Mon–Sat 8am–9pm · Sun 11am–7pm'
};
const naira = n => '₦' + Number(n).toLocaleString('en-NG');
const $ = (s, r = document) => r.querySelector(s);
const cart = {
  get() { try { return JSON.parse(localStorage.getItem('bim_cart')) || []; } catch { return []; } },
  save(c) { localStorage.setItem('bim_cart', JSON.stringify(c)); cart.badge(); },
  add(p) {
    const c = cart.get(), f = c.find(i => i.id === p.id);
    f ? f.qty++ : c.push({ id: p.id, name: p.name, price: p.price, emoji: p.emoji, unit: p.unit, qty: 1 });
    cart.save(c); toast(p.name + ' added to cart');
  },
  badge() { const n = cart.get().reduce((s, i) => s + i.qty, 0); const b = $('#cbadge'); if (b) b.textContent = n; }
};
function toast(m) {
  let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.append(t); }
  t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2000);
}
function productCard(p) {
  const el = document.createElement('article'); el.className = 'card';
  el.innerHTML = `<div class="pic">${p.image_url ? `<img src="${API}${p.image_url}" alt="${p.name}" loading="lazy">` : p.emoji}
    ${p.old_price ? '<span class="tag">Deal</span>' : ''}</div>
    <div class="in"><h3><a href="product.html?id=${p.id}">${p.name}</a></h3><small>${p.unit || ''}</small>
    <div class="price">${naira(p.price)}${p.old_price ? `<s>${naira(p.old_price)}</s>` : ''}</div>
    <button class="btn" ${p.stock < 1 ? 'disabled' : ''}>${p.stock < 1 ? 'Out of stock' : 'Add to cart'}</button></div>`;
  el.querySelector('button').onclick = () => cart.add(p);
  return el;
}
const AISLES = [['Groceries','🛒','groceries'],['Fresh Produce','🥬','fresh-produce'],['Meat & Fish','🥩','meat-fish'],['Dairy & Eggs','🥛','dairy-eggs'],
  ['Bakery','🍞','bakery'],['Drinks','🧃','drinks'],['Household','🧼','household'],['Beauty & Care','🧴','beauty-care']];
const MORE = [['Our team','our-team'],['Services','services'],['Delivery','delivery'],['Bulk orders','bulk-orders'],['Gift hampers','gift-hampers'],['Become a supplier','suppliers'],
  ['Sustainability','sustainability'],['News','news'],['FAQ','faq'],['Track an order','track-order'],['Returns policy','returns'],['Privacy','privacy'],['Terms','terms']];
const RECIPES = [['Party jollof rice','recipe-jollof-rice'],['Pepper soup','recipe-pepper-soup'],['Quick breakfast','recipe-quick-breakfast'],
  ['Fried rice','recipe-fried-rice'],['Egusi soup','recipe-egusi-soup'],['Weekend pancakes','recipe-pancakes']];
function layout() {
  document.body.insertAdjacentHTML('afterbegin', `
  <header class="top"><a class="logo" href="index.html"><i>BIMMART</i><span>Obaile<small>Akure · Ondo State</small></span></a>
    <div class="top-r"><a class="cartlink" href="cart.html">🛒<span> Cart</span><em id="cbadge">0</em></a>
    <button id="burger" aria-label="Open menu"><span></span><span></span><span></span></button></div></header>
  <div id="menu" aria-hidden="true"><button id="close" aria-label="Close menu">×</button>
    <div class="photo"></div>
    <nav>
      <a class="loc" style="--i:0" href="store-locator.html">📍 Store locator</a>
      <a style="--i:1" href="about.html">About</a>
      <button style="--i:2" id="catbtn">Products catalogue ▾</button>
      <div class="subs" id="subs">${AISLES.map(a => `<a href="aisle-${a[2]}.html">${a[1]} ${a[0]}</a>`).join('')}<a href="products.html">All products</a></div>
      <a style="--i:3" href="media.html">Media</a>
      <a style="--i:4" href="promotions.html">Promotions</a>
      <a style="--i:5" href="rewards.html">BIMMART Rewards</a>
      <a style="--i:6" href="recipes.html">Recipes</a>
      <a style="--i:7" href="contact.html">Contact us</a>
      <a style="--i:8" href="careers.html">Careers</a>
      <button style="--i:9" id="morebtn">More ▾</button>
      <div class="subs" id="more">${MORE.map(m => `<a href="${m[1]}.html">${m[0]}</a>`).join('')}</div>
    </nav></div>
  <a class="wa" data-wa href="#" target="_blank" rel="noopener">💬 Chat with us</a>`);
  const col = (t, arr) => `<div><h4>${t}</h4>${arr.map(a => `<a href="${a[1]}">${a[0]}</a>`).join('')}</div>`;
  document.body.insertAdjacentHTML('beforeend', `<footer><div class="wrap"><div class="fgrid">
    <div><div class="logo" style="color:#fff"><i>BIMMART</i> Obaile</div><p data-cfg="address"></p><p data-cfg="hours"></p></div>
    ${col('Shop', AISLES.map(a => [a[0], `aisle-${a[2]}.html`]))}
    ${col('Company', [['About us','about.html'],['Our team','our-team.html'],['Careers','careers.html'],['News','news.html'],['Suppliers','suppliers.html'],['Sustainability','sustainability.html'],['Media','media.html']])}
    ${col('Services', [['Promotions','promotions.html'],['Rewards','rewards.html'],['Recipes','recipes.html'],['Services','services.html'],['Delivery','delivery.html'],['Bulk orders','bulk-orders.html'],['Gift hampers','gift-hampers.html']])}
    ${col('Help', [['Contact us','contact.html'],['Store locator','store-locator.html'],['FAQ','faq.html'],['Track an order','track-order.html'],['Returns','returns.html'],['Privacy','privacy.html'],['Terms','terms.html']])}
    </div><p class="copy">© ${new Date().getFullYear()} BIMMART Obaile. All rights reserved.</p></div></footer>`);
  const menu = $('#menu'), setMenu = o => { menu.classList.toggle('open', o); menu.setAttribute('aria-hidden', !o); document.body.style.overflow = o ? 'hidden' : ''; };
  $('#burger').onclick = () => setMenu(true); $('#close').onclick = () => setMenu(false);
  document.addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));
  $('#catbtn').onclick = () => $('#subs').classList.toggle('show');
  $('#morebtn').onclick = () => $('#more').classList.toggle('show');
  document.querySelectorAll('[data-cfg]').forEach(e => e.textContent = CONFIG[e.dataset.cfg]);
  document.querySelectorAll('[data-wa]').forEach(e => e.href = 'https://wa.me/' + CONFIG.whatsapp);
  cart.badge();
}
document.addEventListener('DOMContentLoaded', layout);
