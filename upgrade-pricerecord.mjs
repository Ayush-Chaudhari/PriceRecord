// Run from the project root, after make-pricerecord.mjs:  node upgrade-pricerecord.mjs
import fs from 'node:fs';

const read = (f) => fs.readFileSync(f, 'utf8');
const save = (f, t) => fs.writeFileSync(f, t);
function swap(file, from, to) {
  const t = read(file);
  if (t.includes(to)) return;
  if (!t.includes(from)) return console.warn(`Not found in ${file}: ${from}`);
  save(file, t.split(from).join(to));
}
const src = 'frontend/src';
const card = `${src}/components/ProductCard.tsx`;
const detail = `${src}/pages/ProductDetail.tsx`;
const dash = `${src}/pages/Dashboard.tsx`;
const routes = 'backend/src/routes/products.ts';

// 1. Previous price
const sel = 'SELECT p.*, ph.price as current_price, ph.currency, ph.ai_status';
swap('backend/src/models/index.ts', sel, sel + `,
         (SELECT o.price FROM price_history o WHERE o.product_id = p.id AND o.price <> ph.price
          ORDER BY o.recorded_at DESC LIMIT 1) AS previous_price`);
swap(`${src}/api/client.ts`, 'min_price?: number | null;', 'min_price?: number | null;\n  previous_price?: number | null;');
const badge = '<AIStatusBadge status={product.ai_status} size="small" />';
swap(card, badge, badge + `
              {product.previous_price != null && (
                <span className="was">was <s>{formatPrice(product.previous_price, product.currency)}</s></span>
              )}`);

save(`${src}/components/PriceLog.tsx`, `import { PriceHistory } from '../api/client';

export default function PriceLog({ prices, currency }: { prices: PriceHistory[]; currency: string }) {
  const symbols: Record<string, string> = { INR: '₹', EUR: '€', GBP: '£', CHF: 'CHF ' };
  const changes = prices.filter((p, i) => i === 0 || Number(p.price) !== Number(prices[i - 1].price)).reverse();
  if (!changes.length) return null;
  return (
    <section className="panel">
      <h2>Previous prices</h2>
      <table>
        <tbody>
          {changes.map((p) => (
            <tr key={p.id}>
              <td>{new Date(p.recorded_at).toLocaleString()}</td>
              <td>{symbols[currency] || '$'}{Number(p.price).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
`);
const st = "import StockTimeline from '../components/StockTimeline';";
swap(detail, st, st + "\nimport PriceLog from '../components/PriceLog';");
const tl = '<StockTimeline productId={productId} days={30} />';
swap(detail, tl, "<PriceLog prices={prices} currency={product.currency || 'USD'} />\n\n      " + tl);

// 2. Trending: most tracked, then biggest 7-day drop, across all users of this site
const pl = "import pool from '../config/database';";
if (!read(routes).includes(pl)) save(routes, pl + '\n' + read(routes));
const anchor = '// Get a specific product';
if (!read(routes).includes("'/trending'")) swap(routes, anchor, `router.get('/trending', async (_req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(\`
      SELECT p.url, MAX(p.name) AS name, MAX(p.image_url) AS image_url,
             MAX(cur.price) AS price, MAX(cur.currency) AS currency,
             COUNT(DISTINCT p.user_id)::int AS trackers,
             MAX((wk.price - cur.price) / NULLIF(wk.price, 0) * 100)::float AS drop_pct
      FROM products p
      JOIN LATERAL (SELECT price, currency FROM price_history
        WHERE product_id = p.id ORDER BY recorded_at DESC LIMIT 1) cur ON true
      JOIN LATERAL (SELECT price FROM price_history
        WHERE product_id = p.id AND recorded_at >= NOW() - INTERVAL '7 days'
        ORDER BY recorded_at LIMIT 1) wk ON true
      GROUP BY p.url
      ORDER BY trackers DESC, drop_pct DESC NULLS LAST
      LIMIT 6\`);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching trending:', error);
    res.status(500).json({ error: 'Failed to fetch trending products' });
  }
});

` + anchor);

