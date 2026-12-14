import Price from './Price.jsx';

export default function ProductDetail({ product, cart, onSet, onBuy, onBack }) {
  const inCart = cart.find((i) => i.productId === product.id)?.quantity || 0;
  const unavailable = product.stock === 0;
  return (
    <>
      <button className="link" onClick={onBack}>← Back to products</button>
      <section className="detail panel">
        <img src={product.image} alt={product.name} />
        <div>
          <small>{product.category}</small>
          <h1>{product.name}</h1>
          <p>{product.description}</p>
          <Price product={product} />
          <p className={unavailable ? 'low' : 'stock'}>{unavailable ? 'Out of stock' : `In stock: ${product.stock}`}</p>
          <div className="actions">
            <button className="primary" disabled={unavailable || inCart >= 10} onClick={() => onSet(product.id, inCart + 1)}>
              {inCart ? `Add one more (${inCart})` : 'Add to cart'}
            </button>
            <button className="buy" disabled={unavailable} onClick={() => onBuy(product.id)}>Buy now</button>
          </div>
        </div>
      </section>
    </>
  );
}
