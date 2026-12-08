import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useParams } from 'react-router-dom';
import { ArrowDownToLine, ChartNoAxesCombined, ClipboardList, Layers3, LogOut, Menu, Plus, Search, Store } from 'lucide-react';
import { api, ApiError, type Role, type User } from '../../lib/api';
import { Brand } from '../../components/Brand';
import SalesAnalytics from './SalesAnalytics';
import { adjustFields, resources, titleCase, type Resource } from './config';
import { rowActions, type Action } from './actions';
import { AssetUpload, Editor } from './fields';
import { asRow, dataRows, display, rowId, string, type Row } from './model';
import { AdminButton, AdminNotice, AdminPageHeading, AdminPanel, AdminPanelHeading, adminActionClass, controlClass, fieldLabelClass } from './ui';

const staff = (user: User | null): user is User => Boolean(user && user.role !== 'customer');
const groups = ['Operations', 'Catalog', 'Wholesale', 'Marketing', 'Reports', 'Settings'];
const label = (value: string) => ({
  sku: 'SKU', id: 'ID', onHand: 'On hand', createdAt: 'Created in Dhaka', startsAt: 'Starts in Dhaka', endsAt: 'Ends in Dhaka',
}[value] ?? titleCase(value));
const saveTo = (path: string, method: string, body: Row, key: string) => api<unknown>(path, {
  method, body: JSON.stringify(body), headers: { 'Idempotency-Key': key },
});
const authLayout = 'grid min-h-screen place-items-center bg-neutral-100 p-5';
const actionGroup = 'flex flex-wrap items-center gap-2';
const workspaceNav = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-2 rounded-md px-2.5 py-2 text-sm no-underline hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 ${isActive ? 'bg-neutral-100 font-semibold text-neutral-950' : 'text-neutral-700'}`;

export default function Admin() {
  const [user, setUser] = useState<User | null>();
  const [failure, setFailure] = useState('');
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    api<{ user: User | null }>('/auth/me').then(result => setUser(result.user)).catch(error => {
      setUser(null);
      if (!(error instanceof ApiError && error.status === 401)) setFailure(error.message);
    });
  }, []);
  if (user === undefined) return <main className={authLayout}><p role="status">Loading workspace…</p></main>;
  if (!staff(user)) return <SignIn notice={failure || (user ? 'Sign in with a staff account.' : '')} onSignIn={setUser} />;

  const visible = Object.entries(resources).filter(([, value]) => value.roles.includes(user.role));
  const headerActionClass = 'max-[760px]:size-11 max-[760px]:px-0';

  return <div className="min-h-screen bg-neutral-100 text-neutral-950 print:bg-white">
    <a className="sr-only z-10 bg-white p-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2" href="#admin-content">Skip to workspace</a>
    <header className="flex min-h-[70px] items-center gap-2 border-b border-neutral-200 bg-white px-3 py-2 min-[761px]:justify-between min-[761px]:gap-4 min-[761px]:px-[clamp(1.125rem,3.1vw,3.375rem)] min-[761px]:py-3 print:hidden">
      <AdminButton size="icon" className="min-[761px]:hidden" aria-label="Toggle workspace navigation" aria-expanded={menu} aria-controls="admin-navigation" onClick={() => setMenu(open => !open)}>
        <Menu size={19} aria-hidden="true" />
      </AdminButton>
      <Link to="/admin" aria-label="Comfort Skin workspace" className="w-32 shrink-0 min-[360px]:w-[147px] min-[761px]:w-[179px]"><Brand className="w-full" /></Link>
      <div className={`${actionGroup} ml-auto flex-nowrap`}>
        <Link to="/" className={`${adminActionClass()} ${headerActionClass}`}><Store size={16} aria-hidden="true" /><span className="max-[760px]:sr-only">Storefront</span></Link>
        <AdminButton className={headerActionClass} onClick={async () => {
          try { await api('/auth/logout', { method: 'POST' }); setUser(null); }
          catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to sign out.'); }
        }}><LogOut size={16} aria-hidden="true" /><span className="max-[760px]:sr-only">Sign out</span></AdminButton>
      </div>
    </header>
    <div className="min-h-[calc(100vh-70px)] min-[761px]:grid min-[761px]:grid-cols-[13.875rem_minmax(0,1fr)] print:block">
      <aside id="admin-navigation" className={`${menu ? 'block' : 'hidden'} border-b border-neutral-200 bg-white px-4 pt-6 pb-9 min-[761px]:block min-[761px]:border-r min-[761px]:border-b-0 print:hidden`}>
        <div className="flex items-center gap-3 px-2 pt-1 pb-5">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-neutral-950 font-semibold text-white">{user.name.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0 wrap-anywhere"><strong className="block">{user.name}</strong><small className="block text-sm text-neutral-600">{titleCase(user.role)}</small></div>
        </div>
        <nav aria-label="Workspace">
          <NavLink className={workspaceNav} to="/admin" end onClick={() => setMenu(false)}><Layers3 size={17} aria-hidden="true" />Overview</NavLink>
          {groups.map(group => {
            const entries = visible.filter(([, definition]) => definition.group === group);
            return entries.length > 0 && <div className="mt-4" key={group}>
              <h2 className="mb-1 px-2.5 text-sm font-semibold text-neutral-600">{group}</h2>
              {entries.map(([key, definition]) => <NavLink className={workspaceNav} key={key} to={`/admin/${key}`} onClick={() => setMenu(false)}>{definition.title}</NavLink>)}
            </div>;
          })}
        </nav>
      </aside>
      <main className="w-full max-w-[1590px] min-w-0 p-[clamp(1rem,3.4vw,3.375rem)] print:p-0" id="admin-content" tabIndex={-1}>
        {failure && <AdminNotice error>{failure}</AdminNotice>}
        <Routes>
          <Route index element={<Dashboard user={user} />} />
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
        <label className={fieldLabelClass}>Password<input className={controlClass} name="password" type="password" required autoComplete="current-password" /></label>
        {error && <AdminNotice error>{error}</AdminNotice>}
        <AdminButton type="submit" tone="primary" disabled={working}>{working ? 'Signing in…' : 'Sign in'}</AdminButton>
      </form>
      <Link className="underline underline-offset-4" to="/">Back to storefront</Link>
    </AdminPanel>
  </main>;
}

function Dashboard({ user }: { user: User }) {
  const [summary, setSummary] = useState<Row>();
  const [failure, setFailure] = useState('');
  useEffect(() => {
    const abort = new AbortController();
    api<Row>('/admin/dashboard', { signal: abort.signal }).then(setSummary).catch(error => {
      if (!abort.signal.aborted) setFailure(error.message);
    });
    return () => abort.abort();
  }, []);
  const cards = Object.entries(asRow(summary?.counts ?? summary)).filter(([, value]) => typeof value === 'number');
  return <>
    <AdminPageHeading group="Workspace" title="Overview"><p>{titleCase(user.role)}</p></AdminPageHeading>
    {failure && <AdminNotice error>{failure}</AdminNotice>}
    {!summary && !failure && <p role="status">Loading dashboard…</p>}
    {summary && <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-3">
      {cards.map(([key, value]) => <AdminPanel key={key}>
        <h2 className="font-display text-sm font-semibold text-neutral-600">{label(key)}</h2>
        <strong className="mt-2 block font-display text-[clamp(1.75rem,4vw,2.7rem)] leading-tight font-bold">{display(key, value)}</strong>
      </AdminPanel>)}
    </div>}
    {resources.sales.roles.includes(user.role) && <SalesAnalytics />}
    <AdminPanel>
      <h2 className="font-display text-xl font-bold tracking-tight">Workspace shortcuts</h2>
      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.75rem),1fr))] gap-2">
        {Object.entries(resources).filter(([, value]) => value.roles.includes(user.role)).slice(0, 6).map(([key, value]) =>
          <Link className="flex min-h-11 items-center gap-2 rounded-md border border-neutral-200 p-2.5 no-underline hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2" key={key} to={`/admin/${key}`}>
            <ClipboardList size={17} aria-hidden="true" />{value.title}
          </Link>,
        )}
      </div>
    </AdminPanel>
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

function ResourcePage({ resource, role }: { resource: Resource; role: Role }) {
  const [rows, setRows] = useState<Row[]>();
  const [selected, setSelected] = useState<Row>();
  const [editor, setEditor] = useState<Action>();
  const [preview, setPreview] = useState<Row>();
  const [version, setVersion] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [failure, setFailure] = useState('');
  const [importingDrafts, setImportingDrafts] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    api<unknown>(resource.path, { signal: abort.signal }).then(value => setRows(dataRows(value))).catch(error => {
      if (!abort.signal.aborted) { setFailure(error.message); setRows([]); }
    });
    return () => abort.abort();
  }, [resource.path, version]);

  const editable = resource.fields && (!resource.writers || resource.writers.includes(role));
  const canImportDrafts = resource === resources.products && (role === 'admin' || role === 'inventory');
  const loading = rows === undefined;
  const columns = resource.columns.length ? resource.columns : Object.keys(rows?.[0] ?? {});
  const query = search.trim().toLowerCase();
  const matching = (rows ?? []).filter(row => !query || Object.values(row).some(value => string(value).toLowerCase().includes(query)));
  const refresh = (message: string) => {
    setFailure('');
    setStatus(message);
    setEditor(undefined);
    setSelected(undefined);
    setPreview(undefined);
    setVersion(value => value + 1);
  };

  async function importDrafts() {
    setImportingDrafts(true);
    setFailure('');
    setStatus('');
    try {
      const { created } = await api<{ created: number }>('/admin/products/import-photographed-drafts', { method: 'POST' });
      if (created) {
        setSearch('');
        setVersion(value => value + 1);
      }
      setStatus(created ? `${created} product ${created === 1 ? 'draft imported' : 'drafts imported'}. Confirm sizes and opening stock before publishing.` : 'All available product drafts are already in the catalog.');
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Unable to import product drafts.');
    } finally {
      setImportingDrafts(false);
    }
  }

  async function open(row: Row) {
    setSelected(row);
    setPreview(undefined);
    setEditor(undefined);
    if (['/admin/orders', '/admin/purchase-orders', '/admin/customers'].includes(resource.path) && rowId(row)) {
      try { setSelected(await api<Row>(resource.path + '/' + rowId(row))); }
      catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to load details.'); }
    }
  }

  async function showPreview(row: Row) {
    try { setPreview(await api<Row>(resource.path + '/' + rowId(row) + '/preview')); }
    catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to preview campaign.'); }
  }

  return <>
    <AdminPageHeading group={resource.group} title={resource.title}>
      <div className={actionGroup}>
        {editable && <AdminButton tone="primary" onClick={() => setEditor({ title: resource === resources.users ? 'Create staff account' : 'Create ' + resource.title.toLowerCase().replace(/s$/, ''), path: resource.path, fields: resource.fields ?? [] })}><Plus size={17} aria-hidden="true" /> {resource === resources.users ? 'Add staff' : 'Create'}</AdminButton>}
        {canImportDrafts && <AdminButton disabled={importingDrafts || Boolean(editor)} onClick={() => void importDrafts()}>
          {importingDrafts ? 'Importing drafts…' : 'Import photographed styles'}
        </AdminButton>}
        {resource.path === '/admin/inventory' && ['admin', 'inventory'].includes(role) && <AdminButton tone="primary" onClick={() => setEditor({ title: 'Adjust stock', path: '/admin/inventory/adjust', fields: adjustFields })}><Plus size={17} aria-hidden="true" /> Adjust stock</AdminButton>}
        {resource.group === 'Reports' && <a className={adminActionClass()} href={'/api' + resource.path + '.csv'}><ArrowDownToLine size={17} aria-hidden="true" /> Download CSV</a>}
        {resource === resources.sales && <Link to="/admin" className={adminActionClass()}><ChartNoAxesCombined size={17} aria-hidden="true" /> Revenue chart</Link>}
        {resource.path === '/admin/media' && <AssetUpload onUpload={() => refresh('Image uploaded.')} />}
      </div>
    </AdminPageHeading>
    {canImportDrafts && rows?.length === 0 && <div className="mb-4 max-w-prose space-y-1.5 text-sm leading-relaxed text-neutral-700">
      <p>Import the photographed styles as drafts with ৳100 singles and ৳300 three-piece boxes.</p>
      <p>Each new style starts with 5,002 singles and 1,666 boxes, totaling 10,000 pieces. Add the real product photos, confirm sizes, and review the stock allocation before publishing.</p>
    </div>}
    {status && <AdminNotice>{status}</AdminNotice>}
    {failure && <AdminNotice error>{failure}</AdminNotice>}
    {editor && <Editor key={editor.path + ':' + editor.title} title={editor.title} fields={editor.fields} initial={editor.initial} onClose={() => setEditor(undefined)} onSave={async (data, key) => {
      await saveTo(editor.path, editor.method ?? 'POST', data, key);
      refresh('Changes saved.');
    }} />}
    {preview && <AdminPanel className="mb-4">
      <AdminPanelHeading close={() => setPreview(undefined)}>Campaign preview</AdminPanelHeading>
      {string(preview.desktopImage) && <picture>
        {string(preview.mobileImage) && <source media="(max-width: 640px)" srcSet={string(preview.mobileImage)} />}
        <img className="mb-3 max-h-[500px] w-full object-cover" src={string(preview.desktopImage)} alt={string(preview.alt)} />
      </picture>}
      <h3 className="font-display font-bold tracking-tight">{string(preview.headline)}</h3><p>{string(preview.body)}</p>
      {string(preview.cta) && <span className={`mt-3 ${adminActionClass()}`}>{string(preview.cta)}</span>}
    </AdminPanel>}
    {selected && <AdminPanel className="mb-4 print:border-0">
      <AdminPanelHeading close={() => setSelected(undefined)}>
        {string(selected.name ?? selected.code ?? selected.headline ?? selected.businessName) || `Record ${rowId(selected)}`}
      </AdminPanelHeading>
      <RecordDetails row={selected} />
      <div className={`${actionGroup} mt-4 print:hidden`}>
        {editable && !['/admin/purchase-orders', '/admin/users'].includes(resource.path) && <AdminButton onClick={() => setEditor({
          title: 'Edit record', path: resource.path + '/' + rowId(selected), method: 'PATCH', fields: resource.fields ?? [], initial: selected,
        })}>Edit</AdminButton>}
        {resource.path === '/admin/banners' && <AdminButton onClick={() => void showPreview(selected)}>Preview banner</AdminButton>}
        {resource.path === '/admin/orders' && (selected.invoiceNumber
          ? <AdminButton onClick={() => window.print()}>Print invoice</AdminButton>
          : <AdminButton onClick={async () => {
            try { setSelected(await api<Row>(resource.path + '/' + rowId(selected) + '/invoice')); }
            catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to load invoice.'); }
          }}>Open invoice</AdminButton>)}
        {rowActions(resource, selected, role).map(action => <AdminButton key={action.title} onClick={() => setEditor(action)}>{action.title}</AdminButton>)}
      </div>
    </AdminPanel>}
    <AdminPanel flush className="print:hidden" aria-label={resource.title}>
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-neutral-700">
        <label className="flex max-w-[65%] items-center gap-2">
          <Search size={17} aria-hidden="true" className="shrink-0" />
          <input className={controlClass} type="search" aria-label={`Search ${resource.title.toLowerCase()}`} placeholder="Search records" value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        <span>{loading ? 'Loading…' : `${matching.length} ${matching.length === 1 ? 'record' : 'records'}`}</span>
      </div>
      {loading ? <p className="p-4" role="status">Loading records…</p> : matching.length === 0 ? <p className="p-4">No records found.</p> :
        <Table rows={matching} columns={columns} onOpen={open} />}
    </AdminPanel>
  </>;
}

function Table({ rows, columns, onOpen }: { rows: Row[]; columns: string[]; onOpen?: (row: Row) => void }) {
  const cellClass = 'border-t border-neutral-200 px-4 py-2.5';
  const headings = onOpen ? [...columns, 'Details'] : columns;
  return <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px]" tabIndex={0}>
    <table className="w-full border-collapse text-left text-sm whitespace-nowrap">
      <thead className="bg-neutral-100"><tr>{headings.map(key =>
        <th key={key} className={`${cellClass} font-semibold`} scope="col">{label(key)}</th>,
      )}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={rowId(row) + ':' + index}>
        {columns.map(key => <td className={cellClass} key={key}>
          {/status/i.test(key) && row[key]
            ? <span className="inline-block rounded-md border border-neutral-300 px-2 py-0.5 text-sm">{display(key, row[key])}</span>
            : display(key, row[key])}
        </td>)}
        {onOpen && <td className={cellClass}><AdminButton size="small" onClick={() => onOpen(row)}>View</AdminButton></td>}
      </tr>)}</tbody>
    </table>
  </div>;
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
