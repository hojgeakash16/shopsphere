import { useState } from 'react';
import Hero from './Hero.jsx';
import Products from './Products.jsx';

const SORTS = {
  featured: ['Featured', () => 0],
  low: ['Price: low to high', (a, b) => a.pricePaise - b.pricePaise],
  high: ['Price: high to low', (a, b) => b.pricePaise - a.pricePaise],
  discount: ['Biggest discount', (a, b) => a.pricePaise / a.mrpPaise - b.pricePaise / b.mrpPaise],
};

export default function Home({ products, cart, category, query, onCategory, onSet, onOpen }) {
  const [sort, setSort] = useState('featured');
  const browsing = category === 'All' && !query;
  const text = query.trim().toLowerCase();
  const shown = products
    .filter((p) => (text
      ? `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(text)
      : category === 'All' || p.category === category))
    .sort(SORTS[sort][1]);

  // One picture per category for the shortcut tiles.
  const tiles = [...new Map(products.map((p) => [p.category, p])).values()];

  return (
    <>
      {browsing && (
        <>
          <Hero onCategory={onCategory} />
          <h2>Shop by category</h2>
          <div className="tiles">
            {tiles.map((p) => (
              <button key={p.category} onClick={() => onCategory(p.category)}>
                <img src={p.image} alt="" />
                <span>{p.category}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <div className="toolbar">
        <h2>{text ? `Results for "${query}"` : category === 'All' ? 'All products' : category} <small>({shown.length})</small></h2>
        <label>Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      </div>
      <Products products={shown} cart={cart} onSet={onSet} onOpen={onOpen} />
    </>
  );
}
