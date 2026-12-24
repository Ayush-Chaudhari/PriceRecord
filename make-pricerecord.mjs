// Run once from the project root:  node make-pricerecord.mjs
import fs from 'node:fs';
import path from 'node:path';

if (!fs.existsSync('frontend/src/index.css')) {
  console.error('Run this inside the project folder (the one with frontend and backend).');
  process.exit(1);
}

const read = (f) => fs.readFileSync(f, 'utf8');
const save = (f, t) => fs.writeFileSync(f, t);
function swap(file, from, to) {
  const t = read(file);
  if (t.includes(to)) return;
  if (!t.includes(from)) return console.warn(`Not found in ${file}: ${from}`);
  save(file, t.split(from).join(to));
}
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}

// 1. Name, brand colors, rupee symbol
const files = [...walk('frontend/src'), ...walk('frontend/public'), ...walk('backend/src'), 'frontend/index.html'];
for (const f of files.filter((f) => /\.(tsx?|html|json|js|css|svg)$/.test(f))) {
  let t = read(f)
    .replace(/(?<!clucraft\/)PriceGhost/g, 'PriceRecord')
    .replace(/priceghost-v/g, 'pricerecord-v')
    .replace(/#6366f1/gi, '#0f766e')
    .replace(/#818cf8/gi, '#2dd4bf')
    .replace(/rgba\(99, 102, 241/g, 'rgba(15, 118, 110');
  if (!t.includes("currency === 'INR'")) {
    t = t.replace(/currency === 'EUR' \? /g, "currency === 'INR' ? '₹' : currency === 'EUR' ? ");
  }
  save(f, t);
}
swap('frontend/src/components/Layout.tsx', '>Ghost</span>', '>Record</span>');
swap('backend/src/routes/products.ts', "'USD', // TODO: Get currency from selection",
  "scrapedData.price?.currency || 'USD',");

// 2. New icon: a ledger page with a falling price line
save('frontend/public/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#102a43"/>
  <rect x="112" y="80" width="288" height="352" rx="24" fill="#fff"/>
  <path d="M152 168h208M152 240h208M152 312h208" stroke="#d9e2ec" stroke-width="12"/>
  <path d="M152 180l72 70 56-32 80 130" fill="none" stroke="#0f766e" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="360" cy="348" r="28" fill="#f0b429"/>
</svg>`);

// 3. Colors and layout: sidebar on desktop, product grid
const css = 'frontend/src/index.css';
if (!read(css).includes('PriceRecord theme')) {
  fs.appendFileSync(css, `
/* PriceRecord theme */
:root {
  --primary: #0f766e; --primary-dark: #115e59; --secondary: #15803d;
  --background: #eef4f3; --surface: #ffffff; --text: #102a43;
  --text-muted: #52667a; --border: #cfdcda; --shadow: none;
  --shadow-lg: 0 8px 20px rgba(16, 42, 67, 0.12);
}
[data-theme="dark"] {
  --primary: #2dd4bf; --primary-dark: #14b8a6; --secondary: #4ade80;
  --background: #0b1b2b; --surface: #12283d; --text: #e6f0f2;
  --text-muted: #9fb3c8; --border: #274560;
}
[data-theme="dark"] .btn-primary { color: #06231f; }
body { font-family: 'Segoe UI', system-ui, sans-serif; }
body .particle-background { display: none; }
body .navbar-brand-ghost, body .navbar-brand:hover .navbar-brand-ghost {
  background: none; color: var(--primary); text-shadow: none;
}
body .products-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr)); gap: 1rem; }
body .product-list-item { flex-wrap: wrap; align-content: flex-start; border: 1px solid var(--border); border-top: 4px solid var(--primary); border-radius: 6px; padding-bottom: 2.25rem; }
body .product-info { order: 1; flex-basis: calc(100% - 120px); }
body .product-price-section { order: 2; flex-basis: 100%; align-items: flex-start; }
body .product-current-price { font-size: 1.75rem; color: var(--text); font-variant-numeric: tabular-nums; }
body .product-sparkline { order: 3; flex-basis: 100%; }
body .product-actions { order: 4; flex-basis: 100%; }

@media (min-width: 900px) {
  body .layout { flex-direction: row; }
  body .navbar { width: 240px; flex-shrink: 0; height: 100vh; border-right: 1px solid var(--border); border-bottom: none; padding: 1.5rem 1rem; }
  body .navbar-content { height: auto; flex-direction: column; align-items: stretch; gap: 2rem; }
  body .navbar-user { flex-direction: column; align-items: stretch; }
  body .notification-bell-button { width: 100%; }
  body .notification-dropdown { left: 0; right: auto; }
  body .user-dropdown-trigger { width: 100%; }
  body .user-dropdown-menu { left: 0; right: 0; }
  body .main-content { min-width: 0; padding: 2rem; }
}
`);
}

// 4. Build YOUR code instead of downloading the original author's images
const dc = 'docker-compose.yml';
swap(dc, 'image: ghcr.io/clucraft/priceghost-backend:latest', 'build: ./backend');
swap(dc, 'image: ghcr.io/clucraft/priceghost-frontend:latest', 'build: ./frontend');
swap(dc, '"80:80"', '"8089:80"');
save(dc, read(dc).replace(/priceghost/g, 'pricerecord'));

console.log('Done. Now run: docker compose up -d --build');
