import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Header from './components/Header.jsx';
import Home from './components/Home.jsx';
import ProductDetail from './components/ProductDetail.jsx';
import Cart from './components/Cart.jsx';
import Orders from './components/Orders.jsx';
import Login from './components/Login.jsx';

const saved = () => {
  try { return JSON.parse(sessionStorage.getItem('session')); } catch { return null; }
};

export default function App() {
  const [session, setSession] = useState(saved);
  const [view, setView] = useState('home');
  const [selected, setSelected] = useState(null);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [message, setMessage] = useState('');

  const go = useCallback((next) => {
    setView(next);
    setMessage('');
    window.scrollTo(0, 0);
  }, []);

  const signOut = useCallback(() => {
    sessionStorage.removeItem('session');
    setSession(null);
    setCart([]);
    go('home');
  }, [go]);

  const fail = useCallback((err) => {
    if (err.status === 401 && session) { signOut(); setView('login'); }
    setMessage(err.message);
  }, [session, signOut]);

  const loadProducts = useCallback(() => api('/products').then(setProducts).catch(fail), [fail]);
  useEffect(() => { loadProducts(); }, [loadProducts]);
  useEffect(() => {
    if (session) api('/cart', { token: session.token }).then((c) => setCart(c.items)).catch(fail);
  }, [session, fail]);
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(''), 3500);
    return () => clearTimeout(timer);
  }, [message]);

  const signIn = (data) => {
    sessionStorage.setItem('session', JSON.stringify(data));
    setSession(data);
    go('home');
    setMessage(`Welcome, ${data.user.name}`);
  };

  async function setQuantity(productId, quantity) {
    if (!session) { go('login'); setMessage('Sign in to add items'); return false; }
    try {
      const c = await api(`/cart/items/${productId}`, { method: 'PUT', body: { quantity }, token: session.token });
      setCart(c.items);
      setMessage('Cart updated');
      return true;
    } catch (err) { fail(err); return false; }
  }

  async function buyNow(productId) {
    const already = cart.find((i) => i.productId === productId);
    if (already || await setQuantity(productId, 1)) go('cart');
  }

  async function placeOrder(paymentMethod) {
    try {
      await api('/orders', { method: 'POST', body: { paymentMethod }, token: session.token });
      setCart([]);
      go('orders');
      setMessage('Order placed');
      loadProducts();
    } catch (err) { fail(err); }
  }

  const open = (id) => { setSelected(id); go('product'); };
  const product = products.find((p) => p.id === selected);

  return (
    <>
      <Header
        session={session}
        count={cart.reduce((n, i) => n + i.quantity, 0)}
        query={query}
        category={category}
        categories={['All', ...new Set(products.map((p) => p.category))]}
        onSearch={(q) => { setQuery(q); setView('home'); }}
        onCategory={(c) => { setCategory(c); setQuery(''); go('home'); }}
        onNavigate={go}
        onSignOut={signOut}
      />
      <main>
        {message && <p className="toast" role="status">{message}</p>}
        {view === 'home' && (
          <Home products={products} cart={cart} category={category} query={query}
            onCategory={setCategory} onSet={setQuantity} onOpen={open} />
        )}
        {view === 'product' && product && (
          <ProductDetail product={product} cart={cart} onSet={setQuantity} onBuy={buyNow} onBack={() => go('home')} />
        )}
        {view === 'cart' && <Cart products={products} cart={cart} onSet={setQuantity} onCheckout={placeOrder} onShop={() => go('home')} />}
        {view === 'orders' && <Orders token={session.token} onError={fail} />}
        {view === 'login' && <Login onSignIn={signIn} onError={fail} />}
      </main>
      <footer>
        <strong>ShopSphere</strong>
        <span>DevOps capstone demo store. Products, prices and payments are not real.</span>
      </footer>
    </>
  );
}
