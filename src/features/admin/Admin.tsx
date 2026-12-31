import { RecordsRoute } from './records/RecordsRoute';
import { CloseButton } from '../../components/CloseButton';
import { ShippingSettings } from './ShippingSettings';
import { PaymentSettings } from './PaymentSettings';
import { WholesaleContactSettings } from './WholesaleContactSettings';
import { MetaSettings } from '../marketing/MetaSettings';
import { ProfileAvatar, ProfileSettings } from '../account/ProfileSettings';
import { PasswordChange } from '../account/PasswordChange';
import { Preloader } from '../../components/Preloader';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Archive, Boxes, ChevronDown, ChartNoAxesCombined, ClipboardList, Eye, EyeOff, Layers3, LogOut, Menu, Package, Pencil, Plus, Search, Settings, Store, Tag, UsersRound, Warehouse, X } from 'lucide-react';
import { api, ApiError, type User } from '../../lib/api';
import { useResource } from '../storefront/model';
import { Brand } from '../../components/Brand';
import { WorkspaceNotifications } from './WorkspaceNotifications';
import SalesAnalytics from './SalesAnalytics';
import { resources, titleCase } from './config';
import { asRow, display, label, type Row } from './model';
import { AdminButton, AdminNotice, AdminPageHeading, AdminPanel, actionGroup, adminActionClass, controlClass, fieldLabelClass } from './ui';

