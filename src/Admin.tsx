import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useParams } from 'react-router-dom';
import { ArrowDownToLine, ClipboardList, Layers3, LogOut, Menu, Plus, Search, Store } from 'lucide-react';
import { api, ApiError, type Role, type User } from './api';
import { Brand } from './Brand';
import { adjustFields, resources, titleCase, type Resource } from './admin-config';
import { rowActions, type Action } from './admin-actions';
import { AssetUpload, Editor } from './admin-fields';
import { asRow, dataRows, display, rowId, string, type Row } from './admin-types';
import './admin.css';

const staff = (user: User | null): user is User => Boolean(user && user.role !== 'customer');
const groups = ['Operations','Catalog','Wholesale','Marketing','Reports','Settings'];
const label = (value: string) => ({ sku:'SKU', id:'ID', onHand:'On hand', createdAt:'Created in Dhaka', startsAt:'Starts in Dhaka', endsAt:'Ends in Dhaka' }[value] ?? titleCase(value));
const saveTo = (path: string, method: string, body: Row, key: string) => api<unknown>(path, {
  method, body: JSON.stringify(body), headers: { 'Idempotency-Key': key },
});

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
  if (user === undefined) return <main className="cs-admin-auth"><p role="status">Loading workspace…</p></main>;
  if (!staff(user)) return <SignIn notice={failure || (user ? 'Sign in with a staff account.' : '')} onSignIn={setUser} />;

  const visible = Object.entries(resources).filter(([, value]) => value.roles.includes(user.role));

  return <div className="cs-admin">
    <a className="cs-admin-skip" href="#admin-content">Skip to workspace</a>
    <header className="cs-admin-top">
      <button type="button" className="cs-admin-button cs-admin-icon cs-admin-mobile-toggle" aria-label="Toggle workspace navigation" aria-expanded={menu} onClick={() => setMenu(open => !open)}><Menu size={19} /></button>
      <Link to="/admin" aria-label="Comfort Skin workspace"><Brand /></Link>
      <div className="cs-admin-top-actions"><Link to="/" className="cs-admin-button"><Store size={16} /> <span>Storefront</span></Link>
        <button type="button" className="cs-admin-button" onClick={async () => {
          try { await api('/auth/logout', {method:'POST'}); setUser(null); }
          catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to sign out.'); }
        }}><LogOut size={16} /> <span>Sign out</span></button>
      </div>
    </header>
    <div className="cs-admin-layout">
      <aside className={`cs-admin-sidebar ${menu ? 'is-open' : ''}`}>
        <div className="cs-admin-profile"><span aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span><div><strong>{user.name}</strong><small>{titleCase(user.role)}</small></div></div>
        <nav aria-label="Workspace">
          <NavLink to="/admin" end onClick={() => setMenu(false)}><Layers3 size={17} />Overview</NavLink>
          {groups.map(group => {
            const entries = visible.filter(([, definition]) => definition.group === group);
            return entries.length > 0 && <div className="cs-admin-nav-group" key={group}><h2>{group}</h2>{entries.map(([key, definition]) =>
              <NavLink key={key} to={`/admin/${key}`} onClick={() => setMenu(false)}>{definition.title}</NavLink>
            )}</div>;
          })}
        </nav>
      </aside>
      <main className="cs-admin-content" id="admin-content" tabIndex={-1}>
        {failure && <p className="cs-admin-error" role="alert">{failure}</p>}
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

  return <main className="cs-admin-auth">
    <div className="cs-admin-auth-card">
      <Link to="/"><Brand /></Link><h1>Staff sign in</h1>
      <form onSubmit={login}>
        <label>Email<input name="email" type="email" required autoComplete="username" /></label>
        <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
        {error && <p role="alert" className="cs-admin-error">{error}</p>}
        <button className="cs-admin-button cs-admin-primary" disabled={working}>{working ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <Link to="/">Back to storefront</Link>
    </div>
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
    <div className="cs-admin-heading"><div><p className="cs-admin-kicker">Workspace</p><h1>Overview</h1></div><p>{titleCase(user.role)}</p></div>
    {failure && <p className="cs-admin-error" role="alert">{failure}</p>}
    {!summary && !failure && <p role="status">Loading dashboard…</p>}
    {summary && <div className="cs-admin-metrics">{cards.map(([key, value]) => <section className="cs-admin-panel" key={key}><h2>{label(key)}</h2><strong>{display(key, value)}</strong></section>)}</div>}
    <section className="cs-admin-panel cs-admin-shortcuts"><h2>Workspace shortcuts</h2>
      <div>{Object.entries(resources).filter(([, value]) => value.roles.includes(user.role)).slice(0, 6).map(([key, value]) =>
        <Link key={key} to={`/admin/${key}`}><ClipboardList size={17} />{value.title}</Link>)}</div>
    </section>
  </>;
}

