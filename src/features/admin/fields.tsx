import { estimatePhotoColour, galleryColour, type GalleryVariant } from './galleryColours';
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { readVariantSetup, VariantFields } from './VariantGenerator';
import { SelectControl } from '../../components/SelectControl';
import { api } from '../../lib/api';
import { resources, titleCase, type Field } from './config';
import { asRows, dataRows, encode, init, labelFor, rowId, string, type Row } from './model';
import { AdminButton, AdminNotice, AdminPanelHeading, controlClass, fieldLabelClass, formGridClass } from './ui';

const alignedField = `${fieldLabelClass} row-span-2 grid-rows-subgrid`;

export function AssetUpload({ onUpload, estimateColour = false }: { estimateColour?: boolean; onUpload: (src: string, filename: string, estimate?: string) => void }) {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  return <div className="min-w-0">
    <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-dashed border-neutral-400 bg-white px-3 py-2 text-sm font-semibold hover:bg-neutral-100 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-neutral-950">
      <ImagePlus size={16} aria-hidden="true" /><span>{pending ? 'Uploading…' : 'Upload image'}</span>
      <input className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-wait" type="file" accept="image/png,image/jpeg,image/webp" disabled={pending} onChange={async event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;
        setPending(true);
        setMessage('');
        try {
          const uploaded = await api<Row>('/admin/media', { method: 'POST', body: file, headers: { 'Content-Type': file.type, 'X-Filename': encodeURIComponent(file.name) } });
          onUpload(string(uploaded.src ?? uploaded.url), file.name, estimateColour ? await estimatePhotoColour(file) : undefined);
        } catch (error) {
          setMessage(error instanceof Error ? error.message : 'Upload failed.');
        } finally {
          setPending(false);
        }
      }} />
    </label>
    {message && <p className="mt-1 text-sm" role="alert">{message}</p>}
  </div>;
}

