import { useFeedback } from '../../../components/ActionFeedback';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDownToLine, ChartNoAxesCombined, Plus, Search } from 'lucide-react';
import { CloseButton } from '../../../components/CloseButton';
import { Preloader } from '../../../components/Preloader';
import { SelectControl } from '../../../components/SelectControl';
import { api, type Role } from '../../../lib/api';
import { rowActions, type Action } from '../actions';
import { adjustFields, resources, type Resource } from '../config';
import { Editor } from '../Editor';
import { AssetUpload } from '../media';
import { asRow, dataRows, rowId, string, type Row } from '../model';
import { AdminButton, AdminPageHeading, AdminPanel, AdminPanelHeading, actionGroup, adminActionClass, controlClass } from '../ui';
import { InventoryCount } from './InventoryCount';
import { RecordDetails, RecordTable } from './RecordTable';

const saveTo = (path: string, method: string, body: Row, key: string) => api<unknown>(path, {
  method, body: JSON.stringify(body), headers: { 'Idempotency-Key': key },
});

export function RecordsRoute({ role }: { role: Role }) {
  const key = useParams().section ?? '';
  const [params] = useSearchParams();
  const section = resources[key];
  if (!section?.roles.includes(role)) return <section>
    <AdminPageHeading title="Page unavailable" />
    <p className="mb-3">Your account does not have access to this section.</p>
    <Link className={adminActionClass()} to="/admin">Return to overview</Link>
  </section>;
  const showRemoved = key === 'variants' && params.get('status') === 'removed' && (role === 'admin' || role === 'inventory');
  return <ResourcePage key={showRemoved ? 'removed-variants' : key} showRemoved={showRemoved} resource={section} role={role} />;
}

const batchFields: Record<string, string[]> = {
  products: ['categoryId', 'productType'],
  variants: ['color', 'size', 'price', 'swatchBody', 'swatchBand'],
  categories: ['description'],
  collections: ['description'],
  locations: ['lowStockThreshold'],
  suppliers: ['contactName', 'email', 'phone', 'notes'],
};

