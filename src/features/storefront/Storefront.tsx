import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api, type User } from '../../lib/api';
import { AccountContext, CartContext, loadCart, useResource, type Banner, type CartItem } from './model';
import { StoreFooter } from './StoreFooter';
import { StorefrontRoutes } from './StorefrontRoutes';
import { ShopQuickAccess, StoreHeader } from './StoreNavigation';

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
    catch { /* The cart still works until the current page is closed. */ }
  }, [items]);

  useEffect(() => {
    if (location.hash) {
      requestAnimationFrame(() => {
        const target = document.getElementById(location.hash.slice(1));
        target?.scrollIntoView();
        if (target instanceof HTMLInputElement) target.focus({ preventScroll: true });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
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
      <div className="bg-[#f8f6f0] pb-[calc(3.85rem+env(safe-area-inset-bottom))] text-[#141414] [font-synthesis:none] md:pb-0 [&_button:disabled]:cursor-default [&_button:disabled]:opacity-50 [&_button:enabled]:cursor-pointer">
        <a className="fixed -top-40 left-4 z-40 bg-white p-4 underline focus:top-4" href="#shop-main">Skip to content</a>
        <StoreHeader announcement={banners.find((banner) => banner.placement === 'announcement')} />
        <main id="shop-main" tabIndex={-1}>
          <StorefrontRoutes banners={banners} />
        </main>
        <StoreFooter />
        <ShopQuickAccess />
      </div>
    </CartContext.Provider>
  </AccountContext.Provider>;
}
