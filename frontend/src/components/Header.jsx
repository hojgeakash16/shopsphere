export default function Header({ session, count, query, category, categories, onSearch, onCategory, onNavigate, onSignOut }) {
  return (
    <header>
      <div className="strip">Demo store · Test payments only · No real orders are shipped</div>
      <div className="bar">
        <button className="logo" onClick={() => onCategory('All')}>Shop<span>Sphere</span></button>
        <input className="search" type="search" placeholder="Search for phones, laptops, appliances…"
          aria-label="Search products" value={query} onChange={(e) => onSearch(e.target.value)} />
        <nav>
          {session ? (
            <>
              <button onClick={() => onNavigate('orders')}>My orders</button>
              <button onClick={onSignOut}>Sign out</button>
            </>
          ) : (
            <button onClick={() => onNavigate('login')}>Sign in</button>
          )}
          <button className="cart-button" onClick={() => onNavigate(session ? 'cart' : 'login')}>
            Cart <b>{count}</b>
          </button>
        </nav>
      </div>
      <div className="categories">
        {categories.map((c) => (
          <button key={c} className={c === category ? 'active' : ''} onClick={() => onCategory(c)}>{c}</button>
        ))}
      </div>
    </header>
  );
}
