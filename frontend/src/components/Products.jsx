import Price from './Price.jsx';

export default function Products({ products, cart, onSet, onOpen }) {
  if (!products.length) return <p className="empty">No products found.</p>;
  return (
    <div className="grid">
      {products.map((p) => {
        const inCart = cart.find((i) => i.productId === p.id)?.quantity || 0;
        return (
          <article key={p.id} className="card">
            <button className="open" onClick={() => onOpen(p.id)}>
              <img src={p.image} alt={p.name} loading="lazy" />
              <h3>{p.name}</h3>
            </button>
            <p>{p.description}</p>
            <Price product={p} />
            {p.stock > 0 && p.stock <= 10 && <span className="low">Only {p.stock} left</span>}
            <button className="primary" disabled={p.stock === 0 || inCart >= 10} onClick={() => onSet(p.id, inCart + 1)}>
              {p.stock === 0 ? 'Sold out' : inCart ? `Add one more (${inCart})` : 'Add to cart'}
            </button>
          </article>
        );
      })}
    </div>
  );
}
