import { useEffect, useState } from 'react';
import { api, rupees } from '../api.js';

export default function Orders({ token, onError }) {
  const [orders, setOrders] = useState(null);
  useEffect(() => { api('/orders', { token }).then(setOrders).catch(onError); }, [token, onError]);

  if (!orders) return <p>Loading…</p>;
  if (!orders.length) return <p>No orders yet.</p>;
  return (
    <section className="panel">
      {orders.map((o) => (
        <div key={o.id} className="line">
          <div className="row">
            <strong>#{o.id.slice(0, 8)}</strong>
            <span className={`badge ${o.status}`}>{o.status}</span>
            <strong>{rupees(o.totalPaise)}</strong>
          </div>
          <small>{new Date(o.createdAt).toLocaleString()} · {o.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}</small>
        </div>
      ))}
    </section>
  );
}
