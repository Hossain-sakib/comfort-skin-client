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
  const singleVariants = variants?.filter(variant => Number(variant.packSize) === 1);
  const galleryVariants = (singleVariants ?? []).map(variant => ({ colour: string(variant.color), sku: string(variant.sku) }));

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
  const basics = ['name', 'categoryId', 'description'];
  const extras = fields.filter(item => !basics.includes(item.key) && item.key !== 'images' && item.key !== 'active');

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
        for (const key of ['boxSizes', 'description', 'fabric', 'care', 'sizeGuide']) {
          if (fields.some(item => item.key === key)) data[key] = string(values[key]).trim();
        }
      }
      if (draft) data.active = false;
      else if (setUpVariants) {
        const setup = readVariantSetup(event.currentTarget);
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

  const contents = <>
    <AdminPanelHeading id={heading} close={close} as={fullPage && productMode ? 'h1' : 'h2'}>{title}</AdminPanelHeading>
    {description && <p className="mb-3 text-sm text-neutral-700">{description}</p>}
    <form onSubmit={submit} onInvalidCapture={event => {
      const details = event.target instanceof HTMLElement && event.target.closest('details');
      if (details) details.open = true;
    }}>
      {productMode ? <div className="mb-4 grid gap-4">
        <section className="rounded-md border border-neutral-200 p-4" aria-label="Product details">
          <h3 className="mb-3 text-base font-bold">Product details</h3>
          <div className={formGridClass}>{fields.filter(item => basics.includes(item.key)).map(render)}</div>
        </section>
        {gallery && <section className="grid gap-3 rounded-md border border-neutral-200 p-4" aria-label="Product photos">
          <div>
            <h3 className="text-base font-bold">Product photos</h3>
            <p className="mt-1 text-sm text-neutral-600">Choose a cover and link photos to the colours shoppers can select.</p>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <AssetUpload multiple estimateColour onUpload={appendPhoto} onBusy={setUploading} />
            <MediaPicker id={heading + '-library'} options={dataRows(library.data)} value="" onValue={appendPhoto} />
          </div>
          {library.error && <p className="text-sm text-neutral-600" role="status">{library.error}</p>}
          {images.length > 0 && <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3">
            {images.map((image, index) => <li key={`${string(image.src)}-${index}`} className="min-w-0 overflow-hidden rounded-md border border-neutral-200">
              {image.src ? <img src={string(image.src)} alt="" className="aspect-square w-full bg-neutral-50 object-contain" />
                : <span className="grid aspect-square place-items-center bg-neutral-50 text-xs">No photo</span>}
              <div className="flex flex-wrap items-center justify-between gap-1 px-3 pt-2">
                <span className="text-xs font-semibold">{index === 0 ? 'Cover photo' : `Photo ${index + 1}`}</span>
                <div className="flex items-center gap-1">
                  {index > 0 && <AdminButton size="small" disabled={uploading} onClick={() => updatePhotos(photos =>
                    [photos[index], ...photos.filter((_, position) => position !== index)])}>Set as cover</AdminButton>}
                  <AdminButton size="icon" aria-label={`Remove photo ${index + 1}`} disabled={uploading}
                    onClick={() => updatePhotos(photos => photos.filter((_, position) => position !== index))}><Trash2 size={16} aria-hidden="true" /></AdminButton>
                </div>
              </div>
              {image.kind !== 'packaging' && <div className="grid min-w-0 gap-1.5 p-3 pt-2 text-sm font-semibold">
                <label htmlFor={`${heading}-photo-colour-${index}`}>Variant colour</label>
                {setUpVariants && <SwatchPicker label={`Pick colour for photo ${index + 1}`}
                  value={string(image.swatchBody)} onChange={colour => pickPhotoSwatch(index, colour)} resettable={false} />}
                {variantColours.length > 0
                  ? <SelectControl id={`${heading}-photo-colour-${index}`} className={controlClass} value={string(image.color)} disabled={uploading}
                    onChange={event => assignPhotoColour(index, event.currentTarget.value)}>
                    <option value="">No individual colour</option>
                    {variantColours.map(colour => <option key={colour} value={colour}>{colour}</option>)}
                    {image.color && !variantColours.includes(string(image.color))
                      ? <option value={string(image.color)}>{string(image.color)} (saved)</option> : null}
                  </SelectControl>
                  : <input id={`${heading}-photo-colour-${index}`} className={controlClass} value={string(image.color)} maxLength={160} disabled={uploading}
                    onChange={event => assignPhotoColour(index, event.currentTarget.value, true)} placeholder="Enter a colour name" />}

              </div>}
              <details className="px-3 pb-3">
                <summary className="cursor-pointer text-xs font-semibold">Photo settings</summary>
                <div className="mt-2 grid gap-2">
                  {gallery.fields?.filter(field => ['alt', 'kind'].includes(field.key)).map(field =>
                    <FieldInput key={field.key} item={field} value={image[field.key]} onValue={value => updatePhotos(photos =>
                      photos.map((photo, position) => position === index ? { ...photo, [field.key]: value } : photo))} />)}
                </div>
              </details>
            </li>)}
          </ul>}
        </section>}
        {(canSetUpVariants || productId) && <section className="grid gap-3 rounded-md border border-neutral-200 p-4" aria-label="Product variants">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold">Price and stock</h3>
            {canSetUpVariants && productId && <div className="flex flex-wrap gap-2">
              <Link className={adminActionClass('secondary', 'small')} to="/admin/inventory">Adjust stock</Link>
              <AdminButton size="small" disabled={!variants} onClick={() => setSetUpVariants(current => !current)}>
                {!setUpVariants && <Plus size={16} aria-hidden="true" />}
                {setUpVariants ? 'Cancel new variants' : 'Add variants'}
              </AdminButton>
            </div>}
          </div>
          {productId && <ExistingVariants productId={productId} variants={singleVariants} error={variantError} onEdit={canSetUpVariants ? setEditingVariant : undefined} />}
          {setUpVariants && <VariantFields images={values.images} variants={singleVariants} />}
        </section>}
        <details className="rounded-md border border-neutral-200 p-4">
          <summary className="cursor-pointer font-semibold">Packaging and other settings</summary>
          <div className={`mt-3 ${formGridClass}`}>{extras.map(render)}</div>
        </details>
      </div> : <div className={`mb-4 ${twoColumns ? "grid gap-x-3 gap-y-3 sm:grid-cols-2" : formGridClass}`}>{fields.map(render)}</div>}
      {failure && <AdminNotice error>{failure}</AdminNotice>}
      {productMode && <div className="mb-2">{fields.filter(item => item.key === 'active').map(render)}</div>}
      <div className="flex flex-wrap gap-2">
        <AdminButton type="submit" tone="primary" disabled={pending || uploading}>{uploading ? 'Uploading photos…' : pending ? 'Saving…' : productMode ? 'Save product' : 'Save changes'}</AdminButton>
        {productMode && !productId && canSetUpVariants && <AdminButton type="submit" value="draft" formNoValidate disabled={pending || uploading}>Save draft</AdminButton>}
      </div>
    </form>
  </>;

  if (fullPage) return <>
    <section ref={workspace} tabIndex={-1} aria-labelledby={heading}
      className="scroll-mt-23 rounded-lg border border-neutral-200 bg-white p-4 outline-none sm:p-6 print:hidden">
      {contents}
    </section>
    {editingVariant && <Editor title={`Edit ${string(editingVariant.sku)}`} initial={editingVariant}
      fields={resources.variants.fields ?? []} onClose={() => setEditingVariant(undefined)}
      onSave={async (data, key) => {
        const result = await api<Row>(`/admin/variants/${encodeURIComponent(rowId(editingVariant))}`, {
          method: 'PATCH', body: JSON.stringify(data), headers: { 'Idempotency-Key': key },
        });
        setVariants(previous => previous?.map(variant => rowId(variant) === rowId(result) ? result : variant));
        setEditingVariant(undefined);
        setVariantError('');
        setVariantVersion(version => version + 1);
      }} />}
  </>;

  return <dialog ref={popup} aria-labelledby={heading}
    className="m-auto max-h-[90dvh] w-[min(94vw,56rem)] overflow-auto rounded-lg border border-neutral-200 bg-white p-4 shadow-xl backdrop:bg-black/50 sm:p-6 print:hidden"
    onCancel={(event) => {
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      close();
    }}>
    {contents}
  </dialog>;
}
