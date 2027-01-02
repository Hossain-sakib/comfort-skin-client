import { ActionFeedback, useFeedback } from '../../components/ActionFeedback';
import type { InformationBlock } from '../catalog/product-information';
import { ProductInformationEditor } from './ProductInformationEditor';
import { Plus } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { resources, type Field } from './config';
import { FieldInput } from './fields';
import { asRows, dataRows, encode, init, rowId, string, type Row } from './model';
import { ExistingVariants } from './VariantGenerator';
import { PhotoVariantSetup, readPhotoSetup, type PhotoGroup } from './PhotoVariantSetup';
import { AdminButton, AdminPanelHeading, adminActionClass, formGridClass } from './ui';

const productSections = ['Details', 'Price and stock', 'Storefront'] as const;
type ProductSection = typeof productSections[number];

export function Editor({ title, fields, initial, onSave, onClose, description, slugPrefix = '', productMode = false, fullPage = false, twoColumns = false, canSetUpVariants = false }: {
  title: string;
  fields: Field[];
  initial?: Row;
  description?: string;
  slugPrefix?: string;
  productMode?: boolean;
  fullPage?: boolean;
  twoColumns?: boolean;
  canSetUpVariants?: boolean;
  onSave: (data: Row, key: string) => Promise<void>;
  onClose: () => void;
}) {
  const heading = useId();
  const notify = useFeedback();
  const [section, setSection] = useState<ProductSection>('Details');
  const sectionTabs = useRef<HTMLDivElement>(null);

  function showSection(next: ProductSection) {
    setSection(next);
    sectionTabs.current?.scrollIntoView({ block: 'nearest' });
  }
  const popup = useRef<HTMLDialogElement>(null);
  const workspace = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    workspace.current?.focus();
    const dialog = popup.current;
    dialog?.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  const [setUpVariants, setSetUpVariants] = useState(canSetUpVariants && !initial);
  const [photoGroups, setPhotoGroups] = useState<PhotoGroup[]>([]);
  const [stockLocation, setStockLocation] = useState('');
  const [uploads, setUploads] = useState(0);
  const uploading = uploads > 0;
  const setUploading = (busy: boolean) => setUploads(count => count + (busy ? 1 : -1));
  const [values, setValues] = useState<Row>(() => init(fields, initial));
  const [information, setInformation] = useState(() =>
    (Array.isArray(initial?.information) ? initial.information as InformationBlock[] : [])
      .map((block, index) => ({ ...block, id: String(index) })));
  const productId = productMode && initial ? rowId(initial) : '';
  const [variants, setVariants] = useState<Row[]>();
  const [variantVersion, setVariantVersion] = useState(0);
  const [editingVariant, setEditingVariant] = useState<Row>();
  const [variantError, setVariantError] = useState('');
  useEffect(() => {
    if (!productId) return;
    const abort = new AbortController();
    void api<unknown>(`/admin/variants?productId=${encodeURIComponent(productId)}`, { signal: abort.signal }).then(response => {
      if (!abort.signal.aborted) setVariants(dataRows(response));
    }).catch(error => {
      if (!abort.signal.aborted) setVariantError(error.message);
    });
    return () => abort.abort();
  }, [productId, variantVersion]);
  const isBoxer = initial?.slug === 'boxer';
  const sellableOptions = variants?.filter(variant => Number(variant.packSize) === (isBoxer ? 3 : 1));

  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const attempt = useRef({ payload: '', key: '' });
  const customSlug = useRef(Boolean(initial?.slug));
  const fallbackSlug = useId().replace(/[^a-z0-9]/gi, '').toLowerCase();

  function update(item: Field, value: unknown) {
    if (item.key === 'slug') customSlug.current = Boolean(value);
    setValues(current => {
      const next = { ...current, [item.key]: value };
      if (fields.some(field => field.key === 'slug') && item.key === 'name' && !customSlug.current) {
        const generated = string(value).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
          .replace(/[^a-z0-9]+/g, '-').slice(0, 100 - slugPrefix.length).replace(/^-|-$/g, '');
        next.slug = string(value).trim() ? slugPrefix + (generated || `item-${fallbackSlug}-${Date.now().toString(36)}`) : '';
      }
      return next;
    });
  }

  const render = (item: Field) => <FieldInput key={item.key} item={item} value={values[item.key]} onUploadBusy={setUploading} onValue={value => update(item, value)} />;
  const variantPhoto = fields.find(item => item.key === 'image' && item.kind === 'image' && fields.some(field => field.key === 'swatchBody'));
  const basics = ['name', 'categoryId', 'productType', 'collectionIds'];
  const extras = fields.filter(item => !basics.includes(item.key) && !['active', 'featured'].includes(item.key));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading || pending) return;
    setFailure('');
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const draft = submitter?.getAttribute('value') === 'draft';
    try {
      for (const item of fields) {
        if (item.kind === 'array' && item.required && !asRows(values[item.key]).length) {
          throw new Error(`Add at least one entry to ${item.label.toLowerCase()}.`);
        }
      }
      const data = encode(fields, values);
      if (productMode) {
        if (information.some(block => block.type === 'image' && !block.src)) {
          showSection('Details');
          throw new Error('Choose or upload an image for each image block.');
        }
        data.information = information.map(block => {
          const { type, title } = block;
          if (type === 'text') return { type, title, text: block.text };
          if (type === 'image') return { type, title, src: block.src, alt: block.alt };
          return { type, title, src: block.src };
        });
      }
      if (draft) data.active = false;
      if (productMode && !productId && !customSlug.current) data.autoSlug = true;
      if (setUpVariants && (photoGroups.length || (!productId && data.active))) {
        try {
          if (!photoGroups.length) throw new Error('Add a variation before publishing this product.');
          const location = string(new FormData(event.currentTarget).get('photo-stock-location'));
          data.photoVariantSetup = readPhotoSetup(photoGroups, location);
        } catch (error) {
          showSection('Price and stock');
          throw error;
        }
      }
      const payload = JSON.stringify(data);
      if (attempt.current.payload !== payload) attempt.current = { payload, key: crypto.randomUUID() };
      setPending(true);
      await onSave(data, attempt.current.key);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'The update failed.');
    } finally {
      setPending(false);
    }
  }

  const close = () => { if (!pending && !uploading) onClose(); };
  const sections = productSections;
  const nextSection = sections[sections.indexOf(section) + 1];
  const guidedCreate = productMode && !initial && canSetUpVariants;

  const contents = <>
    <AdminPanelHeading id={heading} close={close} as={fullPage && productMode ? 'h1' : 'h2'}>{title}</AdminPanelHeading>
    {description && <p className="mb-3 text-sm text-neutral-700">{description}</p>}
    {productMode && <div ref={sectionTabs} className="mb-4 grid scroll-mt-24 grid-cols-1 gap-2 rounded-md bg-neutral-100 p-2 @min-[28rem]:grid-cols-3" role="group" aria-label="Product editor sections">
      {sections.map(item => <AdminButton key={item} aria-pressed={section === item} aria-controls={heading + '-' + item.replaceAll(' ', '-')}
        tone={section === item ? 'primary' : 'secondary'} className="w-full px-1.5! text-xs sm:text-sm" onClick={() => showSection(item)}>{item}</AdminButton>)}
    </div>}
    <form onSubmit={submit} onInvalidCapture={event => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const details = target.closest('details');
      if (details) details.open = true;
      const panel = target.closest<HTMLElement>('[data-product-section]');
      if (panel?.hidden && target.matches('input, select, textarea')) {
        event.preventDefault();
        const firstInvalid = event.currentTarget.querySelector<HTMLElement>('input:invalid, select:invalid, textarea:invalid');
        if (target !== firstInvalid) return;
        setFailure((target as HTMLInputElement).validationMessage);
        showSection(panel.dataset.productSection as ProductSection);
        requestAnimationFrame(() => target.focus());
      }
    }}>
      {productMode ? <div className="mb-4">
        <section id={heading + '-Details'} data-product-section="Details" hidden={section !== 'Details'} className="rounded-md border border-neutral-200 p-4" aria-label="Product details">
          <h3 className="mb-3 text-base font-bold">Product details</h3>
          <div className={formGridClass}>{fields.filter(item => basics.includes(item.key)).map(render)}</div>
          <ProductInformationEditor entries={information} onChange={setInformation} onBusy={setUploading} />
        </section>
        <section id={heading + '-Price-and-stock'} data-product-section="Price and stock" hidden={section !== 'Price and stock'} className={`${section === 'Price and stock' ? 'grid' : 'hidden'} gap-4 rounded-md border border-neutral-200 p-4`} aria-label="Price and stock">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h3 className="text-base font-bold">{setUpVariants ? 'Variation photos, sizes and stock' : 'Price and stock'}</h3>{productId && <p className="mt-1 text-sm text-neutral-600">Edit an existing variant or add photos for new variations.</p>}</div>
            {canSetUpVariants && productId && <div className="flex flex-wrap gap-2">
              <Link className={adminActionClass('secondary', 'small')} to="/admin/inventory">Adjust stock</Link>
              {isBoxer ? <AdminButton size="small" onClick={() => setEditingVariant({ productId: Number(productId), price: 49900, active: true })}>Add brand option</AdminButton> : <AdminButton size="small" disabled={!variants} onClick={() => setSetUpVariants(current => !current)}>
                {!setUpVariants && <Plus size={16} aria-hidden="true" />}
                {setUpVariants ? 'Cancel new variants' : 'Add variants'}
              </AdminButton>}
            </div>}
          </div>
          {productId && <ExistingVariants productId={productId} variants={sellableOptions?.filter(variant => variant.active)} error={variantError} onEdit={canSetUpVariants ? setEditingVariant : undefined} />}
          {setUpVariants && <PhotoVariantSetup groups={photoGroups} setGroups={setPhotoGroups} location={stockLocation} setLocation={setStockLocation} onBusy={setUploading} />}
          {isBoxer && <p className="text-sm text-neutral-600">Three pieces per box · ৳499. Inventory quantities count boxes.</p>}
        </section>
        <section id={heading + '-Storefront'} data-product-section="Storefront" hidden={section !== 'Storefront'} className="rounded-md border border-neutral-200 p-4" aria-label="Storefront settings">
          <h3 className="mb-3 text-base font-bold">Storefront settings</h3>
          <div className={formGridClass}>{fields.filter(item => ['active', 'featured'].includes(item.key)).map(render)}</div>
          {extras.length > 0 && <details className="mt-4 rounded-md border border-neutral-200 p-3">
            <summary className="cursor-pointer text-sm font-semibold">Advanced details</summary>
            <div className={`mt-3 ${formGridClass}`}>{extras.map(render)}</div>
          </details>}
        </section>
      </div> : variantPhoto ? <div className="mb-4 grid items-start gap-4 @min-[48rem]:grid-cols-[minmax(0,1fr)_16rem]">
        <div className={formGridClass}>{fields.filter(item => item !== variantPhoto).map(render)}</div>
        <div className="min-w-0 rounded-md border border-neutral-200 p-3">{render(variantPhoto)}</div>
      </div> : <div className={`mb-4 ${twoColumns ? "grid gap-x-3 gap-y-3 sm:grid-cols-2" : formGridClass}`}>{fields.map(render)}</div>}
      {failure && <ActionFeedback outcome="rejected" message={failure} onClose={() => setFailure('')} />}
      <div className="flex flex-wrap gap-2">
        {(!guidedCreate || !nextSection) && <AdminButton type="submit" tone="primary" disabled={pending || uploading}>{uploading ? 'Uploading photos…' : pending ? 'Saving…' : productMode ? 'Save product' : 'Save changes'}</AdminButton>}
        {productMode && !productId && canSetUpVariants && <AdminButton type="submit" value="draft" formNoValidate disabled={pending || uploading}>Save draft</AdminButton>}
        {productMode && nextSection && <AdminButton tone={guidedCreate ? 'primary' : 'secondary'} disabled={pending || uploading} onClick={() => showSection(nextSection)}>Continue</AdminButton>}
      </div>
    </form>
  </>;

  if (fullPage) return <>
    <section ref={workspace} tabIndex={-1} aria-labelledby={heading}
      className="@container scroll-mt-23 rounded-lg border border-neutral-200 bg-white p-4 outline-none sm:p-6 print:hidden">
      {contents}
    </section>
    {editingVariant && <Editor title={editingVariant.id ? `Edit ${string(editingVariant.sku)}` : 'Add brand option'} initial={editingVariant}
      description="This photo is shared by every size of this brand and colour."
      fields={(resources.variants.fields ?? []).filter(field => !isBoxer || !['productId', 'price'].includes(field.key))} onClose={() => { setEditingVariant(undefined); notify('cancelled', 'Variant edit cancelled.'); }}
      onSave={async (data, key) => {
        const id = editingVariant.id ? rowId(editingVariant) : '';
        const path = id ? `/admin/variants/${encodeURIComponent(id)}` : '/admin/variants';
        const result = await api<Row>(path, {
          method: id ? 'PATCH' : 'POST', body: JSON.stringify(isBoxer ? { ...data, productId: Number(productId), price: 49900 } : data), headers: { 'Idempotency-Key': key },
        });
        setVariants(previous => previous?.map(variant => rowId(variant) === rowId(result) ? result : variant));
        setEditingVariant(undefined);
        setVariantError('');
        setVariantVersion(version => version + 1);
        notify('success', 'Variant saved.');
      }} />}
  </>;

  return <dialog ref={popup} aria-labelledby={heading}
    className="interface-drawer interface-drawer--modal @container max-w-4xl"
    onCancel={(event) => {
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      close();
    }}>
    {contents}
  </dialog>;
}