function Section({ role }: { role: Role }) {
  const key = useParams().section ?? '';
  const section = resources[key];
  if (!section?.roles.includes(role)) return <section><h1>Page unavailable</h1><p>Your account does not have access to this section.</p><Link to="/admin">Return to overview</Link></section>;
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

  useEffect(() => {
    const abort = new AbortController();
    api<unknown>(resource.path, { signal: abort.signal }).then(value => setRows(dataRows(value))).catch(error => {
      if (!abort.signal.aborted) { setFailure(error.message); setRows([]); }
    });
    return () => abort.abort();
  }, [resource.path, version]);

  const editable = resource.fields && (!resource.writers || resource.writers.includes(role));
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

  async function open(row: Row) {
    setSelected(row);
    setPreview(undefined);
    setEditor(undefined);
    if (['/admin/orders','/admin/purchase-orders'].includes(resource.path)) {
      try { setSelected(await api<Row>(resource.path + '/' + rowId(row))); }
      catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to load details.'); }
    }
  }

  async function showPreview(row: Row) {
    try { setPreview(await api<Row>(resource.path + '/' + rowId(row) + '/preview')); }
    catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to preview campaign.'); }
  }

  return <>
    <div className="cs-admin-heading">
      <div><p className="cs-admin-kicker">{resource.group}</p><h1>{resource.title}</h1></div>
      <div className="cs-admin-heading-actions">
        {editable && <button className="cs-admin-button cs-admin-primary" onClick={() => setEditor({ title: 'Create ' + resource.title.toLowerCase().replace(/s$/, ''), path: resource.path, fields: resource.fields ?? [] })}><Plus size={17} /> Create</button>}
        {resource.path === '/admin/inventory' && ['admin','inventory'].includes(role) && <button className="cs-admin-button cs-admin-primary" onClick={() => setEditor({ title:'Adjust stock',path:'/admin/inventory/adjust',fields:adjustFields })}><Plus size={17} /> Adjust stock</button>}
        {resource.group === 'Reports' && <a className="cs-admin-button" href={'/api' + resource.path + '.csv'}><ArrowDownToLine size={17} /> Download CSV</a>}
        {resource.path === '/admin/media' && <AssetUpload onUpload={() => refresh('Image uploaded.')} />}
      </div>
    </div>
    {status && <p className="cs-admin-status" role="status">{status}</p>}
    {failure && <p className="cs-admin-error" role="alert">{failure}</p>}
    {editor && <Editor key={editor.path + ':' + editor.title} title={editor.title} fields={editor.fields} initial={editor.initial} onClose={() => setEditor(undefined)} onSave={async (data, key) => {
      await saveTo(editor.path, editor.method ?? 'POST', data, key);
      refresh('Changes saved.');
    }} />}
    {preview && <section className="cs-admin-panel cs-admin-campaign-preview">
      <div className="cs-admin-panel-title"><h2>Campaign preview</h2><button className="cs-admin-button" onClick={() => setPreview(undefined)}>Close</button></div>
      {string(preview.desktopImage) && <picture>
        {string(preview.mobileImage) && <source media="(max-width: 640px)" srcSet={string(preview.mobileImage)} />}
        <img src={string(preview.desktopImage)} alt={string(preview.alt)} />
      </picture>}
      <h3>{string(preview.headline)}</h3><p>{string(preview.body)}</p>
      {string(preview.cta) && <span className="cs-admin-button">{string(preview.cta)}</span>}
    </section>}
    {selected && <section className="cs-admin-panel cs-admin-details">
      <div className="cs-admin-panel-title"><h2>{string(selected.name ?? selected.code ?? selected.headline ?? selected.businessName) || `Record ${rowId(selected)}`}</h2><button className="cs-admin-button" onClick={() => setSelected(undefined)}>Close</button></div>
      <RecordDetails row={selected} />
      <div className="cs-admin-detail-actions">
        {editable && resource.path !== '/admin/purchase-orders' && <button className="cs-admin-button" onClick={() => setEditor({
          title:'Edit record',path:resource.path+'/'+rowId(selected),method:'PATCH',fields:resource.fields ?? [],initial:selected,
        })}>Edit</button>}
        {resource.path === '/admin/banners' && <button className="cs-admin-button" onClick={() => void showPreview(selected)}>Preview banner</button>}
        {resource.path === '/admin/orders' && (selected.invoiceNumber
          ? <button className="cs-admin-button" onClick={() => window.print()}>Print invoice</button>
          : <button className="cs-admin-button" onClick={async () => {
            try { setSelected(await api<Row>(resource.path + '/' + rowId(selected) + '/invoice')); }
            catch (error) { setFailure(error instanceof Error ? error.message : 'Unable to load invoice.'); }
          }}>Open invoice</button>)}
        {rowActions(resource, selected, role).map(action => <button className="cs-admin-button" key={action.title} onClick={() => setEditor(action)}>{action.title}</button>)}
      </div>
    </section>}
    <section className="cs-admin-panel cs-admin-table-card" aria-label={resource.title}>
      <div className="cs-admin-table-toolbar"><label><Search size={17} /><input type="search" aria-label={`Search ${resource.title.toLowerCase()}`} placeholder="Search records" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <span>{loading ? 'Loading…' : `${matching.length} ${matching.length === 1 ? 'record' : 'records'}`}</span>
      </div>
      {loading ? <p className="cs-admin-empty" role="status">Loading records…</p> : matching.length === 0 ? <p className="cs-admin-empty">No records found.</p> :
        <Table rows={matching} columns={columns} onOpen={open} />}
    </section>
  </>;
}

