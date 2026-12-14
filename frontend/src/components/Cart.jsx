import { useState } from 'react';
import { rupees } from '../api.js';
import Price from './Price.jsx';

export default function Cart({ products, cart, onSet, onCheckout, onShop }) {
  const [method, setMethod] = useState('card');
  const [busy, setBusy] = useState(false);
  if (!cart.length) {
    return (
      <div className="empty">
        <p>Your cart is empty.</p>
        <button className="primary" onClick={onShop}>Start shopping</button>
      </div>
    );
  }

  const lines = cart.map((i) => ({ ...i, product: products.find((p) => p.id === i.productId) }))
    .filter((l) => l.product);
  const total = lines.reduce((sum, l) => sum + l.product.pricePaise * l.quantity, 0);
  const mrp = lines.reduce((sum, l) => sum + (l.product.mrpPaise || l.product.pricePaise) * l.quantity, 0);

  async function pay() {
    setBusy(true);
    await onCheckout(method);
    setBusy(false);
  }

  return (
    <>
      <h2>Shopping cart</h2>
      <div className="checkout">
        <section className="panel">
          {lines.map((l) => (
            <div key={l.productId} className="line item">
              <img src={l.product.image} alt="" />
              <div>
                <strong>{l.product.name}</strong>
                <Price product={l.product} />
                <span className="stepper">
                  <button aria-label={`Remove one ${l.product.name}`} onClick={() => onSet(l.productId, l.quantity - 1)}>−</button>
                  {l.quantity}
                  <button aria-label={`Add one ${l.product.name}`} disabled={l.quantity >= 10} onClick={() => onSet(l.productId, l.quantity + 1)}>+</button>
                </span>
                <button className="link" onClick={() => onSet(l.productId, 0)}>Remove</button>
              </div>
            </div>
          ))}
        </section>
        <aside className="panel summary">
          <h3>Order summary</h3>
          <div className="row"><span>MRP total</span><span>{rupees(mrp)}</span></div>
          <div className="row saving"><span>Discount</span><span>− {rupees(mrp - total)}</span></div>
          <div className="row total"><strong>Amount payable</strong><strong>{rupees(total)}</strong></div>
          <label>Payment method
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="card">Test card (succeeds)</option>
              <option value="fail-card">Test card (declined)</option>
            </select>
          </label>
          <button className="primary" disabled={busy} onClick={pay}>{busy ? 'Processing…' : 'Place order'}</button>
        </aside>
      </div>
    </>
  );
}
