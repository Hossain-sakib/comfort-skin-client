import { CloseButton } from '../../components/CloseButton';
import { VariantGenerator } from './VariantGenerator';
import { ShippingSettings } from './ShippingSettings';
import { PaymentSettings } from './PaymentSettings';
import { WholesaleContactSettings } from './WholesaleContactSettings';
import { MetaSettings } from '../marketing/MetaSettings';
import { ProfileAvatar, ProfileSettings } from '../account/ProfileSettings';
import { PasswordChange } from '../account/PasswordChange';
import { Preloader } from '../../components/Preloader';
import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Archive, ArrowDownToLine, Boxes, ChevronDown, ChartNoAxesCombined, ClipboardList, Eye, EyeOff, Layers3, LogOut, Menu, Package, Pencil, Plus, Search, Settings, Store, Tag, UsersRound, Warehouse, X } from 'lucide-react';
import { api, ApiError, type Role, type User } from '../../lib/api';
import { useResource } from '../storefront/model';
import { Brand } from '../../components/Brand';
import { WorkspaceNotifications } from './WorkspaceNotifications';
import SalesAnalytics from './SalesAnalytics';
import { adjustFields, resources, titleCase, type Resource } from './config';
import { rowActions, type Action } from './actions';
import { SelectControl } from '../../components/SelectControl';
import { Editor } from './Editor';
import { AssetUpload } from './media';
import { asRow, dataRows, display, rowId, string, type Row } from './model';
import { AdminButton, AdminNotice, AdminPageHeading, AdminPanel, AdminPanelHeading, adminActionClass, controlClass, fieldLabelClass } from './ui';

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
const label = (value: string) => ({
  sku: 'SKU', id: 'ID', storefrontStatus: 'Storefront', onHand: 'On hand', createdAt: 'Created in Dhaka', startsAt: 'Starts at', endsAt: 'Ends at',
}[value] ?? titleCase(value));
const saveTo = (path: string, method: string, body: Row, key: string) => api<unknown>(path, {
  method, body: JSON.stringify(body), headers: { 'Idempotency-Key': key },
});
const authLayout = 'grid min-h-screen place-items-center bg-[#e8e8e8] p-5 [--font-display:var(--font-sans)]';
const actionGroup = 'flex flex-wrap items-center gap-2';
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
          <Route path=":section" element={<Section role={user.role} />} />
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

function Section({ role }: { role: Role }) {
  const key = useParams().section ?? '';
  const section = resources[key];
  if (!section?.roles.includes(role)) return <section>
    <AdminPageHeading title="Page unavailable" />
    <p className="mb-3">Your account does not have access to this section.</p>
    <Link className={adminActionClass()} to="/admin">Return to overview</Link>
  </section>;
  return <ResourcePage key={key} resource={section} role={role} />;
}

const batchFields: Record<string, string[]> = {
  products: ['categoryId', 'productType', 'fabric', 'care', 'sizeGuide'],
  variants: ['color', 'size', 'price', 'swatchBody', 'swatchBand'],
  categories: ['description'],
  collections: ['description'],
  locations: ['lowStockThreshold'],
  suppliers: ['contactName', 'email', 'phone', 'notes'],
};

