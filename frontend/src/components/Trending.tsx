import { useEffect, useState } from 'react';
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
              {i.drop_pct && i.drop_pct > 0 ? `, down ${i.drop_pct.toFixed(0)}%` : ''}
            </small>
          </a>
        ))}
      </div>
    </section>
  );
}