function MediaPicker({ id, options, value, onValue }: { id: string; options: Row[]; value: string; onValue: (src: string, filename: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const visible = options.filter(asset => string(asset.originalName).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <AdminButton id={id} className="justify-self-start" aria-haspopup="dialog" onClick={() => {
      setQuery('');
      dialog.current?.showModal();
    }}><ImagePlus size={16} aria-hidden="true" /> Choose from Media Library</AdminButton>
    <dialog ref={dialog} aria-labelledby={id + '-media-title'} className="m-auto max-h-[85dvh] w-[min(94vw,48rem)] overflow-auto rounded-lg border border-neutral-200 bg-white p-4 shadow-xl backdrop:bg-black/50 sm:p-5">
      <AdminPanelHeading id={id + '-media-title'} close={() => dialog.current?.close()}>Media Library</AdminPanelHeading>
      <input type="search" className={controlClass} aria-label="Search images" placeholder="Search images" value={query}
        onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
      {visible.length === 0 ? <p className="mt-4 text-sm text-neutral-700">{query ? 'No matching images.' : 'No images in the library yet.'}</p>
        : <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {visible.map(asset => {
            const src = string(asset.src);
            const name = string(asset.originalName) || 'Image';
            return <button key={rowId(asset)} type="button" aria-pressed={src === value}
              className="min-w-0 overflow-hidden rounded-md border border-neutral-300 bg-white text-left text-neutral-950 hover:border-neutral-950 aria-pressed:border-neutral-950 aria-pressed:ring-1 aria-pressed:ring-neutral-950"
              onClick={() => { onValue(src, name); dialog.current?.close(); }}>
              <img className="aspect-square w-full bg-neutral-50 object-contain" alt="" src={src} loading="lazy" />
              <span className="block wrap-anywhere px-2 py-1.5 text-xs">{name}{src === value && ' · Selected'}</span>
            </button>;
          })}
        </div>}
    </dialog>
  </>;
}

function FieldInput({ item, value, onValue, variants, onImage }: {
  item: Field; value: unknown; onValue: (v: unknown) => void;
  variants?: readonly GalleryVariant[];
  onImage?: (src: string, filename: string, estimate?: string) => void;
}) {
  const id = useId();
  const [options, setOptions] = useState<Row[]>([]);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    const definition = item.resource ? resources[item.resource] : item.kind === 'image' ? resources.media : undefined;
    if (!definition) return;
    const abort = new AbortController();
    api<unknown>(definition.path, { signal: abort.signal }).then(result => setOptions(dataRows(result))).catch(error => {
      if (!abort.signal.aborted && (item.kind !== 'image' || error.status !== 403)) setLookupError(error.message);
    });
    return () => abort.abort();
  }, [item.kind, item.resource]);

  if (item.kind === 'check') {
    return <label className="row-span-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
      <input className="size-5 shrink-0 accent-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2" type="checkbox" checked={Boolean(value)} onChange={event => onValue(event.target.checked)} />
      {item.label}
    </label>;
  }
  if (item.kind === 'array') {
    const rows = asRows(value);
    const fields = item.fields ?? [];
    return <fieldset className="col-span-full row-span-2 min-w-0 rounded-md border border-neutral-200 p-3">
      <legend className="px-1.5 font-semibold">{item.label}</legend>
      {rows.map((row, index) => {
        const setPhoto = (src: string, filename: string, estimate?: string) => {
          const colour = row.kind === 'packaging' ? undefined : galleryColour(filename, variants ?? [], estimate);
          onValue(rows.map((current, i) => i === index ? {
            ...current, src, ...(colour && !string(current.color) && !(Array.isArray(current.colors) && current.colors.some(Boolean)) ? { color: colour } : {}),
          } : current));
        };
        const render = (child: Field) => <FieldInput key={child.key} item={child} value={row[child.key]}
          variants={variants} onImage={item.key === 'images' && child.key === 'src' ? setPhoto : undefined}
          onValue={next => onValue(rows.map((current, i) => i === index ? { ...current, [child.key]: next } : current))} />;
        const matching = fields.filter(child => child.key === 'color' || child.key === 'colors');
        return <div className={`mb-3 ${formGridClass}`} key={index}>
        {fields.filter(child => item.key !== 'images' || !matching.includes(child)).map(render)}
        {item.key === 'images' && <details className="col-span-full row-span-2 rounded-md border border-neutral-200 p-3">
          <summary className="cursor-pointer text-sm font-semibold">Match photo to colours{string(row.color) && <span className="ml-2 font-normal text-neutral-600">{string(row.color)}</span>}</summary>
          <div className={`mt-3 ${formGridClass}`}>{matching.map(render)}</div>
        </details>}
        <AdminButton className="row-span-2" size="icon" aria-label={`Remove entry ${index + 1}`} onClick={() => onValue(rows.filter((_, i) => i !== index))}><Trash2 size={17} aria-hidden="true" /></AdminButton>
      </div>})}
      <AdminButton onClick={() => onValue([...rows, init(fields)])}><Plus size={15} aria-hidden="true" /> {item.key === 'images' ? 'Add gallery photo' : 'Add entry'}</AdminButton>
    </fieldset>;
  }
  const allowedValues = (Array.isArray(value) ? value : []).map(String);
  if (item.kind === 'textList') return <fieldset className="col-span-full row-span-2 grid min-w-0 gap-2">
    <legend className="mb-2 text-sm font-semibold">{item.label}</legend>
    {allowedValues.map((entry, index) => <div className="flex items-center gap-2" key={index}>
      <input className={controlClass} aria-label={`${item.label} ${index + 1}`} value={entry} maxLength={160}
        onChange={(event) => onValue(allowedValues.map((current, i) => i === index ? event.target.value : current))} />
      <AdminButton size="icon" aria-label={`Remove colour ${index + 1}`} onClick={() => onValue(allowedValues.filter((_, i) => i !== index))}><Trash2 size={16} /></AdminButton>
    </div>)}
    <AdminButton className="justify-self-start" onClick={() => onValue([...allowedValues, ''])}><Plus size={15} aria-hidden="true" /> Add colour</AdminButton>
  </fieldset>;
  if (item.kind === 'many') return <div className={`min-w-0 ${alignedField}`}>
    <span id={id}>{item.label}</span>
    <div><details className="group relative rounded-md border border-[#afafaf] bg-white" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }} onKeyDown={event => {
      if (event.key !== 'Escape' || !event.currentTarget.open) return;
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary')?.focus();
    }}>
      <summary className="flex h-[46px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium select-none [&::-webkit-details-marker]:hidden" aria-describedby={id}>
        {allowedValues.length ? `${allowedValues.length} selected` : 'Choose options'}<ChevronDown className="shrink-0 motion-safe:transition-transform group-open:rotate-180" size={16} aria-hidden="true" />
      </summary>
      <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-52 overflow-y-auto rounded-md border border-neutral-300 bg-white p-1 shadow-lg" aria-labelledby={id}>
        {options.map((option) => {
          const key = rowId(option);
          const checked = allowedValues.includes(key);
          return <li key={key}><label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-sm font-normal hover:bg-[#eeeeee]">
            <input type="checkbox" className="size-4 shrink-0 accent-neutral-900" checked={checked} onChange={() => onValue((checked ? allowedValues.filter((id) => id !== key) : [...allowedValues, key]).map(Number))} />
            <span className="wrap-anywhere">{labelFor(option)}</span>
          </label></li>;
        })}
        {options.length === 0 && <li className="px-2 py-3 text-sm font-normal text-neutral-600">No options available</li>}
      </ul>
    </details>
    {lookupError && <small className="font-normal text-neutral-700" role="alert">{lookupError}</small>}</div>
  </div>;
  const basic = { id, required: item.required, value: string(value) };
  const onChange = (event: { target: { value: string } }) => onValue(event.target.value);
  if (item.kind === 'color') return <div className={alignedField}>
    <label htmlFor={id}>{item.label}</label>
    <div className="flex min-w-0 items-center gap-2">
      <input id={id} type="color" className="h-12 w-12 shrink-0 cursor-pointer rounded border border-neutral-300 bg-white p-1"
        value={/^#[0-9a-f]{6}$/i.test(basic.value) ? basic.value : '#171717'} onChange={onChange} />
      <input className={controlClass} aria-label={item.label + ' hex'} placeholder="Automatic" value={basic.value} pattern="#[0-9a-fA-F]{6}" onChange={onChange} />
      {item.nullable && basic.value && <AdminButton size="small" onClick={() => onValue('')}>Reset</AdminButton>}
    </div>
  </div>;
  const inputType = item.kind === 'time' ? 'datetime-local' : item.kind === 'number' || item.kind === 'amount' ? 'number' : item.kind === 'password' || item.kind === 'email' || item.kind === 'url' ? item.kind : 'text';

  return <div className={`min-w-0 ${alignedField} ${item.kind === 'area' ? 'col-span-full' : ''}`}>
    {item.kind === 'image' ? <span>{item.label}</span> : <label htmlFor={id}>{item.label}</label>}
    <div className="min-w-0">{item.kind === 'area' ? <textarea className={controlClass} {...basic} onChange={onChange} rows={3} />
      : item.kind === 'select' ? <SelectControl className={controlClass} {...basic} onChange={onChange}><option value="">Select an option</option>{item.options?.map(option => <option value={option} key={option}>{titleCase(option)}</option>)}</SelectControl>
      : item.kind === 'lookup' ? <SelectControl className={controlClass} {...basic} onChange={onChange}><option value="">Select an option</option>{options.map(option => <option value={rowId(option)} key={rowId(option)}>{labelFor(option)}</option>)}</SelectControl>
      : item.key === 'color' && variants?.length ? <SelectControl className={controlClass} {...basic} onChange={onChange}>
        <option value="">Choose a variant colour</option>
        {[...new Set([...variants.map(variant => variant.colour), basic.value].filter(Boolean))].sort().map(colour =>
          <option value={colour} key={colour}>{colour}</option>)}
      </SelectControl>
      : item.kind === 'image' ? <div className="grid gap-2">
        {basic.value && <img className="max-h-40 w-full rounded-md bg-[#efefef] object-contain" src={basic.value} alt="" loading="lazy" />}
        <MediaPicker id={id} options={options} value={basic.value} onValue={onImage ?? onValue} />
        <AssetUpload onUpload={onImage ?? onValue} estimateColour={Boolean(onImage)} />
      </div> : <input className={controlClass} {...basic} type={inputType} autoComplete={item.kind === 'password' ? 'new-password' : undefined} minLength={item.key === 'password' ? 12 : undefined} aria-describedby={item.key === 'password' ? id + '-hint' : undefined} step={item.kind === 'amount' ? '.01' : undefined} onChange={onChange} />}
    {item.key === 'password' && <small id={id + '-hint'} className="mt-1 block font-normal text-neutral-600">Use at least 12 characters.</small>}
    {lookupError && <small className="font-normal text-neutral-700" role="alert">{lookupError}</small>}</div>
  </div>;
}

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

  const [setUpVariants, setSetUpVariants] = useState(false);
  const [values, setValues] = useState<Row>(() => init(fields, initial));
  const [galleryVariants, setGalleryVariants] = useState<GalleryVariant[]>([]);
  const productId = productMode && initial ? rowId(initial) : '';
  useEffect(() => {
    if (!productId) return;
    const abort = new AbortController();
    void api<unknown>('/admin/variants', { signal: abort.signal }).then(response => {
      if (abort.signal.aborted) return;
      setGalleryVariants(dataRows(response)
        .filter(variant => string(variant.productId) === productId && typeof variant.color === 'string')
        .map(variant => ({ colour: string(variant.color), sku: string(variant.sku) })));
    }).catch(() => { /* Manual colour matching remains available. */ });
    return () => abort.abort();
  }, [productId]);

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
    setFailure('');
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
      if (setUpVariants) data.variantSetup = readVariantSetup(event.currentTarget);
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

  const close = () => { if (!pending) onClose(); };

  const contents = <>
    <AdminPanelHeading id={heading} close={close}>{title}</AdminPanelHeading>
    {description && <p className="mb-3 text-sm text-neutral-700">{description}</p>}
    <form onSubmit={submit}>
      {productMode ? <div className="mb-4 grid gap-4">
        <section className="rounded-md border border-neutral-200 p-4" aria-label="Product details">
          <h3 className="mb-3 text-base font-bold">Product details</h3>
          <div className={formGridClass}>{fields.filter(item => basics.includes(item.key)).map(render)}</div>
        </section>
        {fields.filter(item => item.key === 'images').map(render)}
        {canSetUpVariants && <section className="grid gap-3 rounded-md border border-neutral-200 p-4" aria-label="Product variants">
          <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" className="size-4 accent-neutral-950" checked={setUpVariants}
              onChange={event => setSetUpVariants(event.target.checked)} /> Create variants when I save
          </label>
          {setUpVariants && <VariantFields images={values.images} />}
        </section>}
        <details className="rounded-md border border-neutral-200 p-4">
          <summary className="cursor-pointer font-semibold">More product settings</summary>
          <div className={`mt-3 ${formGridClass}`}>{extras.map(render)}</div>
        </details>
        {fields.filter(item => item.key === 'active').map(render)}
      </div> : <div className={`mb-4 ${twoColumns ? "grid gap-x-3 gap-y-3 sm:grid-cols-2" : formGridClass}`}>{fields.map(render)}</div>}
      {failure && <AdminNotice error>{failure}</AdminNotice>}
      <AdminButton type="submit" tone="primary" disabled={pending}>{pending ? 'Saving…' : productMode ? 'Save product' : 'Save changes'}</AdminButton>
    </form>
  </>;

  if (fullPage) return <section ref={workspace} tabIndex={-1} aria-labelledby={heading}
    className="scroll-mt-23 rounded-lg border border-neutral-200 bg-white p-4 outline-none sm:p-6 print:hidden">
    {contents}
  </section>;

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
