import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { api, type User } from './api';
import { Brand } from './Brand';
import { AccountContext, CartContext, bannerLink, loadCart, useCart, useResource, type Banner, type CartItem } from './shop';
import { CatalogPage, HomePage, ProductPage, SizeGuide, StoreInfo } from './Catalog';
import { AccountPage, CartPage, CheckoutPage, OrderPage, TrackPage } from './Shopping';
import WholesalePage from './Wholesale';
import './storefront.css';

function Header({ announcement }: { announcement?: Banner }) {
  const { items } = useCart();
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const [menu, setMenu] = useState(false);
  const navigation = useLocation();
  const links = [
    { name: 'Shop', to: '/shop' },
    { name: 'Size guide', to: '/size-guide' },
    { name: 'Wholesale', to: '/wholesale' },
  ];
  return <>
    <div className="shop-announcement">
      {announcement?.headline
        ? <a href={bannerLink(announcement.destination, '/shop')}>{announcement.headline}</a>
        : 'Delivery across Bangladesh'}
    </div>
    <header className="shop-head">
      <div className="shop-wrap shop-head-inner">
        <button type="button" className="shop-menu-trigger" aria-expanded={menu} aria-controls="shop-mobile-links" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu((value) => !value)}>
          {menu ? <X size={23} /> : <Menu size={23} />}
        </button>
        <nav className="shop-main-nav" aria-label="Main navigation">
          {links.map((link) => <NavLink key={link.to} to={link.to}>{link.name}</NavLink>)}
        </nav>
        <Link className="shop-wordmark" to="/" onClick={() => setMenu(false)}><Brand /></Link>
        <nav className="shop-head-actions" aria-label="Shop tools">
          <Link to="/shop#shop-search" aria-label="Search products" onClick={() => setMenu(false)}><Search size={19} /><span>Search</span></Link>
          <Link to="/account" aria-label="Account" onClick={() => setMenu(false)}><UserRound size={19} /><span>Account</span></Link>
          <Link to="/cart" aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`} onClick={() => setMenu(false)}>
            <ShoppingBag size={19} /><span className="shop-bag-count">{count}</span>
          </Link>
        </nav>
      </div>
      {menu && <nav className="shop-wrap shop-mobile-nav" id="shop-mobile-links" aria-label="Mobile navigation" key={navigation.pathname}>
        {links.map((link) => <NavLink key={link.to} to={link.to} onClick={() => setMenu(false)}>{link.name}</NavLink>)}
      </nav>}
    </header>
  </>;
}

function Footer() {
  return <footer className="shop-footer">
    <div className="shop-wrap">
      <div className="shop-footer-top">
        <div>
          <Link className="shop-wordmark" to="/"><Brand inverse /></Link>
          <p>Underwear for your everyday rotation.</p>
        </div>
        <nav aria-label="Shop and account">
          <h2>Shop</h2>
          <Link to="/shop">All underwear</Link>
          <Link to="/size-guide">Size guide</Link>
          <Link to="/wholesale">Wholesale</Link>
        </nav>
        <nav aria-label="Order help">
          <h2>Help</h2>
          <Link to="/track">Track an order</Link>
          <Link to="/help">Delivery and returns</Link>
          <Link to="/account">My account</Link>
        </nav>
      </div>
      <div className="shop-footer-bottom">
        <span>© {new Date().getFullYear()} Comfort Skin</span>
        <span>Bangladesh · BDT</span>
      </div>
    </div>
  </footer>;
}

export default function Storefront() {
  const [items, setItems] = useState(loadCart);
  const [user, setUser] = useState<User | null>();
  const location = useLocation();
  const campaigns = useResource<Banner[]>('/banners');
  const banners = Array.isArray(campaigns.data) ? campaigns.data : [];

  useEffect(() => {
    const control = new AbortController();
    void api<{ user: User | null }>('/auth/me', { signal: control.signal }).then(
      (response) => { if (!control.signal.aborted) setUser(response.user); },
      () => { if (!control.signal.aborted) setUser(null); },
    );
    return () => control.abort();
  }, []);

  useEffect(() => {
    try { localStorage.setItem('comfort-skin-cart', JSON.stringify(items)); }
    catch { /* The bag still works until the current page is closed. */ }
  }, [items]);

  useEffect(() => {
    if (location.hash) {
      requestAnimationFrame(() => {
        const target = document.getElementById(location.hash.slice(1));
        target?.scrollIntoView();
        if (target instanceof HTMLInputElement) target.focus({ preventScroll: true });
      });
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash]);

  function add(next: CartItem) {
    setItems((current) => {
      const previous = current.find((entry) => entry.variantId === next.variantId);
      if (!previous) return [...current, next];
      const quantity = Math.min(previous.quantity + next.quantity, next.availability ?? 99, 99);
      return current.map((entry) => entry.variantId === next.variantId ? { ...next, quantity } : entry);
    });
  }

  function update(id: CartItem['variantId'], quantity: number) {
    setItems((current) => current.flatMap((entry) => {
      if (entry.variantId !== id) return [entry];
      if (quantity < 1) return [];
      return [{ ...entry, quantity: Math.min(quantity, entry.availability ?? 99, 99) }];
    }));
  }

  return <AccountContext.Provider value={{ user, setUser }}>
    <CartContext.Provider value={{ items, add, update, clear: () => setItems([]) }}>
      <div className="storefront">
        <a className="shop-skip" href="#shop-main">Skip to content</a>
        <Header announcement={banners.find((banner) => banner.placement === 'announcement')} />
        <main id="shop-main">
          <Routes>
            <Route index element={<HomePage banners={banners} />} />
            <Route path="shop" element={<CatalogPage banners={banners} />} />
            <Route path="collections/:slug" element={<CatalogPage banners={banners} />} />
            <Route path="products/:slug" element={<ProductPage />} />
            <Route path="size-guide" element={<SizeGuide />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="orders/:reference" element={<OrderPage />} />
            <Route path="account/*" element={<AccountPage />} />
            <Route path="track" element={<TrackPage />} />
            <Route path="wholesale/*" element={<WholesalePage banner={banners.find((banner) => banner.placement === 'wholesale')} />} />
            <Route path="help" element={<StoreInfo />} />
            <Route path="*" element={<section className="shop-wrap shop-page shop-stack"><h1 className="shop-title">Page unavailable</h1><Link className="shop-link" to="/shop">Browse underwear</Link></section>} />
          </Routes>
        </main>
        <Footer />
      </div>
    </CartContext.Provider>
  </AccountContext.Provider>;
}