function ResourcePage({ resource, role, showRemoved }: { resource: Resource; role: Role; showRemoved: boolean }) {
  const [params, setParams] = useSearchParams();
  const notify = useFeedback();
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
  const [savedProductId, setSavedProductId] = useState('');
  const actionPanel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const abort = new AbortController();
    api<unknown>(showRemoved ? resource.path + '?removed=1' : resource.path, { signal: abort.signal }).then(value => setRows(dataRows(value))).catch(error => {
      if (!abort.signal.aborted) { notify('rejected', error.message); setRows([]); }
    });
    return () => abort.abort();
  }, [resource.path, showRemoved, version, notify]);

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
  const inVariants = resource === resources.variants;
  const statusFilter = params.get('status');
  const variantStatus = showRemoved ? 'removed' : !inVariants ? 'all' : statusFilter === 'all' || statusFilter === 'inactive' ? statusFilter : 'active';
  const productRows = (rows ?? []).filter((row) => (resource !== resources.variants || Number(row.packSize) === 1 || Boolean(row.brand)) && (!productFilter || string(row.productId) === productFilter)
    && (showRemoved || variantStatus === 'all' || Boolean(row.active) === (variantStatus === 'active')));
  const variantFilters = [
    { key: 'colour', label: 'Colour', value: colourFilter, choices: [...new Set(productRows.map((row) => string(row.color)).filter(Boolean))].sort() },
    { key: 'size', label: 'Size', value: sizeFilter, choices: [...new Set(productRows.map((row) => string(row.size)).filter(Boolean))] },
  ];
  function filterVariants(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key === 'product' || key === 'status') { next.delete('colour'); next.delete('size'); }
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
  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(matching.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = matching.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const visibleSelection = matching.filter((row) => checked.includes(rowId(row)));
  const allVisibleChecked = matching.length > 0 && visibleSelection.length === matching.length;
  const bulkLimit = 1_000;
  const bulkSelectionTooLarge = visibleSelection.length > bulkLimit;
  const bulkActionsDisabled = bulkBusy || Boolean(bulkIds) || bulkSelectionTooLarge;
  const canRemoveFromStorefront = inProductSection || inVariants;

  function toggleRow(row: Row) {
    const key = rowId(row);
    setChecked((current) => current.includes(key) ? current.filter((id) => id !== key) : [...current, key]);
  }

  const bulkFields = (resource.fields ?? []).filter((item) => bulkKeys?.includes(item.key))
    .map((item) => ({ ...item, required: false, nullable: false, defaultValue: undefined }));
  async function applyBulk(ids: string[], changes: Row, key: string, outcome = 'updated') {
    if (Object.keys(changes).length === 0) throw new Error('Enter at least one change.');
    const result = await saveTo(resource.path + '/bulk', 'PATCH', { ids, changes }, key) as { updated: number };
    setChecked([]);
    setBulkIds(undefined);
    if (typeof changes.active === 'boolean') {
      const active = changes.active;
      const changedIds = new Set(ids);
      setRows(current => current?.map(row => changedIds.has(rowId(row)) ? { ...row, active } : row));
    }
    refresh(`${result.updated} ${result.updated === 1 ? 'record' : 'records'} ${outcome}.`);
  }
  async function removeVariants(ids: string[]) {
    const result = await saveTo('/admin/variants/remove', 'POST', { ids }, crypto.randomUUID()) as { removed: number };
    const removedIds = new Set(ids);
    setRows(current => current?.filter(row => !removedIds.has(rowId(row))));
    setChecked([]);
    refresh(`${result.removed} ${result.removed === 1 ? 'variant' : 'variants'} removed from the dashboard and storefront.`);
  }

  async function permanentlyDeleteVariants() {
    const ids = visibleSelection.map(rowId);
    if (!window.confirm(`Permanently delete ${ids.length} selected variants? Variants with stock or linked records will be skipped.`)) {
      notify('cancelled', 'Permanent deletion cancelled.');
      return;
    }
    setBulkBusy(true);
    try {
      const result = await api<{ deleted: number[]; blocked: { sku: string; reason: string }[] }>('/admin/variants/permanent-delete', {
        method: 'POST', body: JSON.stringify({ ids }),
      });
      const deleted = new Set(result.deleted.map(String));
      setRows(current => current?.filter(row => !deleted.has(rowId(row))));
      setChecked(current => current.filter(id => !deleted.has(id)));
      setSelected(undefined);
      setVersion(value => value + 1);
      const resultMessage = `${deleted.size} permanently deleted.`;
      if (result.blocked.length) {
        const examples = result.blocked.slice(0, 3).map(({ sku, reason }) => `${sku}: ${reason}`).join('. ');
        notify('rejected', `${resultMessage} ${result.blocked.length} protected. ${examples}.`);
      } else {
        notify('success', resultMessage);
      }
    } catch (error) {
      notify('rejected', error instanceof Error ? error.message : 'Unable to permanently delete variants.');
    } finally {
      setBulkBusy(false);
    }
  }

  async function setBulkActive(active: boolean) {
    const count = visibleSelection.length;
    const recordLabel = count === 1 ? 'record' : 'records';
    const confirmation = inVariants
      ? `Remove ${count} selected ${count === 1 ? 'variant' : 'variants'} from the dashboard and storefront? Existing orders and stock history will be kept.`
      : canRemoveFromStorefront
        ? `Remove ${count} selected ${recordLabel} from the storefront? You can reactivate them later.`
        : `Deactivate ${count} selected ${recordLabel}? You can reactivate them later.`;
    if (!active && !window.confirm(confirmation)) {
      notify('cancelled', 'The selected records were left as they were.');
      return;
    }
    const ids = visibleSelection.map(rowId);
    setBulkBusy(true);
    try {
      if (!active && inVariants) await removeVariants(ids);
      else {
        const outcome = active ? 'activated' : canRemoveFromStorefront ? 'removed from the storefront' : 'deactivated';
        await applyBulk(ids, { active }, crypto.randomUUID(), outcome);
      }
    } catch (error) {
      notify('rejected', error instanceof Error ? error.message : 'Unable to update the selection.');
    } finally {
      setBulkBusy(false);
    }
  }

  async function saveInventoryCount(row: Row, count: number, expected: number, key: string) {
    const balance = await saveTo('/admin/inventory/adjust', 'POST', {
      variantId: row.variantId, locationId: row.locationId, delta: count - expected,
      expectedOnHand: expected, reason: 'inventory_count',
    }, key) as { onHandAfter: number; reservedAfter: number };
    const updated = {
      onHand: balance.onHandAfter, reserved: balance.reservedAfter,
      available: balance.onHandAfter - balance.reservedAfter,
    };
    const matches = (item: Row) => item.variantId === row.variantId && item.locationId === row.locationId;
    setRows(current => current?.map(item => matches(item) ? { ...item, ...updated } : item));
    setSelected(current => current && matches(current) ? { ...current, ...updated } : current);
    notify('success', 'Stock count saved.');
  }

  const selectedId = selected ? rowId(selected) : undefined;

  const refresh = (message: string) => {
    notify('success', message);
    setEditor(undefined);
    setSelected(undefined);
    setPreview(undefined);
    setVersion(value => value + 1);
  };

  const inCategories = resource === resources.categories;
  const inBanners = resource === resources.banners;
  const canEditFromList = canAdjustStock || (editable && (inCategories || inProductSection || resource === resources.variants));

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
    setEditor({ title: inProductSection ? 'Edit product' : inCategories ? 'Edit category' : 'Edit record', path: resource.path + '/' + rowId(row), method: 'PATCH', fields: resource.fields ?? [], initial: row });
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
      catch (error) { notify('rejected', error instanceof Error ? error.message : 'Unable to load details.'); }
    }
  }

  async function showPreview(row: Row) {
    try { setPreview(await api<Row>(resource.path + '/' + rowId(row) + '/preview')); setSelected(undefined); actionPanel.current?.focus(); }
    catch (error) { notify('rejected', error instanceof Error ? error.message : 'Unable to preview campaign.'); }
  }

  const compactCatalogRecord = resource === resources.collections || inCategories;
  const rowDetails = selected && (compactCatalogRecord ? <AdminPanel className="max-w-xl rounded-lg print:border-0">
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-semibold wrap-anywhere">{string(selected.name)}</h2>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-600">
          <span className="wrap-anywhere">{string(selected.slug)}</span>
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-medium">{selected.active ? 'Active' : 'Inactive'}</span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 print:hidden">
        {editable && !inCategories && <AdminButton size="small" className="h-11!" onClick={() => edit(selected)}>Edit</AdminButton>}
        <CloseButton label="Close record" onClose={() => setSelected(undefined)} />
      </div>
    </header>
    {string(selected.description).trim() && <p className="mt-3 text-sm whitespace-pre-line wrap-anywhere text-neutral-700">{string(selected.description)}</p>}
  </AdminPanel> : <AdminPanel className="mb-4 print:border-0">
      <AdminPanelHeading close={() => setSelected(undefined)}>
        {string(selected.name ?? selected.code ?? selected.headline ?? selected.businessName) || `Record ${rowId(selected)}`}
      </AdminPanelHeading>
      <RecordDetails row={selected} />
      <div className={`${actionGroup} mt-4 print:hidden`}>
        {editable && !showRemoved && !['/admin/purchase-orders', '/admin/users'].includes(resource.path) && <AdminButton onClick={() => edit(selected)}>Edit</AdminButton>}
        {inProductSection && <Link className={adminActionClass()} to={`/admin/variants?product=${encodeURIComponent(rowId(selected))}`}>Manage colours and sizes</Link>}
        {resource.path === '/admin/banners' && <AdminButton onClick={() => void showPreview(selected)}>Preview banner</AdminButton>}
        {resource.path === '/admin/orders' && (selected.invoiceNumber
          ? <AdminButton onClick={() => window.print()}>Print invoice</AdminButton>
          : <AdminButton onClick={async () => {
            try { setSelected(await api<Row>(resource.path + '/' + rowId(selected) + '/invoice')); }
            catch (error) { notify('rejected', error instanceof Error ? error.message : 'Unable to load invoice.'); }
          }}>Open invoice</AdminButton>)}
        {rowActions(resource, selected, role).map(action => <AdminButton key={action.title} onClick={() => { setSelected(undefined); setEditor(action); }}>{action.title}</AdminButton>)}
      </div>
    </AdminPanel>);

  const largeEditor = Boolean(editor && (inProductSection || editor.fields.length > 8
    || editor.fields.some(field => field.kind === 'array' || field.kind === 'image')));
  const editForm = editor && <Editor key={editor.path + ':' + editor.title} title={editor.title} slugPrefix={editor.slugPrefix} fields={editor.fields} initial={editor.initial} productMode={inProductSection} canSetUpVariants={canManageCatalog} fullPage={largeEditor} twoColumns={resource === resources.users} onClose={() => { closeEditor(); notify('cancelled', 'Changes discarded.'); }} onSave={async (data, key) => {
      const saved = await saveTo(editor.path, editor.method ?? 'POST', data, key);
      closeEditor();
      if (inProductSection && !editor.method) setSavedProductId(rowId(asRow(saved)));
      refresh(inProductSection ? 'Product saved.' : 'Changes saved.');
    }} />;

  if (largeEditor && inProductSection) return editForm;
  if (largeEditor) return <>
    <AdminPageHeading group={resource.group} title={resource.title}>
      <AdminButton onClick={() => { closeEditor(); notify('cancelled', 'Changes discarded.'); }}>Back to list</AdminButton>
    </AdminPageHeading>
    {editForm}
  </>;

  return <>
    <AdminPageHeading group={resource.group} title={resource.title}>
      <div className={inBanners ? "flex items-center gap-2" : actionGroup}>
        {inBanners && <Link className={`${adminActionClass('secondary', 'small')} max-sm:px-2!`} to="/admin/discounts">Manage discount codes</Link>}
        {editable && <AdminButton size={inBanners ? 'small' : undefined} className={inBanners ? 'max-sm:px-2! max-sm:[&>svg]:hidden' : undefined} tone="primary" onClick={() => setEditor({ title: resource === resources.users ? 'Create staff account' : inProductSection ? 'Add product' : resource === resources.variants ? 'Add variant' : 'Create ' + resource.title.toLowerCase().replace(/s$/, ''), path: resource.path, fields: resource.fields ?? [],
          initial: resource === resources.variants && productFilter ? { productId: productFilter } : undefined })}><Plus size={17} aria-hidden="true" /> {resource === resources.users ? 'Add staff' : inProductSection ? 'Add product' : resource === resources.variants ? 'Add variant' : 'Create'}</AdminButton>}
        {resource === resources.collections && editable && <AdminButton size="small" onClick={() => setEditor({
          title: 'Add brand', path: resource.path, fields: resource.fields ?? [], slugPrefix: 'brand-',
        })}>Add brand</AdminButton>}
        {canAdjustStock && <AdminButton tone="primary" onClick={() => setEditor({ title: 'Adjust stock', path: '/admin/inventory/adjust', fields: adjustFields })}><Plus size={17} aria-hidden="true" /> Adjust stock</AdminButton>}
        {resource.group === 'Reports' && <a className={adminActionClass()} href={'/api' + resource.path + '.csv'}><ArrowDownToLine size={17} aria-hidden="true" /> Download CSV</a>}
        {resource === resources.sales && <Link to="/admin" className={adminActionClass()}><ChartNoAxesCombined size={17} aria-hidden="true" /> Revenue chart</Link>}
        {resource.path === '/admin/media' && <AssetUpload onUpload={() => refresh('Image uploaded.')} />}
      </div>
    </AdminPageHeading>
    {savedProductId && <div className="mb-4">
      <Link className={adminActionClass('primary')} to={`/admin/variants?product=${encodeURIComponent(savedProductId)}`}>Manage new product variants</Link>
    </div>}
    <div ref={actionPanel} tabIndex={-1} className="scroll-mt-24 outline-none">
    {bulkIds && <Editor title={`Bulk edit ${bulkIds.length} selected`} fields={bulkFields}
      description="Fill in only the fields you want to change. Save to apply them to every selected row."
      onClose={() => { setBulkIds(undefined); notify('cancelled', 'Bulk edit cancelled.'); }} onSave={(data, key) => applyBulk(bulkIds, data, key)} />}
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
    <AdminPanel flush className="print:hidden" aria-label={resource.title}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-neutral-700">
        <label className="flex w-full min-w-0 items-center gap-2 sm:max-w-[21rem]">
          <Search size={17} aria-hidden="true" className="shrink-0" />
          <input className={controlClass} type="search" aria-label={`Search ${resource.title.toLowerCase()}`} placeholder={`Search ${resource.title.toLowerCase()}`} value={search} onChange={event => { setSearch(event.target.value); setPage(1); setChecked([]); }} />
        </label>
        {resource === resources.variants && catalogProducts.length > 0 && <SelectControl className={`${controlClass} sm:w-52`} aria-label="Filter variants by product" value={productFilter ?? ''}
          onChange={(event) => filterVariants('product', event.currentTarget.value)}>
          <option value="">All products</option>
          {catalogProducts.map((product) => <option key={rowId(product)} value={rowId(product)}>{string(product.name)}</option>)}
        </SelectControl>}
        {resource === resources.variants && <SelectControl className={`${controlClass} sm:w-40`} aria-label="Filter variants by status"
          value={variantStatus} onChange={event => filterVariants('status', event.currentTarget.value)}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="all">All statuses</option>
          {editable && <option value="removed">Removed variants</option>}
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
            ref={input => { if (input) input.indeterminate = visibleSelection.length > 0 && !allVisibleChecked; }}
            onChange={() => setChecked(allVisibleChecked ? [] : matching.map(rowId))} />
          Select all filtered results
        </label>
        {canRemoveFromStorefront && !showRemoved && <AdminButton size="small" disabled={bulkActionsDisabled || visibleSelection.length === 0}
          aria-describedby={visibleSelection.length === 0 ? 'bulk-remove-help' : undefined}
          onClick={() => void setBulkActive(false)}>{inVariants ? 'Bulk remove variants' : 'Bulk remove from storefront'}</AdminButton>}
        {canRemoveFromStorefront && !showRemoved && visibleSelection.length === 0 && <p id="bulk-remove-help" className="text-sm text-neutral-600">{inVariants ? 'Select variants to remove them from the dashboard and storefront.' : 'Select rows to remove them from the storefront.'}</p>}
        {inVariants && <AdminButton size="small" disabled={bulkActionsDisabled || visibleSelection.length === 0}
          onClick={() => void permanentlyDeleteVariants()}>Permanently delete variants</AdminButton>}
        {visibleSelection.length > 0 && <>
          <span className="text-sm font-semibold" role="status">{visibleSelection.length} of {matching.length} filtered records selected</span>
          {bulkSelectionTooLarge && <p className="w-full text-sm" role="status">Select up to {bulkLimit.toLocaleString('en')} records per update. Narrow the filters or clear the selection.</p>}
          {!showRemoved && <AdminButton size="small" tone="primary" disabled={bulkActionsDisabled} onClick={() => {
            setEditor(undefined);
            setSelected(undefined);
            setBulkIds(visibleSelection.map(rowId));
          }}>Bulk edit</AdminButton>}
          {!showRemoved && <AdminButton size="small" disabled={bulkActionsDisabled} onClick={() => void setBulkActive(true)}>Activate</AdminButton>}
          {!canRemoveFromStorefront && <AdminButton size="small" disabled={bulkActionsDisabled} onClick={() => void setBulkActive(false)}>Deactivate</AdminButton>}
          <AdminButton size="small" disabled={bulkBusy} onClick={() => setChecked([])}>Clear selection</AdminButton>
        </>}
      </div>}
      {loading ? <Preloader label="Loading records…" /> : matching.length === 0 ? <div className="p-4">
        <p className="font-semibold">{query || productFilter || colourFilter || sizeFilter ? 'No matching records' : inVariants && variantStatus !== 'all' ? `No ${variantStatus} variants` : 'No records yet'}</p>
        {(query || productFilter || colourFilter || sizeFilter) && <button type="button" className="mt-2 min-h-11 text-sm underline" onClick={() => {
          setSearch('');
          setChecked([]);
          setPage(1);
          setParams({});
        }}>Clear filters</button>}
      </div> :
        <RecordTable rows={pageRows} columns={columns} renderValue={canAdjustStock ? (name, row) => name === 'onHand'
          ? <InventoryCount sku={string(row.sku)} location={string(row.location)} onHand={Number(row.onHand)} reserved={Number(row.reserved)}
              onSave={(count, expected, key) => saveInventoryCount(row, count, expected, key)} />
          : undefined : undefined} selection={canBulkEdit ? { checked, toggle: toggleRow, disabled: bulkBusy } : undefined} onOpen={inProductSection && editable ? undefined : open} expanded={selectedId ? { id: selectedId, content: rowDetails } : undefined} onEdit={!showRemoved && canEditFromList ? edit : undefined} />}
      {pageCount > 1 && <nav aria-label="Record pages" className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 p-3">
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
