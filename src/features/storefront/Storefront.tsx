import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { House, LayoutDashboard, Menu, ShoppingBag, Store, UserRound, X } from 'lucide-react';
import { api, type User } from '../../lib/api';
import { Brand } from '../../components/Brand';
import { AccountContext, CartContext, bannerLink, loadCart, canOpenOwnerDashboard, useAccount, useCart, useResource, type Banner, type CartItem } from './model';
import { CatalogPage, ProductPage, SizeGuide, StoreInfo } from '../catalog/Catalog';
import { CookieNotice, StorePolicy } from './StorePolicies';
import { HomePage } from './HomePage';
import { HeaderSearch } from "./HeaderSearch";
import { Page } from '../../components/Page';
import { AccountPage } from '../account/AccountPage';
import { CartPage } from '../cart/CartPage';
import { CheckoutPage } from '../checkout/CheckoutPage';
import { OrderPage, TrackPage } from '../orders/OrderPages';
import WholesalePage from '../wholesale/Wholesale';
import { contentWidth, underlinedLink } from './styles';

const headerLink = 'inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-[.87rem] no-underline underline-offset-4 hover:underline';
const headerAction = `${headerLink} [&>svg]:shrink-0 max-[620px]:min-w-11 max-[620px]:justify-center`;

function ShopQuickAccess() {
  const { items } = useCart();
  const { user } = useAccount();
  const staff = canOpenOwnerDashboard(user);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const links = [
    { title: 'Home', route: '/', Icon: House },
    { title: 'Shop', route: '/shop', Icon: Store },
    { title: 'Bag', route: '/cart', Icon: ShoppingBag },
    staff ? { title: 'Dashboard', route: '/admin', Icon: LayoutDashboard } : { title: 'Account', route: '/account', Icon: UserRound },
  ];
  return <nav aria-label="Shop quick access" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-0.5 border-t border-[#d2d2d2] bg-[#fafafa]/95 px-2 pt-1 pb-[calc(.25rem+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden print:hidden">
    {links.map(({ title, route, Icon }) => <NavLink key={route} to={route} end={route === '/'}
      className="relative grid min-h-13 min-w-0 place-content-center justify-items-center gap-1 rounded-md text-[.69rem] leading-none text-[#4b4b4b] no-underline motion-safe:transition-colors aria-[current=page]:bg-[#e8e8e8] aria-[current=page]:font-bold aria-[current=page]:text-[#171717]">
      <span className="relative"><Icon size={19} strokeWidth={1.65} aria-hidden="true" />{route === '/cart' && count > 0 && <span className="absolute -top-1 -right-2.5 min-w-4 rounded-sm bg-[#1e1e1e] px-0.5 py-[2px] text-center text-[.59rem] text-white">{count}</span>}</span>
      {title}
    </NavLink>)}
  </nav>;
}

function Header({ announcement }: { announcement?: Banner }) {
  const { items } = useCart();
  const { user } = useAccount();
  const staff = canOpenOwnerDashboard(user);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useLocation();
  const links = [
    { name: 'Shop', to: '/shop' },
    { name: 'Size guide', to: '/size-guide' },
    { name: 'Wholesale', to: '/wholesale' },
  ];
  return <>
    <div className="min-h-7 bg-[#111] px-[clamp(1rem,3.8vw,4.5rem)] py-1.5 text-center text-[.72rem] tracking-[.07em] text-white">
      {announcement?.headline
        ? <a className="underline underline-offset-3" href={bannerLink(announcement.destination, '/shop')}>{announcement.headline}</a>
        : 'Delivery across Bangladesh'}
    </div>
    <header className="sticky top-0 z-30 border-b border-[#d3d3d3] bg-white/95 backdrop-blur-md" onKeyDown={(event) => {
      if (event.key === 'Escape' && menu) {
        setMenu(false);
        menuButton.current?.focus();
      }
    }}>
      <div className={`${contentWidth} grid min-h-[72px] grid-cols-[1fr_auto_1fr] items-center gap-x-6 max-[880px]:min-h-[54px] max-[880px]:grid-cols-[auto_1fr_auto] max-[880px]:gap-2 max-[370px]:gap-1`}>
        <button ref={menuButton} type="button" className="hidden min-h-11 min-w-11 place-items-center p-1 max-[880px]:inline-grid" aria-expanded={menu} aria-controls="shop-mobile-links" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu((value) => !value)}>
          {menu ? <X size={23} /> : <Menu size={23} />}
        </button>
        <nav className="flex items-center gap-[clamp(.8rem,2.3vw,2rem)] max-[880px]:hidden" aria-label="Main navigation">
          {links.map((link) => <NavLink className={headerLink} key={link.to} to={link.to}>{link.name}</NavLink>)}
        </nav>
        <Link className="inline-flex items-center no-underline max-[880px]:justify-self-center" to="/" onClick={() => setMenu(false)}><Brand className="w-[153px] max-[880px]:w-[126px] max-[370px]:w-[104px]" /></Link>
        <nav className="flex items-center justify-end gap-4 max-[880px]:gap-2 max-[620px]:gap-0" aria-label="Shop tools">
          <HeaderSearch />
          {staff && <Link className={`${headerAction} max-md:hidden`} to="/admin" onClick={() => setMenu(false)}><LayoutDashboard size={18} aria-hidden="true" /><span>Dashboard</span></Link>}
          <Link className={`${headerAction} max-md:hidden`} to="/account" aria-label="Account" onClick={() => setMenu(false)}><UserRound size={19} /><span className={staff ? "max-lg:sr-only" : ""}>Account</span></Link>
          <Link className={`${headerAction} max-md:hidden`} to="/cart" aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`} onClick={() => setMenu(false)}>
            <ShoppingBag size={19} /><span className="-ml-[.15rem] tabular-nums">{count}</span>
          </Link>
        </nav>
      </div>
      <div aria-hidden="true" onClick={() => setMenu(false)} className={`fixed inset-x-0 top-full z-0 hidden h-dvh bg-black/40 motion-safe:transition-opacity motion-safe:duration-300 max-[880px]:block ${menu ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
      <nav inert={!menu} className={`absolute top-full left-0 z-10 hidden max-h-[calc(100dvh-5rem)] w-[min(84vw,22rem)] flex-col overflow-y-auto border-r border-b border-neutral-200 bg-white px-4 py-3 shadow-xl motion-safe:transition-[translate,opacity] motion-safe:duration-300 motion-safe:ease-out max-[880px]:flex ${menu ? 'translate-x-0 opacity-100' : 'pointer-events-none -translate-x-full opacity-0'}`} id="shop-mobile-links" aria-label="Mobile navigation" key={navigation.pathname}>
        {staff && <NavLink className="flex min-h-12 items-center rounded-md px-3 text-sm font-semibold hover:bg-neutral-100" to="/account" onClick={() => setMenu(false)}>My account</NavLink>}
        {links.map((link) => <NavLink className="flex min-h-12 items-center justify-between gap-3 rounded-md px-3 text-sm font-semibold no-underline hover:bg-neutral-100 aria-[current=page]:bg-neutral-100" key={link.to} to={link.to} onClick={() => setMenu(false)}>{link.name}<span aria-hidden="true">›</span></NavLink>)}
      </nav>
    </header>
  </>;
}

function FooterNavigation({ title, label, links }: { title: string; label: string; links: { to: string; text: string }[] }) {
  return <nav aria-label={label}>
    <h2 className="mb-2 text-[.82rem] font-extrabold tracking-[.13em] uppercase">{title}</h2>
    {links.map(({ to, text }) => <Link className="block min-h-[35px] w-fit pt-[.45rem] text-sm text-[#eee] no-underline hover:underline" key={to} to={to}>{text}</Link>)}
  </nav>;
}

function Footer() {
  return <footer className="bg-[#171717] py-[clamp(2.6rem,6vw,5rem)] text-white">
    <div className={contentWidth}>
      <div className="grid grid-cols-[1.7fr_1fr_1fr] gap-8 max-[620px]:grid-cols-2 max-[620px]:gap-[1.35rem]">
        <div className="max-[620px]:col-span-full">
          <Link className="inline-flex items-center no-underline" to="/"><Brand inverse className="w-[153px] max-[880px]:w-[126px]" /></Link>
          <p className="mt-3 max-w-[35ch] leading-[1.55] text-[#d0d0d0]">Men’s trunks in single pairs and boxes of three.</p>
          <a className="mt-3 inline-flex min-h-11 items-center text-sm underline underline-offset-4" href="mailto:shop@comfortskinbd.com">shop@comfortskinbd.com</a>
        </div>
        <FooterNavigation title="Shop" label="Shop and account" links={[
          { to: '/shop', text: 'All underwear' }, { to: '/size-guide', text: 'Size guide' }, { to: '/wholesale', text: 'Wholesale' },
        ]} />
        <FooterNavigation title="Help" label="Order help" links={[
          { to: '/track', text: 'Track an order' }, { to: '/shipping', text: 'Shipping' }, { to: '/returns', text: 'Returns' }, { to: '/privacy', text: 'Privacy' }, { to: '/terms', text: 'Terms' }, { to: '/account', text: 'My account' },
        ]} />
      </div>
      <div className="mt-8 flex justify-between gap-4 border-t border-[#444] pt-4 text-[.86rem] text-[#ccc] max-[620px]:flex-wrap">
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
      <div className="bg-white pb-[calc(3.85rem+env(safe-area-inset-bottom))] text-[#141414] [font-synthesis:none] md:pb-0 [&_button:disabled]:cursor-default [&_button:disabled]:opacity-50 [&_button:enabled]:cursor-pointer">
        <a className="fixed -top-40 left-4 z-40 bg-white p-4 underline focus:top-4" href="#shop-main">Skip to content</a>
        <Header announcement={banners.find((banner) => banner.placement === 'announcement')} />
        <main id="shop-main" tabIndex={-1}>
          <Routes>
            <Route index element={<HomePage banners={banners} />} />
            <Route path="shop" element={<CatalogPage banners={banners} />} />
            <Route path="collections/:slug" element={<CatalogPage banners={banners} />} />
            <Route path="products/:slug" element={<ProductPage banners={banners} />} />
            <Route path="size-guide" element={<SizeGuide />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="orders/:reference" element={<OrderPage />} />
            <Route path="account/*" element={<AccountPage />} />
            <Route path="track" element={<TrackPage />} />
            <Route path="wholesale/*" element={<WholesalePage banners={banners.filter((banner) => banner.placement === 'wholesale')} />} />
            <Route path="privacy" element={<StorePolicy kind="privacy" />} />
            <Route path="returns" element={<StorePolicy kind="returns" />} />
            <Route path="shipping" element={<StorePolicy kind="shipping" />} />
            <Route path="terms" element={<StorePolicy kind="terms" />} />
            <Route path="help" element={<StoreInfo />} />
            <Route path="*" element={<Page title="Page unavailable"><Link className={underlinedLink} to="/shop">Browse underwear</Link></Page>} />
          </Routes>
        </main>
        <Footer />
        <ShopQuickAccess />
        <CookieNotice />
      </div>
    </CartContext.Provider>
  </AccountContext.Provider>;
}