save(`${src}/components/Trending.tsx`, `import { useEffect, useState } from 'react';
import api from '../api/client';

interface Item {
  url: string; name: string | null; image_url: string | null; price: string;
  currency: string; trackers: number; drop_pct: number | null;
}

export default function Trending() {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    api.get<Item[]>('/products/trending').then((r) => setItems(r.data)).catch(() => setItems([]));
  }, []);
  if (!items.length) return null;
  const symbols: Record<string, string> = { INR: '₹', EUR: '€', GBP: '£', CHF: 'CHF ' };
  return (
    <section className="panel">
      <h2>Trending this week</h2>
      <div className="trend-grid">
        {items.map((i) => (
          <a key={i.url} className="trend" href={i.url} target="_blank" rel="noopener noreferrer">
            {i.image_url && <img src={i.image_url} alt="" />}
            <span className="trend-name">{i.name || 'Unnamed product'}</span>
            <strong>{symbols[i.currency] || '$'}{Number(i.price).toFixed(2)}</strong>
            <small>
              Tracked by {i.trackers}
              {i.drop_pct && i.drop_pct > 0 ? \`, down \${i.drop_pct.toFixed(0)}%\` : ''}
            </small>
          </a>
        ))}
      </div>
    </section>
  );
}
`);
const pf = "import ProductForm from '../components/ProductForm';";
swap(dash, pf, pf + "\nimport Trending from '../components/Trending';");
const sum = '{/* Dashboard Summary */}';
swap(dash, sum, '<Trending />\n\n      ' + sum);
swap(dash, 'Your Tracked Products', 'Know what it cost before you buy');

// 3. New theme: warm white, black type, orange accent, square bordered panels
for (const f of fs.readdirSync(src, { recursive: true }).map((n) => `${src}/${n}`)
  .concat('frontend/public/icon.svg', 'frontend/public/manifest.json', 'frontend/index.html')) {
  if (!/\.(tsx?|css|svg|json|html)$/.test(f)) continue;
  save(f, read(f).replace(/#0f766e/gi, '#f03603').replace(/#2dd4bf/gi, '#ff6a3d')
    .replace(/rgba\(15, 118, 110/g, 'rgba(240, 54, 3').replace(/#102a43/gi, '#100d0d'));
}
swap('frontend/index.html', '</head>',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&display=swap" />\n  </head>');
const css = `${src}/index.css`;
const base = read(css).split('/* PriceRecord theme')[0];
save(css, base + `/* PriceRecord theme */
:root {
  --primary: #f03603; --primary-dark: #c92d02; --background: #f9f6f4; --surface: #ffffff;
  --text: #100d0d; --text-muted: #625b58; --border: #d9d4d0; --shadow: none; --shadow-lg: none;
}
[data-theme="dark"] {
  --primary: #ff6a3d; --primary-dark: #f03603; --background: #100d0d; --surface: #1b1716;
  --text: #f9f6f4; --text-muted: #b5ada9; --border: #3a3331;
}
body { font-family: 'Inter Tight', system-ui, sans-serif; }
body .particle-background { display: none; }
body .navbar-brand-ghost, body .navbar-brand:hover .navbar-brand-ghost { background: none; color: var(--primary); text-shadow: none; }
body .btn, body input, body select, body .product-list-item, body .product-form, body .summary-card,
body .price-chart, body .settings-section, body .product-detail-card, body .panel { border-radius: 3px; }
body .product-list-item, body .product-form, body .summary-card, body .price-chart,
body .product-detail-card, body .panel { border: 1px solid var(--border); }
body .product-list-item:hover { border-color: var(--primary); transform: none; }
body .dashboard-header { padding: 3rem 0 1.5rem; }
body .dashboard-title { font-size: clamp(2rem, 6vw, 3.75rem); font-weight: 500; letter-spacing: -0.03em; line-height: 1.05; max-width: 16ch; }
body .product-progress-bar { background: var(--primary); }
body .products-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr)); gap: 1rem; }
body .product-list-item { flex-wrap: wrap; align-content: flex-start; padding-bottom: 2.25rem; }
body .product-info { order: 1; flex-basis: calc(100% - 120px); }
body .product-price-section { order: 2; flex-basis: 100%; align-items: flex-start; }
body .product-current-price { font-size: 1.75rem; color: var(--text); }
body .product-sparkline { order: 3; flex-basis: 100%; }
body .product-actions { order: 4; flex-basis: 100%; }
.was { color: var(--text-muted); font-size: 0.875rem; }
.panel { background: var(--surface); padding: 1.25rem; margin: 1.5rem 0; }
.panel h2 { font-size: 1.25rem; font-weight: 500; margin-bottom: 1rem; }
.panel table { width: 100%; border-collapse: collapse; }
.panel td { padding: 0.5rem 0; border-top: 1px solid var(--border); }
.panel td:last-child { text-align: right; }
.trend-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 0.75rem; }
.trend { display: flex; flex-direction: column; gap: 0.35rem; padding: 0.75rem; border: 1px solid var(--border); color: var(--text); }
.trend:hover { border-color: var(--primary); text-decoration: none; }
.trend img { height: 96px; object-fit: contain; }
.trend-name { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
`);

console.log('Done. Now run: docker compose up -d --build');