const staff = (user: User | null): user is User => Boolean(user && user.role !== 'customer');
const navigationGroups = [
  { name: 'Catalog', Icon: Package },
  { name: 'Orders and customers', Icon: UsersRound },
  { name: 'Stock and purchasing', Icon: Warehouse },
  { name: 'Wholesale', Icon: Boxes },
  { name: 'Store content', Icon: Store },
  { name: 'Reports', Icon: ChartNoAxesCombined },
  { name: 'Settings', Icon: Settings },
];
const pageSearchTerms: Record<string, string> = {
  banners: 'CMS homepage carousel announcement campaign',
  variants: 'price size colour color swatches pack',
  inventory: 'stock quantity',
  'shipping-methods': 'delivery courier free shipping',
  'payment-methods': 'checkout COD payment gateway',
};
const authLayout = 'grid min-h-screen place-items-center bg-[#e8e8e8] p-5 [--font-display:var(--font-sans)]';
const workspaceNav = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-2 rounded-sm px-3 py-2 text-sm no-underline hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] ${isActive ? 'bg-neutral-950 font-semibold text-white hover:bg-neutral-800 focus-visible:outline-white' : 'text-neutral-800'}`;
const mobileNav = ({ isActive }: { isActive: boolean }) =>
  `grid min-h-12 min-w-0 flex-1 place-content-center justify-items-center gap-1 rounded-md px-1 text-center text-xs no-underline ${isActive ? 'bg-[#e8e8e8] font-semibold text-neutral-950' : 'text-neutral-700 hover:bg-neutral-100'}`;
const primaryResources = [
  { id: 'products', title: 'Products', Icon: Tag },
  { id: 'orders', title: 'Orders', Icon: ClipboardList },
  { id: 'inventory', title: 'Inventory', Icon: Archive },
];

export default function Admin() {
  const [user, setUser] = useState<User | null>();
  const [failure, setFailure] = useState('');
  const [menu, setMenu] = useState(false);
  const [pageSearch, setPageSearch] = useState('');
  const location = useLocation();
  const dashboard = useResource<Row>(user && staff(user) ? '/admin/dashboard' : undefined);
  const onOverview = /^\/admin\/?$/.test(location.pathname);
  const wasOnOverview = useRef(onOverview);
  const { retry: refreshDashboard } = dashboard;
  useEffect(() => {
    if (onOverview && !wasOnOverview.current) refreshDashboard();
    wasOnOverview.current = onOverview;
  }, [onOverview, refreshDashboard]);
  useEffect(() => {
    api<{ user: User | null }>('/auth/me').then(result => setUser(result.user)).catch(error => {
      setUser(null);
      if (!(error instanceof ApiError && error.status === 401)) setFailure(error.message);
    });
  }, []);
  useEffect(() => {
    if (!menu) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menu]);
  if (user === undefined) return <main className={authLayout}><Preloader label="Loading workspace…" /></main>;
  if (!staff(user)) return <SignIn notice={failure || (user ? 'Sign in with a staff account.' : '')} onSignIn={setUser} />;

  const visible: [string, { title: string; group: string }][] = Object.entries(resources)
    .filter(([, value]) => value.roles.includes(user.role));
  visible.push(['account', { title: 'My account', group: 'Settings' }]);
  if (user.role === 'admin') visible.push(['marketing', { title: 'Meta marketing', group: 'Store content' }]);
  const pageQuery = pageSearch.trim().toLowerCase();
  const matchedPages = new Map(visible.filter(([key, page]) =>
    `${page.title} ${page.group} ${pageSearchTerms[key] ?? ''}`.toLowerCase().includes(pageQuery)));
  const primaryPages = primaryResources.filter(({ id }) => matchedPages.has(id));
  const groupedPages = new Map<string, [string, { title: string; group: string }][]>();
  for (const entry of matchedPages) {
    if (primaryPages.some(page => page.id === entry[0])) continue;
    const group = entry[1].group;
    const entries = groupedPages.get(group);
    if (entries) entries.push(entry);
    else groupedPages.set(group, [entry]);
  }
  function closeNavigation() {
    setMenu(false);
    setPageSearch('');
  }
  const headerActionClass = 'interface-action--icon max-[760px]:size-11 max-[760px]:px-0';

  return <div className="min-h-screen bg-[#f2f2f2] pb-[calc(3.6rem+env(safe-area-inset-bottom))] text-neutral-950 [--font-display:var(--font-sans)] min-[761px]:pb-0 print:bg-white">
    <a className="sr-only z-10 bg-white p-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2" href="#admin-content">Skip to workspace</a>
    <header className="sticky top-0 z-30 flex min-h-[68px] items-center gap-2 border-b border-[#dbdbdb] bg-white/95 px-3 py-2 backdrop-blur-md min-[761px]:justify-between min-[761px]:gap-4 min-[761px]:px-[clamp(1.125rem,3.1vw,3.375rem)] min-[761px]:py-3 print:hidden">
      <AdminButton size="icon" className="min-[761px]:hidden" aria-label="Toggle workspace navigation" aria-expanded={menu} aria-controls="admin-navigation" onClick={() => setMenu(open => !open)}>
        {menu ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
      </AdminButton>
      <Link to="/admin" aria-label="Comfort Skin workspace" className="w-[44px] shrink-0 max-[359px]:[&_img]:w-8 max-[359px]:[&_span>span]:hidden min-[360px]:w-[116px] min-[761px]:w-[179px]"><Brand className="w-full" /></Link>
      <div className={`${actionGroup} ml-auto flex-nowrap`}>
        <Link to="/" className={`${adminActionClass()} ${headerActionClass}`}><Store size={16} aria-hidden="true" /><span className="max-[760px]:sr-only">Storefront</span></Link>
        <WorkspaceNotifications counts={dashboard} />
        <AdminButton className={headerActionClass} onClick={async () => {
          try { await api('/auth/logout', { method: 'POST' }); setUser(null); }
          catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to sign out.'); }
        }}><LogOut size={16} aria-hidden="true" /><span className="max-[760px]:sr-only">Sign out</span></AdminButton>
      </div>
    </header>
    <nav className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t border-[#d6d6d6] bg-white/95 px-2 pt-1 pb-[calc(.25rem+env(safe-area-inset-bottom))] backdrop-blur-md min-[761px]:hidden print:hidden" aria-label="Quick navigation">
      <NavLink className={mobileNav} end to="/admin" onClick={() => setMenu(false)}><Layers3 size={18} aria-hidden="true" />Overview</NavLink>
      {primaryResources.filter(({ id }) => resources[id].roles.includes(user.role)).map(({ id, title, Icon }) =>
        <NavLink className={mobileNav} key={id} to={`/admin/${id}`} onClick={() => setMenu(false)}><Icon size={18} aria-hidden="true" />{title}</NavLink>)}
    </nav>
    {menu && <button type="button" aria-label="Dismiss workspace backdrop" onClick={() => setMenu(false)}
      className="fixed inset-0 z-20 bg-black/40 min-[761px]:hidden" />}
    <div className="min-h-[calc(100vh-70px)] min-[761px]:grid min-[761px]:grid-cols-[14.5rem_minmax(0,1fr)] print:block">
      <aside id="admin-navigation" className={`${menu ? 'block' : 'hidden'} fixed inset-x-0 top-[68px] bottom-15 z-30 overflow-y-auto motion-safe:transition-opacity motion-safe:starting:opacity-0 min-[761px]:inset-x-auto min-[761px]:bottom-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-r border-neutral-200 bg-white px-3 pt-4 pb-8 text-neutral-950 min-[761px]:sticky min-[761px]:top-[68px] min-[761px]:block min-[761px]:max-h-[calc(100dvh-68px)] min-[761px]:self-start print:hidden`}>
        <div className="flex items-center gap-3 px-2 pt-1 pb-5">
          <ProfileAvatar user={user} className="size-10 shrink-0 rounded-md" />
          <div className="min-w-0 wrap-anywhere"><strong className="block text-sm">{user.name}</strong><small className="block text-xs text-neutral-600">{titleCase(user.role)}</small></div>
          <CloseButton label="Close workspace navigation" onClose={closeNavigation} className="ml-auto min-[761px]:hidden" />
        </div>
        <nav aria-label="Workspace">
          <NavLink className={workspaceNav} to="/admin" end onClick={() => setMenu(false)}><Layers3 size={17} aria-hidden="true" />Overview</NavLink>
          {primaryPages.map(({ id, title, Icon }) =>
            <NavLink className={workspaceNav} key={id} to={`/admin/${id}`} onClick={closeNavigation}>
              <Icon size={17} aria-hidden="true" />{title}
            </NavLink>)}
          <label className="relative mt-3 block">
            <Search size={15} aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 text-neutral-400" />
            <input type="search" aria-label="Find a dashboard page" value={pageSearch} onChange={(event) => setPageSearch(event.target.value)}
              placeholder="Find a page" className="min-h-11 w-full rounded border border-neutral-300 bg-neutral-50 py-2 pr-2 pl-9 text-sm text-neutral-950 placeholder:text-neutral-600" />
          </label>
          {pageQuery && matchedPages.size === 0 && <p className="px-2 py-3 text-sm text-neutral-600" role="status">No pages match.</p>}
          {navigationGroups.map(({ name: group, Icon }) => {
            const entries = groupedPages.get(group);
            if (!entries?.length) return null;
            const active = entries.some(([key]) => location.pathname === `/admin/${key}`);
            return <details className="group mt-2 rounded-md" key={group + (active ? '-active' : '')} open={Boolean(pageQuery) || active || undefined}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md px-3 text-sm font-semibold hover:bg-neutral-100 [&::-webkit-details-marker]:hidden">
                <Icon size={17} className="shrink-0" aria-hidden="true" />{group}<ChevronDown size={15} className="ml-auto shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="grid gap-1 p-1">
                {entries.map(([key, definition]) => (
                  <NavLink className={workspaceNav} key={key} to={`/admin/${key}`} onClick={closeNavigation}>
                    {definition.title}
                  </NavLink>
                ))}
              </div>
            </details>;

          })}
        </nav>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-[90rem] p-[clamp(1rem,3.4vw,3.375rem)] print:p-0" id="admin-content" tabIndex={-1}>
        {failure && <AdminNotice error>{failure}</AdminNotice>}
        <Routes>
          <Route index element={<Dashboard user={user} summary={dashboard.data} failure={dashboard.error} />} />
          <Route path="account" element={<><AdminPageHeading title="My account" /><div className="grid max-w-xl gap-4"><ProfileSettings user={user} onSave={setUser} /><PasswordChange /></div></>} />
          {user.role === 'admin' && <Route path="marketing" element={<MetaSettings />} />}
          {user.role === 'admin' && <Route path="shipping-methods" element={<ShippingSettings />} />}
          {user.role === 'admin' && <Route path="payment-methods" element={<PaymentSettings />} />}
          {user.role === 'admin' && <Route path="wholesale-contact" element={<WholesaleContactSettings />} />}
          <Route path=":section" element={<RecordsRoute role={user.role} />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  </div>;
}

function SignIn({ notice, onSignIn }: { notice: string; onSignIn: (user: User) => void }) {
  const [error, setError] = useState(notice);
  const [working, setWorking] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError('');
    setWorking(true);
    try {
      const result = await api<{ user: User }>('/auth/login', {
        method: 'POST', body: JSON.stringify({ email: data.get('email'), password: data.get('password') }),
      });
      if (!staff(result.user)) setError('This workspace requires a staff account.');
      else onSignIn(result.user);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to sign in.');
    } finally {
      setWorking(false);
    }
  }

  return <main className={authLayout}>
    <AdminPanel className="w-full max-w-[410px]">
      <Link to="/" className="inline-block"><Brand /></Link>
      <h1 className="mt-6 font-display text-3xl font-bold tracking-tight">Staff sign in</h1>
      <form className="my-4 grid gap-3" onSubmit={login}>
        <label className={fieldLabelClass}>Email<input className={controlClass} name="email" type="email" required autoComplete="username" /></label>
        <div className={fieldLabelClass}>
          <label htmlFor="staff-password">Password</label>
          <div className="relative">
            <input className={`${controlClass} pr-12`} id="staff-password" name="password" type={passwordVisible ? 'text' : 'password'} required autoComplete="current-password" />
            <button className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-md hover:bg-[#ececec]" type="button" aria-label={passwordVisible ? 'Hide password' : 'Show password'} onClick={() => setPasswordVisible(!passwordVisible)}>{passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
        </div>
        {error && <AdminNotice error>{error}</AdminNotice>}
        <AdminButton type="submit" tone="primary" disabled={working}>{working ? 'Signing in…' : 'Sign in'}</AdminButton>
      </form>
      <Link className="underline underline-offset-4" to="/">Back to storefront</Link>
    </AdminPanel>
  </main>;
}

const shortcutDetails: Record<string, string> = {
  products: 'Edit listings and photos',
  orders: 'Review and fulfil purchases',
  inventory: 'Check stock by location',
  banners: 'Update store campaigns',
  discounts: 'Create and manage coupons',
  receivables: 'Review unpaid balances',
};

function Dashboard({ user, summary, failure }: { user: User; summary?: Row; failure?: string }) {
  const cards = Object.entries(asRow(summary?.counts ?? summary)).filter(([, value]) => typeof value === 'number');
  const settings = useResource<{ verificationRequired: boolean; verificationMethods?: string[] }>(user.role === 'admin' ? '/checkout/settings' : undefined);
  const missingVerification = settings.data?.verificationRequired && !settings.data.verificationMethods?.length;
  const quickLinks = [
    ...primaryResources,
    ...(user.role === 'marketing' ? [
      { id: 'banners', title: 'Banners & promotions', Icon: Store },
      { id: 'discounts', title: 'Discounts', Icon: Pencil },
    ] : []),
    ...(user.role === 'finance' ? [{ id: 'receivables', title: 'Receivables', Icon: ChartNoAxesCombined }] : []),
  ].filter(({ id }) => resources[id].roles.includes(user.role));
  return <>
    <AdminPageHeading title="Overview">
      {['admin', 'inventory', 'marketing'].includes(user.role) && <Link className={adminActionClass('primary')} to="/admin/products?add=1">
        <Plus size={17} aria-hidden="true" /> Add product
      </Link>}
    </AdminPageHeading>
    {missingVerification && <div className="mb-4"><AdminNotice error>Customer sign-in and new online orders are paused. Enable an email or mobile verification provider in the hosting settings.</AdminNotice></div>}
    {quickLinks.length > 0 && <div className="mb-5 grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3" aria-label="Quick actions">
      {quickLinks.map(({ id, title, Icon }) => <Link to={`/admin/${id}`} key={id} className="group flex min-h-16 min-w-0 items-center gap-3 rounded-lg border border-[#dfdfdf] bg-white px-4 py-3 text-sm font-semibold no-underline hover:border-neutral-400 focus-visible:outline-2 motion-safe:transition-colors">
        {Icon && <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#ededed]" aria-hidden="true"><Icon size={18} /></span>}
        <span className="min-w-0 wrap-anywhere"><span className="block">{title}</span><span className="mt-0.5 block text-xs font-normal text-neutral-600">{shortcutDetails[id]}</span></span>
      </Link>)}
    </div>}
    {failure && <AdminNotice error>{failure}</AdminNotice>}
    {!summary && !failure && <Preloader label="Loading dashboard…" />}
    {summary && <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-3">
      {cards.map(([key, value]) => <AdminPanel key={key}>
        <h2 className="font-display text-sm font-semibold text-neutral-600">{label(key)}</h2>
        <strong className="mt-2 block font-display text-[clamp(1.4rem,3vw,2.15rem)] leading-tight font-bold">{display(key, value)}</strong>
      </AdminPanel>)}
    </div>}
    {resources.sales.roles.includes(user.role) && <SalesAnalytics />}
  </>;
}
