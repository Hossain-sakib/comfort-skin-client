import { useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { House, LayoutDashboard, Mail, Menu, Phone, ShoppingBag, Store, UserRound, X } from 'lucide-react';
import { Brand } from '../../components/Brand';
import { HeaderSearch } from './HeaderSearch';
import { storeEmail, storePhone, storePhoneDisplay } from './contactLinks';
import { bannerLink, canOpenOwnerDashboard, useAccount, useCart, type Banner } from './model';
import { contentWidth } from './styles';

const headerLink = 'inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-[.87rem] no-underline underline-offset-4 hover:underline';
const headerAction = `${headerLink} [&>svg]:shrink-0 max-[620px]:min-w-11 max-[620px]:justify-center`;

export function ShopQuickAccess() {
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

export function StoreHeader({ announcement }: { announcement?: Banner }) {
  const { items } = useCart();
  const { user } = useAccount();
  const staff = canOpenOwnerDashboard(user);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useLocation();
  const links = [
    { name: 'Wholesale', to: '/wholesale' },
    { name: 'Shop', to: '/shop' },
    { name: 'Size guide', to: '/size-guide' },
  ];
  return <>
    <div className={`${contentWidth} hidden min-h-7 grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-center gap-3 bg-[#111] py-2 text-[.72rem] text-white md:grid`}>
      {announcement?.headline
        ? <a className="col-start-2 row-start-1 justify-self-center text-center underline underline-offset-3" href={bannerLink(announcement.destination, '/shop')}>{announcement.headline}</a>
        : <span className="col-start-2 row-start-1 justify-self-center text-center">Delivery across Bangladesh</span>}
      <a className="col-start-1 row-start-1 inline-flex min-h-6 items-center gap-2.5 justify-self-start hover:underline" href={`mailto:${storeEmail}`}><Mail size={13} aria-hidden="true" />shop@comfortskinbd.com</a>
      <a className="col-start-3 row-start-1 inline-flex min-h-6 items-center gap-2.5 justify-self-end hover:underline" href={`tel:${storePhone}`}><Phone size={13} aria-hidden="true" />{storePhoneDisplay}</a>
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
      <nav inert={!menu} className={`absolute top-full left-0 z-10 hidden max-h-[calc(100dvh-5rem)] w-full flex-col overflow-y-auto border-b border-neutral-200 bg-white px-4 py-3 shadow-xl motion-safe:transition-[translate,opacity] motion-safe:duration-300 motion-safe:ease-out max-[880px]:flex ${menu ? 'translate-x-0 opacity-100' : 'pointer-events-none -translate-x-full opacity-0'}`} id="shop-mobile-links" aria-label="Mobile navigation" key={navigation.pathname}>
        {staff && <NavLink className="flex min-h-12 items-center rounded-md px-3 text-sm font-semibold hover:bg-neutral-100" to="/account" onClick={() => setMenu(false)}>My account</NavLink>}
        {links.map((link) => <NavLink className="flex min-h-12 items-center justify-between gap-3 rounded-md px-3 text-sm font-semibold no-underline hover:bg-neutral-100 aria-[current=page]:bg-neutral-100" key={link.to} to={link.to} onClick={() => setMenu(false)}>{link.name}<span aria-hidden="true">›</span></NavLink>)}
      </nav>
    </header>
  </>;
}