function ResourcePage({ resource, role }: { resource: Resource; role: Role }) {
  const [params, setParams] = useSearchParams();
  const [rows, setRows] = useState<Row[]>();
  const [catalogProducts, setCatalogProducts] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row>();
  const [editor, setEditor] = useState<Action | undefined>(() =>
    resource === resources.products && params.get('add') === '1' && resource.fields
      ? { title: 'Add product', path: resource.path, fields: resource.fields }
      : undefined);
  function closeEditor() {
    setEditor(undefined);
    if (params.has('add')) {
      const next = new URLSearchParams(params);
      next.delete('add');
      setParams(next, { replace: true });
    }
  }
  const [preview, setPreview] = useState<Row>();
  const [version, setVersion] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [checked, setChecked] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkIds, setBulkIds] = useState<string[]>();
  const [status, setStatus] = useState('');
  const [savedProductId, setSavedProductId] = useState('');
  const [failure, setFailure] = useState('');
  const actionPanel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const abort = new AbortController();
    api<unknown>(resource.path, { signal: abort.signal }).then(value => setRows(dataRows(value))).catch(error => {
      if (!abort.signal.aborted) { setFailure(error.message); setRows([]); }
    });
    return () => abort.abort();
  }, [resource.path, version]);

  useEffect(() => {
    if (resource !== resources.variants) return;
    const abort = new AbortController();
    api<unknown>('/admin/products', { signal: abort.signal }).then(value => setCatalogProducts(dataRows(value))).catch(() => {});
    return () => abort.abort();
  }, [resource]);

  const editable = resource.fields && (!resource.writers || resource.writers.includes(role));
  const canAdjustStock = resource === resources.inventory && (role === 'admin' || role === 'inventory');
  const canManageCatalog = resource === resources.products && (role === 'admin' || role === 'inventory');
  const inProductSection = resource === resources.products;
  const productFilter = resource === resources.variants ? params.get('product') : null;
  const colourFilter = resource === resources.variants ? params.get('colour') : null;
  const sizeFilter = resource === resources.variants ? params.get('size') : null;
  const selectedProduct = catalogProducts.find(product => rowId(product) === productFilter);
  const productRows = (rows ?? []).filter((row) => (resource !== resources.variants || Number(row.packSize) === 1 || Boolean(row.brand)) && (!productFilter || string(row.productId) === productFilter));
  const variantFilters = [
    { key: 'colour', label: 'Colour', value: colourFilter, choices: [...new Set(productRows.map((row) => string(row.color)).filter(Boolean))].sort() },
    { key: 'size', label: 'Size', value: sizeFilter, choices: [...new Set(productRows.map((row) => string(row.size)).filter(Boolean))] },
  ];
  function filterVariants(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key === 'product') { next.delete('colour'); next.delete('size'); }
    if (value) next.set(key, value);
    else next.delete(key);
    setChecked([]);
    setPage(1);
    setParams(next);
  }
  const loading = rows === undefined;
  const columns = resource.columns.length ? resource.columns : Object.keys(rows?.[0] ?? {});
  const query = search.trim().toLowerCase();
  const matching = productRows.filter(row => (!colourFilter || string(row.color) === colourFilter) && (!sizeFilter || string(row.size) === sizeFilter) &&
    (!query || Object.values(row).some(value => string(value).toLowerCase().includes(query))));
  const bulkKeys = batchFields[resource.path.split('/').at(-1) ?? ''];
  const canBulkEdit = Boolean(editable && bulkKeys);
  const pageCount = resource === resources.variants ? Math.max(1, Math.ceil(matching.length / 25)) : 1;
  const currentPage = Math.min(page, pageCount);
  const pageRows = resource === resources.variants ? matching.slice((currentPage - 1) * 25, currentPage * 25) : matching;
  const visibleSelection = matching.filter((row) => checked.includes(rowId(row)));
  const allVisibleChecked = matching.length > 0 && visibleSelection.length === matching.length;

  function toggleRow(row: Row) {
    const key = rowId(row);
    setChecked((current) => current.includes(key) ? current.filter((id) => id !== key) : [...current, key]);
  }

  const bulkFields = (resource.fields ?? []).filter((item) => bulkKeys?.includes(item.key))
    .map((item) => ({ ...item, required: false, nullable: false, defaultValue: undefined }));
  async function applyBulk(ids: string[], changes: Row, key: string) {
    if (Object.keys(changes).length === 0) throw new Error('Enter at least one change.');
    const result = await saveTo(resource.path + '/bulk', 'PATCH', { ids, changes }, key) as { updated: number };
    setChecked([]);
    setBulkIds(undefined);
    refresh(`${result.updated} ${result.updated === 1 ? 'record' : 'records'} updated.`);
  }
  async function setBulkActive(active: boolean) {
    if (!active && !window.confirm(`Deactivate ${visibleSelection.length} selected records? You can reactivate them later.`)) return;
    setBulkBusy(true);
    setFailure('');
    try {
      await applyBulk(visibleSelection.map(rowId), { active }, crypto.randomUUID());
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Unable to update the selection.');
    } finally {
      setBulkBusy(false);
    }
  }

  const selectedId = selected ? rowId(selected) : undefined;

  const refresh = (message: string) => {
    setFailure('');
    setStatus(message);
    setEditor(undefined);
    setSelected(undefined);
    setPreview(undefined);
    setVersion(value => value + 1);
  };

  function edit(row: Row) {
    setSavedProductId('');
    setSelected(undefined);
    setPreview(undefined);
    if (canAdjustStock) {
      setEditor({
        title: `Adjust stock for ${string(row.sku)}`,
        path: '/admin/inventory/adjust',
        fields: adjustFields,
        initial: { variantId: row.variantId, locationId: row.locationId },
      });
      return;
    }
    setEditor({ title: inProductSection ? 'Edit product' : 'Edit record', path: resource.path + '/' + rowId(row), method: 'PATCH', fields: resource.fields ?? [], initial: row });
  }

  async function open(row: Row) {
    setSelected(row);
    setPreview(undefined);
    setEditor(undefined);
    if (['/admin/orders', '/admin/purchase-orders', '/admin/customers'].includes(resource.path) && rowId(row)) {
      try {
        const details = await api<Row>(resource.path + '/' + rowId(row));
        setSelected(current => current && rowId(current) === rowId(row) ? details : current);
      }
      catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to load details.'); }
    }
  }

  async function showPreview(row: Row) {
    try { setPreview(await api<Row>(resource.path + '/' + rowId(row) + '/preview')); setSelected(undefined); actionPanel.current?.focus(); }
    catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to preview campaign.'); }
  }

  const rowDetails = selected && <AdminPanel className="mb-4 print:border-0">
      <AdminPanelHeading close={() => setSelected(undefined)}>
        {string(selected.name ?? selected.code ?? selected.headline ?? selected.businessName) || `Record ${rowId(selected)}`}
      </AdminPanelHeading>
      <RecordDetails row={selected} />
      <div className={`${actionGroup} mt-4 print:hidden`}>
        {editable && !['/admin/purchase-orders', '/admin/users'].includes(resource.path) && <AdminButton onClick={() => edit(selected)}>Edit</AdminButton>}
        {inProductSection && <Link className={adminActionClass()} to={`/admin/variants?product=${encodeURIComponent(rowId(selected))}`}>Manage colours and sizes</Link>}
        {resource.path === '/admin/banners' && <AdminButton onClick={() => void showPreview(selected)}>Preview banner</AdminButton>}
        {resource.path === '/admin/orders' && (selected.invoiceNumber
          ? <AdminButton onClick={() => window.print()}>Print invoice</AdminButton>
          : <AdminButton onClick={async () => {
            try { setSelected(await api<Row>(resource.path + '/' + rowId(selected) + '/invoice')); }
            catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to load invoice.'); }
          }}>Open invoice</AdminButton>)}
        {rowActions(resource, selected, role).map(action => <AdminButton key={action.title} onClick={() => { setSelected(undefined); setEditor(action); }}>{action.title}</AdminButton>)}
      </div>
    </AdminPanel>;

  const largeEditor = Boolean(editor && (inProductSection || editor.fields.length > 8
    || editor.fields.some(field => field.kind === 'array' || field.kind === 'image')));
  const editForm = editor && <Editor key={editor.path + ':' + editor.title} title={editor.title} fields={editor.fields} initial={editor.initial} productMode={inProductSection} canSetUpVariants={canManageCatalog} fullPage={largeEditor} twoColumns={resource === resources.users} onClose={closeEditor} onSave={async (data, key) => {
      const saved = await saveTo(editor.path, editor.method ?? 'POST', data, key);
      closeEditor();
      if (inProductSection && !editor.method) setSavedProductId(rowId(asRow(saved)));
      refresh(inProductSection ? 'Product saved.' : 'Changes saved.');
    }} />;

  if (largeEditor && inProductSection) return editForm;
  if (largeEditor) return <>
    <AdminPageHeading group={resource.group} title={resource.title}>
      <AdminButton onClick={() => setEditor(undefined)}>Back to list</AdminButton>
    </AdminPageHeading>
    {editForm}
  </>;

  return <>
    <AdminPageHeading group={resource.group} title={resource.title}>
      <div className={actionGroup}>
        {resource === resources.banners && <Link className={adminActionClass()} to="/admin/discounts">Manage discount codes</Link>}
        {editable && <AdminButton tone="primary" onClick={() => setEditor({ title: resource === resources.users ? 'Create staff account' : inProductSection ? 'Add product' : resource === resources.variants ? 'Add variant' : 'Create ' + resource.title.toLowerCase().replace(/s$/, ''), path: resource.path, fields: resource.fields ?? [],
          initial: resource === resources.variants && productFilter ? { productId: productFilter } : undefined })}><Plus size={17} aria-hidden="true" /> {resource === resources.users ? 'Add staff' : inProductSection ? 'Add product' : resource === resources.variants ? 'Add variant' : 'Create'}</AdminButton>}
        {canAdjustStock && <AdminButton tone="primary" onClick={() => setEditor({ title: 'Adjust stock', path: '/admin/inventory/adjust', fields: adjustFields })}><Plus size={17} aria-hidden="true" /> Adjust stock</AdminButton>}
        {resource.group === 'Reports' && <a className={adminActionClass()} href={'/api' + resource.path + '.csv'}><ArrowDownToLine size={17} aria-hidden="true" /> Download CSV</a>}
        {resource === resources.sales && <Link to="/admin" className={adminActionClass()}><ChartNoAxesCombined size={17} aria-hidden="true" /> Revenue chart</Link>}
        {resource.path === '/admin/media' && <AssetUpload onUpload={() => refresh('Image uploaded.')} />}
      </div>
    </AdminPageHeading>
    {canManageCatalog && <AdminPanel className="mb-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight">Manage the shop catalog</h2>
          <p className="mt-1 text-sm text-neutral-700">Upload photos and set prices and stock in Add product.</p>
        </div>
        {savedProductId && <Link className={adminActionClass('primary')} to={`/admin/variants?product=${encodeURIComponent(savedProductId)}`}>Manage variants</Link>}
        <Link className={adminActionClass()} to="/shop">View storefront</Link>
      </div>
    </AdminPanel>}
    {(status || failure) && <div className="fixed right-3 bottom-17 z-40 w-[min(calc(100vw-1.5rem),25rem)] rounded-md border border-neutral-300 bg-white p-2 shadow-xl motion-safe:transition-[opacity,translate] motion-safe:starting:translate-y-2 motion-safe:starting:opacity-0 md:right-5 md:bottom-5 print:hidden">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {status && <AdminNotice>{status}</AdminNotice>}
          {failure && <AdminNotice error>{failure}</AdminNotice>}
        </div>
        <CloseButton label="Dismiss notification" onClose={() => { setStatus(''); setFailure(''); }} />
      </div>
    </div>}
    <div ref={actionPanel} tabIndex={-1} className="scroll-mt-24 outline-none">
    {bulkIds && <Editor title={`Bulk edit ${bulkIds.length} selected`} fields={bulkFields}
      description="Fill in only the fields you want to change. Save to apply them to every selected row."
      onClose={() => setBulkIds(undefined)} onSave={(data, key) => applyBulk(bulkIds, data, key)} />}
    {editForm}
    {preview && <AdminPanel className="mb-4">
      <AdminPanelHeading close={() => setPreview(undefined)}>Campaign preview</AdminPanelHeading>
      {string(preview.desktopImage) && <picture>
        {string(preview.mobileImage) && <source media="(max-width: 640px)" srcSet={string(preview.mobileImage)} />}
        <img className="mb-3 max-h-[500px] w-full object-cover" src={string(preview.desktopImage)} alt={string(preview.alt)} />
      </picture>}
      <h3 className="font-display font-bold tracking-tight">{string(preview.headline)}</h3><p>{string(preview.body)}</p>
      {string(preview.cta) && <span className={`mt-3 ${adminActionClass()}`}>{string(preview.cta)}</span>}
    </AdminPanel>}

    </div>
    {resource === resources.variants && catalogProducts.length > 0 && <AdminPanel className="mb-4 print:hidden">
      <h2 className="mb-2 text-base font-bold">Variants by product</h2>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {[{ id: '', name: 'All products' }, ...catalogProducts].map(product => {
          const id = rowId(product);
          const count = id ? rows?.filter(row => string(row.productId) === id).length : rows?.length;
          return <button key={id} type="button" aria-pressed={(productFilter ?? '') === id}
            onClick={() => filterVariants('product', id)}
            className="flex min-h-12 items-center justify-between gap-2 rounded-md border border-neutral-200 px-3 text-left text-sm font-semibold hover:border-neutral-500 aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white">
            <span>{string(product.name)}</span><span className="shrink-0 text-xs tabular-nums">{count ?? '–'}</span>
          </button>;
        })}
      </div>
    </AdminPanel>}
    {editable && selectedProduct && <VariantGenerator key={rowId(selectedProduct)} product={selectedProduct} variants={productRows}
      onCreated={(created, skipped) => refresh(`${created} added · ${skipped} already existed.`)} />}
    <AdminPanel flush className="print:hidden" aria-label={resource.title}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-neutral-700">
        <label className="flex min-w-[min(100%,13rem)] flex-1 items-center gap-2 sm:max-w-[21rem]">
          <Search size={17} aria-hidden="true" className="shrink-0" />
          <input className={controlClass} type="search" aria-label={`Search ${resource.title.toLowerCase()}`} placeholder={`Search ${resource.title.toLowerCase()}`} value={search} onChange={event => { setSearch(event.target.value); setPage(1); setChecked([]); }} />
        </label>
        {resource === resources.variants && catalogProducts.length > 0 && <SelectControl className={`${controlClass} sm:w-52`} aria-label="Filter variants by product" value={productFilter ?? ''}
          onChange={(event) => filterVariants('product', event.currentTarget.value)}>
          <option value="">All products</option>
          {catalogProducts.map((product) => <option key={rowId(product)} value={rowId(product)}>{string(product.name)}</option>)}
        </SelectControl>}
        {resource === resources.variants && variantFilters.map(({ key, label: name, value, choices }) => choices.length > 0 && <SelectControl
          key={key} className={`${controlClass} sm:w-40`} aria-label={`Filter variants by ${name.toLowerCase()}`} value={value ?? ''}
          onChange={(event) => filterVariants(key, event.currentTarget.value)}>
          <option value="">All {name.toLowerCase()}s</option>
          {choices.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
        </SelectControl>)}
        <span role="status">{loading ? 'Loading…' : `${matching.length} ${matching.length === 1 ? 'record' : 'records'}`}</span>
      </div>
      {canBulkEdit && matching.length > 0 && <div className="flex flex-wrap items-center gap-3 border-t border-neutral-200 px-4 py-2">
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-black" checked={allVisibleChecked} disabled={bulkBusy}
            onChange={() => setChecked(allVisibleChecked ? [] : matching.map(rowId))} />
          Select all filtered results
        </label>
        {visibleSelection.length > 0 && <>
          <span className="text-sm font-semibold" role="status">{visibleSelection.length} selected</span>
          <AdminButton size="small" tone="primary" disabled={bulkBusy || !!bulkIds} onClick={() => {
            setEditor(undefined);
            setSelected(undefined);
            setBulkIds(visibleSelection.map(rowId));
          }}>Bulk edit</AdminButton>
          <AdminButton size="small" disabled={bulkBusy || !!bulkIds} onClick={() => void setBulkActive(true)}>Activate</AdminButton>
          <AdminButton size="small" disabled={bulkBusy || !!bulkIds} onClick={() => void setBulkActive(false)}>{inProductSection || resource === resources.variants ? 'Remove from storefront' : 'Deactivate'}</AdminButton>
          <AdminButton size="small" disabled={bulkBusy} onClick={() => setChecked([])}>Clear selection</AdminButton>
        </>}
      </div>}
      {loading ? <Preloader label="Loading records…" /> : matching.length === 0 ? <p className="p-4">No records found.</p> :
        <Table rows={pageRows} columns={columns} selection={canBulkEdit ? { checked, toggle: toggleRow, disabled: bulkBusy } : undefined} onOpen={inProductSection && editable ? undefined : open} expanded={selectedId ? { id: selectedId, content: rowDetails } : undefined} onEdit={canAdjustStock || ((inProductSection || resource === resources.variants) && editable) ? edit : undefined} />}
      {pageCount > 1 && <nav aria-label="Variant pages" className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 p-3">
        <span className="text-sm tabular-nums">Page {currentPage} of {pageCount}</span>
        <div className="flex gap-2">
          <AdminButton size="small" disabled={currentPage === 1} onClick={() => { setSelected(undefined); setPage(currentPage - 1); }}>Previous</AdminButton>
          <AdminButton size="small" disabled={currentPage === pageCount} onClick={() => { setSelected(undefined); setPage(currentPage + 1); }}>Next</AdminButton>
        </div>
      </nav>}
    </AdminPanel>
    {rowDetails && <div className="hidden print:block">{rowDetails}</div>}
  </>;
}

