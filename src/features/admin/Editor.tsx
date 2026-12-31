import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { SelectControl } from '../../components/SelectControl';
import { api } from '../../lib/api';
import { useResource } from '../storefront/model';
import { resources, type Field } from './config';
import { FieldInput } from './fields';
import { SwatchPicker } from './SwatchPicker';
import { galleryColour, pickedColourName } from './galleryColours';
import { AssetUpload, MediaPicker } from './media';
import { asRows, dataRows, encode, init, rowId, string, type Row } from './model';
import { ExistingVariants, readVariantSetup, VariantFields } from './VariantGenerator';
import { AdminButton, AdminNotice, AdminPanelHeading, adminActionClass, controlClass, formGridClass } from './ui';

const productSections = ['Details', 'Photos', 'Price and stock', 'Storefront'] as const;
type ProductSection = typeof productSections[number];

export function Editor({ title, fields, initial, onSave, onClose, description, productMode = false, fullPage = false, twoColumns = false, canSetUpVariants = false }: {
  title: string;
  fields: Field[];
  initial?: Row;
  description?: string;
  productMode?: boolean;
  fullPage?: boolean;
  twoColumns?: boolean;
  canSetUpVariants?: boolean;
  onSave: (data: Row, key: string) => Promise<void>;
  onClose: () => void;
}) {
  const heading = useId();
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
  const [uploading, setUploading] = useState(false);
  const [values, setValues] = useState<Row>(() => init(fields, initial));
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
  const galleryVariants = (sellableOptions ?? []).map(variant => ({ colour: string(variant.color), sku: string(variant.sku) }));

  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const attempt = useRef({ payload: '', key: '' });
  const customSlug = useRef(Boolean(initial?.slug));
  const fallbackSlug = useId().replace(/[^a-z0-9]/gi, '').toLowerCase();

  function update(item: Field, value: unknown) {
    if (item.key === 'slug') customSlug.current = Boolean(value);
    setValues(current => {
      const next = { ...current, [item.key]: value };
      if (productMode && item.key === 'name' && !customSlug.current) {
        const generated = string(value).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
          .replace(/[^a-z0-9]+/g, '-').slice(0, 100).replace(/^-|-$/g, '');
        next.slug = generated || (string(value).trim() ? `product-${fallbackSlug}-${Date.now().toString(36)}` : '');
      }
      return next;
    });
  }

  const render = (item: Field) => <FieldInput key={item.key} item={item} value={values[item.key]} variants={galleryVariants} onValue={value => update(item, value)} />;
  const basics = ['name', 'categoryId', 'productType'];
  const contentFields = ['description', 'highlights', 'fabric', 'fitNotes', 'care', 'sizeGuide'];
  const extras = fields.filter(item => !basics.includes(item.key) && !contentFields.includes(item.key) && !['images', 'active', 'featured', 'collectionIds'].includes(item.key));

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
      const submitted = productMode ? {
        ...values,
        images: asRows(values.images).map((image, index) => ({ ...image, alt: string(image.alt).trim() || `${string(values.name).slice(0, 140)} photo ${index + 1}` })),
      } : values;
      const data = encode(fields, submitted);
      if (productMode) {
        for (const key of contentFields) {
          if (fields.some(item => item.key === key)) data[key] = string(values[key]).trim();
        }
      }
      if (draft) data.active = false;
      else if (setUpVariants) {
        let setup: ReturnType<typeof readVariantSetup>;
        try {
          setup = readVariantSetup(event.currentTarget);
        } catch (error) {
          showSection('Price and stock');
          throw error;
        }
        const photoSwatches = new Map(asRows(values.images).filter(image => image.kind !== 'packaging' && image.swatchBody)
          .map(image => [string(image.color), string(image.swatchBody)]));
        const variantsByColour = new Map(setup.swatches.map(swatch => [swatch.colour, swatch]));
        data.variantSetup = {
          ...setup,
          swatches: setup.colours.flatMap(colour => {
            const swatch = variantsByColour.get(colour);
            const photoValue = photoSwatches.get(colour);
            if (swatch) return [photoValue && swatch.value === undefined ? { ...swatch, value: photoValue } : swatch];
            return photoValue ? [{ colour, value: photoValue }] : [];
          }),
        };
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
  const images = asRows(values.images);
  const [photoIndex, setPhotoIndex] = useState(0);
  const selectedPhoto = images[photoIndex];
  const variantColours = [...new Set(galleryVariants.map(variant => variant.colour).filter(Boolean))];

  function assignPhotoColour(index: number, color: string, keepSwatch = false) {
    setValues(current => ({ ...current, images: asRows(current.images).map((image, position) => position === index ? { ...image, color, swatchBody: keepSwatch ? image.swatchBody : undefined } : image) }));
  }
  function pickPhotoSwatch(index: number, swatchBody: string) {
    const name = pickedColourName(swatchBody);
    if (!name) return;
    setValues(current => {
      const photos = asRows(current.images);
      const matching = photos.find((photo, position) => position !== index && photo.swatchBody === swatchBody && string(photo.color));
      let colour = matching ? string(matching.color) : name;
      if (!matching) {
        const used = new Set(photos.filter((_, position) => position !== index).map(photo => string(photo.color).toLowerCase()));
        for (let suffix = 2; used.has(colour.toLowerCase()); suffix++) colour = `${name} ${suffix}`;
      }
      return { ...current, images: photos.map((photo, position) => position === index ? { ...photo, color: colour, swatchBody } : photo) };
    });
  }

  const gallery = fields.find(item => item.key === 'images');
  const library = useResource<unknown>(productMode && gallery ? resources.media.path : undefined);

  function updatePhotos(change: (photos: Row[]) => Row[]) {
    setValues(current => ({ ...current, images: change(asRows(current.images)) }));
  }

  function appendPhoto(src: string, filename: string, estimate?: string) {
    const color = galleryColour(filename, galleryVariants, estimate);
    setValues(current => ({
      ...current,
      images: [...asRows(current.images), { src, kind: 'product', ...(color && { color }) }],
    }));
  }

  const sections = productSections.filter(item => item !== 'Photos' || gallery);
  const nextSection = sections[sections.indexOf(section) + 1];

  const contents = <>
    <AdminPanelHeading id={heading} close={close} as={fullPage && productMode ? 'h1' : 'h2'}>{title}</AdminPanelHeading>
    {description && <p className="mb-3 text-sm text-neutral-700">{description}</p>}
    {productMode && <div ref={sectionTabs} className="mb-4 grid scroll-mt-24 grid-cols-2 gap-2 rounded-md bg-neutral-100 p-2 @min-[36rem]:grid-cols-4" role="group" aria-label="Product editor sections">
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
          <div className="mt-5 grid gap-3 border-t border-neutral-200 pt-4">
            <h3 className="text-base font-bold">Product page content</h3>
            {fields.filter(item => contentFields.includes(item.key)).map(render)}
          </div>
        </section>
        {gallery && <section id={heading + '-Photos'} data-product-section="Photos" hidden={section !== 'Photos'} className={`${section === 'Photos' ? 'grid' : 'hidden'} gap-3 rounded-md border border-neutral-200 p-4`} aria-label="Product photos">
          <div>
            <h3 className="text-base font-bold">Product photos</h3>
            <p className="mt-1 text-sm text-neutral-600">Choose a cover and link each photo to the colour shoppers will select. Add sizes, prices and stock under Price and stock.</p>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <AssetUpload multiple estimateColour onUpload={appendPhoto} onBusy={setUploading} />
            <MediaPicker id={heading + '-library'} options={dataRows(library.data)} value="" onValue={appendPhoto} />
          </div>
          {library.error && <p className="text-sm text-neutral-600" role="status">{library.error}</p>}
          {images.length > 0 && <ul className="flex gap-2 overflow-x-auto pb-2" aria-label="Product photo selection">
            {images.map((image, index) => <li key={`${string(image.src)}-${index}`} className="w-20 shrink-0 sm:w-24">
              <button type="button" aria-pressed={index === photoIndex} onClick={() => setPhotoIndex(index)}
                className="grid w-full gap-1 overflow-hidden rounded-md border border-neutral-200 bg-white p-1 text-xs hover:border-neutral-500 aria-pressed:border-neutral-950 aria-pressed:ring-1 aria-pressed:ring-neutral-950">
                <span className="grid aspect-square w-full place-items-center overflow-hidden rounded-sm bg-neutral-50">
                  {image.src ? <img src={string(image.src)} alt="" loading="lazy" className="size-full object-contain" /> : 'No photo'}
                </span>
                <span>{index === 0 ? 'Cover photo' : `Photo ${index + 1}`}</span>
              </button>
            </li>)}
          </ul>}
          {selectedPhoto && <div className="grid items-start gap-3 rounded-md border border-neutral-200 p-3 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]" aria-label="Selected photo">
            {selectedPhoto.src ? <img src={string(selectedPhoto.src)} alt="" className="aspect-square w-full max-w-40 rounded bg-neutral-50 object-contain" /> : null}
            <div className="grid min-w-0 gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold">{photoIndex === 0 ? 'Cover photo' : `Photo ${photoIndex + 1}`}</h4>
                <div className="flex flex-wrap items-center gap-1">
                  {photoIndex > 0 && <AdminButton size="small" disabled={uploading} onClick={() => {
                    updatePhotos(photos => [photos[photoIndex], ...photos.filter((_, position) => position !== photoIndex)]);
                    setPhotoIndex(0);
                  }}>Set as cover</AdminButton>}
                  <AdminButton size="icon" aria-label={`Remove photo ${photoIndex + 1}`} disabled={uploading} onClick={() => {
                    updatePhotos(photos => photos.filter((_, position) => position !== photoIndex));
                    setPhotoIndex(Math.max(0, Math.min(photoIndex, images.length - 2)));
                  }}><Trash2 size={16} aria-hidden="true" /></AdminButton>
                </div>
              </div>
              {selectedPhoto.kind !== 'packaging' && <div className="grid min-w-0 gap-1.5 text-sm font-semibold">
                <label htmlFor={`${heading}-photo-colour`}>Variant colour</label>
                {setUpVariants && <SwatchPicker label={`Pick colour for photo ${photoIndex + 1}`}
                  value={string(selectedPhoto.swatchBody)} onChange={colour => pickPhotoSwatch(photoIndex, colour)} resettable={false} />}
                {variantColours.length > 0
                  ? <SelectControl id={`${heading}-photo-colour`} className={controlClass} value={string(selectedPhoto.color)} disabled={uploading}
                    onChange={event => assignPhotoColour(photoIndex, event.currentTarget.value)}>
                    <option value="">No individual colour</option>
                    {variantColours.map(colour => <option key={colour} value={colour}>{colour}</option>)}
                    {selectedPhoto.color && !variantColours.includes(string(selectedPhoto.color))
                      ? <option value={string(selectedPhoto.color)}>{string(selectedPhoto.color)} (saved)</option> : null}
                  </SelectControl>
                  : <input id={`${heading}-photo-colour`} className={controlClass} value={string(selectedPhoto.color)} maxLength={160} disabled={uploading}
                    onChange={event => assignPhotoColour(photoIndex, event.currentTarget.value, true)} placeholder="Enter a colour name" />}
              </div>}
              <details key={photoIndex}>
                <summary className="cursor-pointer text-sm font-semibold">Photo details</summary>
                <div className="mt-3 grid gap-3">
                  {gallery.fields?.filter(field => ['alt', 'kind', ...(isBoxer ? ['brand'] : [])].includes(field.key)).map(field =>
                    <FieldInput key={field.key} item={field} value={selectedPhoto[field.key]} onValue={value => updatePhotos(photos =>
                      photos.map((photo, position) => position === photoIndex ? { ...photo, [field.key]: value } : photo))} />)}
                </div>
              </details>
            </div>
          </div>}
        </section>}
        <section id={heading + '-Price-and-stock'} data-product-section="Price and stock" hidden={section !== 'Price and stock'} className={`${section === 'Price and stock' ? 'grid' : 'hidden'} gap-4 rounded-md border border-neutral-200 p-4`} aria-label="Price and stock">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold">Price and stock</h3>
            {canSetUpVariants && productId && <div className="flex flex-wrap gap-2">
              <Link className={adminActionClass('secondary', 'small')} to="/admin/inventory">Adjust stock</Link>
              {isBoxer ? <AdminButton size="small" onClick={() => setEditingVariant({ productId: Number(productId), price: 49900, active: true })}>Add brand option</AdminButton> : <AdminButton size="small" disabled={!variants} onClick={() => setSetUpVariants(current => !current)}>
                {!setUpVariants && <Plus size={16} aria-hidden="true" />}
                {setUpVariants ? 'Cancel new variants' : 'Add variants'}
              </AdminButton>}
            </div>}
          </div>
          {productId && <ExistingVariants productId={productId} variants={sellableOptions} error={variantError} onEdit={canSetUpVariants ? setEditingVariant : undefined} />}
          {setUpVariants && <VariantFields images={values.images} variants={sellableOptions} />}
          {isBoxer && <p className="text-sm text-neutral-600">Three pieces per box · ৳499. Inventory quantities count boxes.</p>}
        </section>
        <section id={heading + '-Storefront'} data-product-section="Storefront" hidden={section !== 'Storefront'} className="rounded-md border border-neutral-200 p-4" aria-label="Storefront settings">
          <h3 className="mb-3 text-base font-bold">Storefront settings</h3>
          <div className={formGridClass}>{fields.filter(item => ['active', 'featured', 'collectionIds'].includes(item.key)).map(render)}</div>
          {extras.length > 0 && <details className="mt-4 rounded-md border border-neutral-200 p-3">
            <summary className="cursor-pointer text-sm font-semibold">Advanced details</summary>
            <div className={`mt-3 ${formGridClass}`}>{extras.map(render)}</div>
          </details>}
        </section>
      </div> : <div className={`mb-4 ${twoColumns ? "grid gap-x-3 gap-y-3 sm:grid-cols-2" : formGridClass}`}>{fields.map(render)}</div>}
      {failure && <AdminNotice error>{failure}</AdminNotice>}
      <div className="flex flex-wrap gap-2">
        <AdminButton type="submit" tone="primary" disabled={pending || uploading}>{uploading ? 'Uploading photos…' : pending ? 'Saving…' : productMode ? 'Save product' : 'Save changes'}</AdminButton>
        {productMode && !productId && canSetUpVariants && <AdminButton type="submit" value="draft" formNoValidate disabled={pending || uploading}>Save draft</AdminButton>}
        {productMode && nextSection && <AdminButton disabled={pending} onClick={() => showSection(nextSection)}>Continue</AdminButton>}
      </div>
    </form>
  </>;

  if (fullPage) return <>
    <section ref={workspace} tabIndex={-1} aria-labelledby={heading}
      className="@container scroll-mt-23 rounded-lg border border-neutral-200 bg-white p-4 outline-none sm:p-6 print:hidden">
      {contents}
    </section>
    {editingVariant && <Editor title={editingVariant.id ? `Edit ${string(editingVariant.sku)}` : 'Add brand option'} initial={editingVariant}
      fields={(resources.variants.fields ?? []).filter(field => !isBoxer || !['productId', 'price'].includes(field.key))} onClose={() => setEditingVariant(undefined)}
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
      }} />}
  </>;

  return <dialog ref={popup} aria-labelledby={heading}
    className="interface-drawer interface-drawer--modal max-w-4xl"
    onCancel={(event) => {
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      close();
    }}>
    {contents}
  </dialog>;
}
