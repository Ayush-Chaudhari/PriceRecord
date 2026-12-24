import { PriceHistory } from '../api/client';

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