function Table({ rows, columns, onOpen }: { rows: Row[]; columns: string[]; onOpen?: (row: Row) => void }) {
  return <div className="cs-admin-table-scroll" tabIndex={0}><table className="cs-admin-table">
    <thead><tr>{columns.map(key => <th key={key} scope="col">{label(key)}</th>)}{onOpen && <th scope="col">Details</th>}</tr></thead>
    <tbody>{rows.map((row, index) => <tr key={rowId(row) + ':' + index}>{columns.map(key =>
      <td key={key}>{/status/i.test(key) && row[key] ? <span className="cs-admin-badge">{display(key,row[key])}</span> : display(key,row[key])}</td>
    )}{onOpen && <td><button className="cs-admin-button cs-admin-small" onClick={() => onOpen(row)}>View</button></td>}</tr>)}</tbody>
  </table></div>;
}

function RecordDetails({ row }: { row: Row }) {
  return <>
    <dl className="cs-admin-record">{Object.entries(row).filter(([, value]) => value === null || typeof value !== 'object').map(([key, value]) => <div key={key}><dt>{label(key)}</dt><dd>{display(key,value)}</dd></div>)}</dl>
    {Object.entries(row).filter(([, value]) => value && typeof value === 'object').map(([key, value]) => {
      const nested = Array.isArray(value) ? dataRows(value) : [asRow(value)];
      return nested.length > 0 && Object.keys(nested[0]).length > 0 && <section key={key} className="cs-admin-nested"><h3>{label(key)}</h3><Table rows={nested} columns={Object.keys(nested[0])} /></section>;
    })}
  </>;
}
