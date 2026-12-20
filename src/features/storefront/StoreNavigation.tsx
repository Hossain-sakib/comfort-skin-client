import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, House, LayoutDashboard, Mail, Menu, Phone, ShoppingCart, Store, UserRound, X } from 'lucide-react';
import { Brand } from '../../components/Brand';
import { HeaderSearch } from './HeaderSearch';
import { storeEmail, storePhone, storePhoneDisplay } from './contactLinks';
import { bannerLink, canOpenOwnerDashboard, contentLanguage, useAccount, useCart, useResource, type Banner, type Collection } from './model';
import { contentWidth } from './styles';

const headerLink = 'min-h-11 items-center gap-1.5 whitespace-nowrap text-[.87rem] no-underline underline-offset-4 hover:underline';
const headerAction = `${headerLink} [&>svg]:shrink-0 max-[620px]:min-w-11 max-[620px]:justify-center`;

export function ShopQuickAccess() {
  const { items } = useCart();
  const { user } = useAccount();
  const staff = canOpenOwnerDashboard(user);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const links = [
    { title: 'Home', route: '/', Icon: House },
    { title: 'Shop', route: '/shop', Icon: Store },
    { title: 'Cart', route: '/cart', Icon: ShoppingCart },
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
  const categories = useResource<Collection[]>(menu ? '/categories' : undefined);
  const collections = useResource<Collection[]>(menu ? '/collections' : undefined);
  const drawerRow = 'flex min-h-12 min-w-0 items-center justify-between gap-3 border-b border-neutral-200 px-4 py-2 text-sm no-underline hover:bg-neutral-50 aria-[current=page]:bg-[#e8eadf]';
  const closeMenu = () => setMenu(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const panel = dialog.current;
    if (menu && panel && !panel.open) panel.showModal();
    else if (!menu && panel?.open) panel.close();
  }, [menu]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 881px)');
    const closeAtDesktop = () => { if (desktop.matches) setMenu(false); };
    desktop.addEventListener('change', closeAtDesktop);
    return () => desktop.removeEventListener('change', closeAtDesktop);
  }, []);
  const links = [
    { name: 'Shop', to: '/shop' },
    { name: 'Wholesale', to: '/wholesale' },
    { name: 'Size guide', to: '/size-guide' },
  ];
  return <>
    <div className={`${contentWidth} hidden min-h-7 grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-center gap-3 bg-[#20271f] py-2 text-[.72rem] text-white md:grid`}>
      {announcement?.headline
        ? <a className="col-start-2 row-start-1 justify-self-center text-center underline underline-offset-3" href={bannerLink(announcement.destination, '/shop')}>{announcement.headline}</a>
        : <span className="col-start-2 row-start-1 justify-self-center text-center" lang="bn">সারা বাংলাদেশে ডেলিভারি</span>}
      <a className="col-start-1 row-start-1 inline-flex min-h-6 items-center gap-2.5 justify-self-start hover:underline" href={`mailto:${storeEmail}`}><Mail size={13} aria-hidden="true" />shop@comfortskinbd.com</a>
      <a className="col-start-3 row-start-1 inline-flex min-h-6 items-center gap-2.5 justify-self-end hover:underline" href={`tel:${storePhone}`}><Phone size={13} aria-hidden="true" />{storePhoneDisplay}</a>
    </div>
    <header className="sticky top-0 z-30 border-b border-[#424b3f] bg-[#20271f] text-white">
      <div className={`${contentWidth} grid min-h-[52px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 min-[881px]:min-h-[68px] min-[881px]:gap-6`}>
        <button ref={menuButton} type="button" className="grid size-11 place-items-center justify-self-start rounded-md hover:bg-white/10 min-[881px]:hidden"
          aria-expanded={menu} aria-controls="shop-mobile-links" aria-label="Open menu" onClick={() => setMenu(true)}><Menu size={22} aria-hidden="true" /></button>
        <Link className="inline-flex items-center no-underline" aria-label="Comfort Skin home" to="/"><Brand inverse className="w-[112px] min-[390px]:w-[120px] min-[881px]:w-[155px]" /></Link>
        <nav className="hidden items-center justify-center gap-6 min-[881px]:flex" aria-label="Main navigation">
          {links.map(link => <NavLink className={`inline-flex ${headerLink} aria-[current=page]:font-bold aria-[current=page]:underline`} key={link.to} to={link.to}>{link.name}</NavLink>)}
        </nav>
        <nav className="flex items-center justify-self-end gap-0.5 min-[881px]:gap-4" aria-label="Shop tools">
          <HeaderSearch />
          {staff && <Link className={`${headerAction} hidden min-[881px]:inline-flex`} to="/admin"><LayoutDashboard size={18} aria-hidden="true" /><span className="max-xl:sr-only">Dashboard</span></Link>}
          <Link className={`${headerAction} hidden min-[881px]:inline-flex`} to="/account" aria-label="Account"><UserRound size={19} aria-hidden="true" /></Link>
          <Link className="relative grid size-10 place-items-center rounded-md hover:bg-white/10 min-[881px]:size-11" to="/cart" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
            <ShoppingCart size={20} aria-hidden="true" />
            {count > 0 && <span className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-[#34422e] px-1 text-center text-[.65rem] tabular-nums text-white">{count}</span>}
          </Link>
        </nav>
      </div>
    </header>
    <dialog ref={dialog} id="shop-mobile-links" className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(80vw,22rem)] max-w-none border-r border-[#dedbd4] bg-white p-0 text-[#242a22] shadow-xl backdrop:bg-black/45"
      onClose={() => { setMenu(false); if (menuButton.current?.offsetWidth) menuButton.current.focus(); }}
      onClick={event => { if (event.target === event.currentTarget) setMenu(false); }}
      aria-label="Mobile navigation">
      <div className="min-h-full pb-5">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-neutral-200 bg-white py-1 pr-2 pl-4">
          <h2 className="text-base font-bold">Menu</h2>
          <button type="button" autoFocus className="grid size-11 place-items-center rounded-md hover:bg-neutral-100" aria-label="Close menu" onClick={closeMenu}><X size={20} aria-hidden="true" /></button>
        </div>
        <nav aria-label="Shop navigation" key={navigation.pathname}>
          <NavLink className={drawerRow} to="/shop" end onClick={closeMenu}>Shop</NavLink>
          {categories.data?.map(category => {
            const label = category.name === 'Men’s Trunks' ? 'পুরুষদের ট্রাঙ্কস' : category.name;
            return <Link className={drawerRow} key={category.id} to={`/shop?category=${encodeURIComponent(category.slug)}`} onClick={closeMenu}>
              <span lang={contentLanguage(label)}>{label}</span>
            </Link>;
          })}
          {!!collections.data?.length && <details className="group">
            <summary className={`${drawerRow} cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden`}>Collections <ChevronDown size={16} className="group-open:rotate-180" aria-hidden="true" /></summary>
            {collections.data.map(collection => <NavLink className={`${drawerRow} bg-neutral-50 pl-7`} key={collection.id} to={`/collections/${encodeURIComponent(collection.slug)}`} onClick={closeMenu}>{collection.name}</NavLink>)}
          </details>}
          <NavLink className={drawerRow} to="/wholesale" onClick={closeMenu}>Wholesale</NavLink>
          <div className="mt-4 border-t border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs font-semibold text-neutral-600">Help and account</div>
          <details className="group">
            <summary className={`${drawerRow} cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden`}>Shopping help <ChevronDown size={16} className="group-open:rotate-180" aria-hidden="true" /></summary>
            {[
              { name: 'Size guide', to: '/size-guide' },
              { name: 'Track an order', to: '/track' },
              { name: 'Delivery and returns', to: '/help' },
            ].map(link => <NavLink className={`${drawerRow} bg-neutral-50 pl-7`} key={link.to} to={link.to} onClick={closeMenu}>{link.name}</NavLink>)}
          </details>
          <NavLink className={drawerRow} to="/account" onClick={closeMenu}>My account</NavLink>
          {staff && <NavLink className={drawerRow} to="/admin" onClick={closeMenu}>Dashboard</NavLink>}
        </nav>
      </div>
    </dialog>
  </>;
}