function TableValue({ name, row }: { name: string; row: Row }) {
  const value = display(name, row[name]);
  if (name === 'src' && row.mimeType) return <img className="h-16 w-20 rounded-md bg-neutral-100 object-contain" src={string(row.src)} alt={string(row.originalName)} loading="lazy" />;
  return /status/i.test(name) && row[name]
    ? <span className={`inline-block rounded-md border border-[#dbdbdb] px-2.5 py-1 text-xs font-semibold ${['Published', 'Preview'].includes(value) ? 'bg-[#e6e6e6]' : 'bg-white'}`}>{value}</span>
    : <>{value}</>;
}

function Table({ rows, columns, onOpen, onEdit, selection, expanded }: { rows: Row[]; columns: string[]; expanded?: { id: string; content: ReactNode }; selection?: { checked: string[]; toggle: (row: Row) => void; disabled: boolean }; onOpen?: (row: Row) => void; onEdit?: (row: Row) => void }) {
  const cellClass = 'border-t border-[#eaeaea] px-4 py-3 align-middle';
  const headingClass = `${cellClass} whitespace-nowrap text-xs font-semibold text-neutral-700`;
  const checkbox = (row: Row) => selection && <input type="checkbox" className="size-4 accent-black"
    aria-label={`Select ${string(row.name ?? row.sku) || rowId(row)}`} checked={selection.checked.includes(rowId(row))}
    disabled={selection.disabled} onChange={() => selection.toggle(row)} />;
  const headings = onOpen || onEdit ? [...columns, 'Actions'] : columns;
  const [title, ...details] = columns;
  const actions = (row: Row) => <div className={actionGroup}>
    {onOpen && <AdminButton size="small" aria-expanded={expanded?.id === rowId(row)} onClick={() => onOpen(row)}>View</AdminButton>}
    {onEdit && <AdminButton size="small" aria-label={`Edit ${string(row.name) || rowId(row)}`} onClick={() => onEdit(row)}><Pencil size={14} aria-hidden="true" />Edit</AdminButton>}
  </div>;
  return <>
    <div className="hidden overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] min-[761px]:block" role="region" aria-label="Dashboard records" tabIndex={0}>
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-[#f3f3f3]"><tr>{selection && <th scope="col" className={headingClass}>Select</th>}{headings.map(key =>
          <th key={key} className={headingClass} scope="col">{label(key)}</th>,
        )}</tr></thead>
        <tbody>{rows.map((row, index) => <Fragment key={rowId(row) + ':' + index}><tr className="hover:bg-[#fbfbfb]">
          {selection && <td className={cellClass}>{checkbox(row)}</td>}
          {columns.map(key => <td className={`${cellClass} wrap-anywhere ${key === title ? 'min-w-[11rem] font-semibold' : ''}`} key={key}><TableValue name={key} row={row} /></td>)}
          {(onOpen || onEdit) && <td className={`${cellClass} min-w-28`}>{actions(row)}</td>}
        </tr>
          {expanded?.id === rowId(row) && <tr><td className="bg-neutral-50 p-3" colSpan={headings.length + Number(Boolean(selection))}>{expanded.content}</td></tr>}
        </Fragment>)}</tbody>
      </table>
    </div>
    <ul className="divide-y divide-[#e3e3e3] border-t border-[#e3e3e3] min-[761px]:hidden">
      {rows.map((row, index) => <li className="grid gap-3 p-4 text-sm" key={rowId(row) + ':' + index}>
        <div className="flex items-center gap-2">{checkbox(row)}<p className="font-semibold wrap-anywhere"><TableValue name={title} row={row} /></p></div>
        {details.length > 0 && <dl className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-2">
          {details.map(key => <div className="min-w-0" key={key}>
            <dt className="text-xs text-neutral-600">{label(key)}</dt>
            <dd className="mt-1 wrap-anywhere"><TableValue name={key} row={row} /></dd>
          </div>)}
        </dl>}
        {(onOpen || onEdit) && actions(row)}
        {expanded?.id === rowId(row) && expanded.content}
      </li>)}
    </ul>
  </>;
}

function RecordDetails({ row }: { row: Row }) {
  const entries = Object.entries(row);
  return <>
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10.3125rem),1fr))] gap-3">
      {entries.filter(([, value]) => value === null || typeof value !== 'object').map(([key, value]) =>
        <div key={key}><dt className="text-sm text-neutral-600">{label(key)}</dt><dd className="mt-0.5 wrap-anywhere">{display(key, value)}</dd></div>,
      )}
    </dl>
    {entries.filter(([, value]) => value && typeof value === 'object').map(([key, value]) => {
      const nested = Array.isArray(value) ? dataRows(value) : [asRow(value)];
      return nested.length > 0 && Object.keys(nested[0]).length > 0 && <section key={key} className="my-3">
        <h3 className="mb-1.5 font-display font-bold tracking-tight">{label(key)}</h3>
        <Table rows={nested} columns={Object.keys(nested[0])} />
      </section>;
    })}
  </>;
}
