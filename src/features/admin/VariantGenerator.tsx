import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../../lib/api';
import { pickedColourName } from './galleryColours';
import { SwatchPicker } from './SwatchPicker';
import { SelectControl } from '../../components/SelectControl';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { asRows, dataRows, rowId, string, type Row } from './model';
import { AdminButton, AdminNotice, AdminPanel, adminActionClass, controlClass, fieldLabelClass } from './ui';

const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
const checkInput = 'size-4 shrink-0 accent-neutral-950';
const checkbox = 'flex min-h-11 items-center gap-2 rounded border border-neutral-200 px-3 text-sm';

function toggle<T>(values: T[], value: T) {
  return values.includes(value) ? values.filter(item => item !== value) : [...values, value];
}

export function readVariantSetup(form: HTMLFormElement) {
  const inputs = new FormData(form);
  const colours = inputs.getAll('variant-colour').map(String);
  const sizes = inputs.getAll('variant-size').map(String);
  const swatches = colours.flatMap(colour => {
    const value = inputs.get(`variant-swatch:${colour}`);
    const band = inputs.get(`variant-band:${colour}`);
    return value === null && band === null ? [] : [{
      colour,
      ...(typeof value === 'string' && { value: value || null }),
      ...(typeof band === 'string' && { band: band || null }),
    }];
  });
  if (!colours.length || !sizes.length) throw new Error('Select at least one colour and one size.');
  const price = Math.round(Number(inputs.get('variant-price')) * 100);
  const quantity = Number(inputs.get('variant-stock'));
  const locationId = String(inputs.get('variant-location') ?? '');
  const skuPrefix = String(inputs.get('variant-sku-prefix') ?? '').trim();
  if (quantity > 0 && !locationId) throw new Error('Choose an inventory location for the opening stock.');
  return { colours, sizes, swatches, packs: [{ packSize: 1, price, quantity }], locationId: locationId || undefined, skuPrefix: skuPrefix || undefined };
}

export function VariantFields({ images, variants = [], defaultAllSizes = false }: { images: unknown; variants?: Row[]; defaultAllSizes?: boolean }) {
  const gallery = asRows(images).filter(photo => photo.kind !== 'packaging');
  const photoColours = gallery.flatMap(photo => [string(photo.color), ...(Array.isArray(photo.colors) ? photo.colors.map(string) : [])]).filter(Boolean);
  const existingSwatches = new Map(variants.filter(variant => variant.color)
    .map(variant => [string(variant.color), { body: string(variant.swatchBody), band: string(variant.swatchBand) }]));
  const existingColours = [...existingSwatches.keys()];
  const [swatches, setSwatches] = useState(new Map<string, { body: string; band: string }>());
  const [custom, setCustom] = useState<string[]>([]);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [selectedExisting, setSelectedExisting] = useState<string[]>([]);
  const [newColour, setNewColour] = useState('');
  const [body, setBody] = useState('');
  const [band, setBand] = useState('');
  const [selectedSizes, setSelectedSizes] = useState<string[]>(defaultAllSizes ? sizes : []);
  const options = [...new Map([...photoColours, ...existingColours, ...custom].map(colour => [colour.toLowerCase(), colour])).values()];
  const [location, setLocation] = useState('');
  const locations = useResource<unknown>('/admin/locations');
  const activeLocations = dataRows(locations.data).filter(row => Boolean(row.active));
  const stockLocation = location || (activeLocations.length === 1 ? rowId(activeLocations[0]) : '');
  const alignedLabel = `${fieldLabelClass} row-span-2 grid-rows-subgrid`;

  const bodyName = pickedColourName(body);
  const bandName = pickedColourName(band);
  const autoName = bodyName && (bandName ? `${bodyName} with ${bandName} waistband` : bodyName);
  const canAdd = Boolean(newColour.trim() || autoName);
  const isAutomatic = (colour: string) => photoColours.some(photo => photo.toLowerCase() === colour.toLowerCase()) || custom.includes(colour);
  const isSelected = (colour: string) => isAutomatic(colour) ? !excluded.includes(colour) : selectedExisting.includes(colour);
  const count = options.filter(isSelected).length * selectedSizes.length;

  function addColour() {
    if (!canAdd) return;
    const customName = newColour.trim();
    let colour = customName || autoName;
    const existingName = (name: string) => options.find(option => option.toLowerCase() === name.toLowerCase());
    if (!customName) {
      let suffix = 2;
      for (let match = existingName(colour); match; match = existingName(colour)) {
        const saved = swatches.get(match) ?? existingSwatches.get(match);
        if ((!saved?.body || saved.body.toLowerCase() === body.toLowerCase()) &&
            (!saved?.band || saved.band.toLowerCase() === band.toLowerCase())) break;
        colour = `${autoName} ${suffix++}`;
      }
    }
    colour = existingName(colour) ?? colour;
    if (!options.includes(colour)) setCustom(current => [...current, colour]);
    setExcluded(current => current.filter(option => option !== colour));
    setSelectedExisting(current => current.includes(colour) ? current : [...current, colour]);
    if (body || band) setSwatches(current => {
      const previous = current.get(colour) ?? existingSwatches.get(colour);
      return new Map(current).set(colour, { body: body || previous?.body || '', band: band || previous?.band || '' });
    });
    setNewColour('');
    setBody('');
    setBand('');
  }

  return <div className="grid gap-4">
    <div className="grid gap-3 sm:grid-cols-2">
      <label className={alignedLabel}><span>Price per pair (BDT)</span>
        <input className={controlClass} name="variant-price" type="number" min="0" step="0.01" required />
      </label>
      <label className={alignedLabel}><span>Opening stock per variant</span>
        <input className={controlClass} name="variant-stock" type="number" min="0" max="10000" step="1" defaultValue="0" required />
      </label>
      {activeLocations.length === 1 ? <input type="hidden" name="variant-location" value={stockLocation} /> : <label className={alignedLabel}><span>Inventory location</span>
        <SelectControl className={controlClass} name="variant-location" value={stockLocation} onChange={event => setLocation(event.target.value)}>
          <option value="">Choose a stock location</option>
          {activeLocations.map(row => <option key={rowId(row)} value={rowId(row)}>{string(row.name)}</option>)}
        </SelectControl>
      </label>}
    </div>
    <details className="rounded-md border border-neutral-200 p-3" open={!defaultAllSizes || options.length === 0 || undefined}>
      <summary className="cursor-pointer text-sm font-semibold">Colours and sizes
        <span className="ml-2 font-normal text-neutral-600">{options.filter(isSelected).length} colours · {selectedSizes.length} sizes</span>
      </summary>
      <div className="mt-3 grid gap-4">
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-semibold">Colours</legend>
          {options.length > 0 && <div className="grid gap-2 sm:grid-cols-2">{options.map(colour => {
            const checked = isSelected(colour);
            const initial = existingSwatches.get(colour) ?? { body: '', band: '' };
            const swatch = swatches.get(colour) ?? initial;
            return <div className="min-w-0 rounded-md border border-neutral-200 p-2" key={colour}>
              <label className="flex min-h-8 items-center gap-2 text-sm wrap-anywhere">
                <input className={checkInput} type="checkbox" name="variant-colour" value={colour} checked={checked} onChange={() => {
                  if (isAutomatic(colour)) setExcluded(current => toggle(current, colour));
                  else setSelectedExisting(current => toggle(current, colour));
                }} />
                {colour}
              </label>
              {checked && <details className="mt-1">
                <summary className="cursor-pointer text-xs font-medium text-neutral-700">Swatches</summary>
                <div className="mt-2 grid gap-2">
                  <span className="text-xs font-semibold">Main colour</span>
                  <SwatchPicker label={`Main colour for ${colour}`} value={swatch.body}
                    onChange={value => setSwatches(current => new Map(current).set(colour, { ...swatch, body: value }))} />
                  <span className="text-xs font-semibold">Waistband colour</span>
                  <SwatchPicker label={`Waistband colour for ${colour}`} value={swatch.band}
                    onChange={value => setSwatches(current => new Map(current).set(colour, { ...swatch, band: value }))} />
                  {swatch.body !== initial.body && <input type="hidden" name={`variant-swatch:${colour}`} value={swatch.body} />}
                  {swatch.band !== initial.band && <input type="hidden" name={`variant-band:${colour}`} value={swatch.band} />}
                </div>
              </details>}
            </div>;
          })}</div>}
          <div className="grid gap-3 rounded-md border border-neutral-200 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <input className={`${controlClass} sm:max-w-80`} aria-label="New colour" placeholder={autoName || 'Colour name (optional with main colour)'} maxLength={160}
                value={newColour} onChange={event => setNewColour(event.target.value)}
                onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addColour(); } }} />
              <AdminButton onClick={addColour} disabled={!canAdd}>Add colour</AdminButton>
            </div>
            <details>
              <summary className="cursor-pointer text-sm font-medium">Pick main and waistband colours</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className={fieldLabelClass}>
                  <span>Main colour</span>
                  <SwatchPicker label="New main colour" value={body} onChange={setBody} />
                </div>
                <div className={fieldLabelClass}>
                  <span>Waistband colour</span>
                  <SwatchPicker label="New waistband colour" value={band} onChange={setBand} />
                </div>
              </div>
            </details>
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Sizes</legend>
          <div className="flex flex-wrap gap-2">{sizes.map(size => <label className={checkbox} key={size}>
            <input className={checkInput} type="checkbox" name="variant-size" value={size} checked={selectedSizes.includes(size)} onChange={() => setSelectedSizes(current => toggle(current, size))} />
            {size}
          </label>)}</div>
        </fieldset>
      </div>
    </details>
    <details>
      <summary className="cursor-pointer text-sm font-medium">Use a custom SKU prefix</summary>
      <label className={`${fieldLabelClass} mt-2 max-w-sm`}><span>SKU prefix <small className="font-normal">(optional)</small></span>
        <input className={controlClass} name="variant-sku-prefix" maxLength={60} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*" placeholder="Generated automatically" />
      </label>
    </details>
    <p className="text-sm text-neutral-600">{count} {count === 1 ? 'variant' : 'variants'} from the selected colours and sizes. SKUs are generated automatically.</p>
  </div>;
}

export function ExistingVariants({ productId, variants, error, onEdit }: { productId: string; variants?: Row[]; error: string; onEdit?: (variant: Row) => void }) {
  const byColour = new Map<string, Row[]>();
  for (const variant of variants ?? []) {
    const colour = string(variant.color);
    const matches = byColour.get(colour);
    if (matches) matches.push(variant);
    else byColour.set(colour, [variant]);
  }
  return <div className="grid gap-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      {error ? <p className="text-sm text-neutral-700" role="alert">Could not load variants. {error}</p>
        : <p className="text-sm text-neutral-700">{!variants ? 'Loading variants…' : variants.length
          ? `${variants.length} ${variants.length === 1 ? 'variant' : 'variants'} across ${byColour.size} ${byColour.size === 1 ? 'colour' : 'colours'}`
          : 'This product has no variants yet.'}</p>}
      <Link className={adminActionClass('secondary', 'small')} to={`/admin/variants?product=${encodeURIComponent(productId)}`}>Manage variants</Link>
    </div>
    {byColour.size > 0 && <ul className="divide-y divide-neutral-200 rounded-md border border-neutral-200">
      {[...byColour].sort(([a], [b]) => a.localeCompare(b)).map(([colour, rows]) => <li key={colour}>
        <details className="px-3 py-2">
          <summary className="cursor-pointer text-sm font-semibold wrap-anywhere">
            {colour} <span className="ml-1 font-normal text-neutral-600">{[...new Set(rows.map(row => string(row.size)))].join(', ')}</span>
          </summary>
          <ul className="mt-2 grid gap-1.5 text-sm">
            {rows.map(row => <li className="flex flex-wrap items-center gap-x-3 gap-y-1 wrap-anywhere" key={rowId(row)}>
              <strong>{string(row.size)}</strong><span>{string(row.sku)}</span><span>{money(Number(row.price))}</span>
              {!row.active && <span className="text-neutral-600">Inactive</span>}
              {onEdit && <AdminButton size="small" aria-label={`Edit ${string(row.sku)}`} onClick={() => onEdit(row)}>Edit</AdminButton>}
            </li>)}
          </ul>
        </details>
      </li>)}
    </ul>}
  </div>;
}

export function VariantGenerator({ product, variants, onCreated }: {
  product: Row; variants: Row[]; onCreated: (created: number, skipped: number) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError('');
    try {
      const setup = readVariantSetup(event.currentTarget);
      setPending(true);
      const result = await api<{ created: number; skipped: number }>(`/admin/products/${rowId(product)}/variants/generate`, jsonBody('POST', setup));
      onCreated(result.created, result.skipped);
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setPending(false);
    }
  }

  return <AdminPanel className="mb-4">
    <details open={variants.length === 0 || undefined}>
      <summary className="cursor-pointer text-base font-bold">Generate variants</summary>
      <form className="mt-4 grid gap-4" onSubmit={generate}>
        <VariantFields images={product.images} variants={variants} />
        {error && <AdminNotice error>{error}</AdminNotice>}
        <AdminButton type="submit" tone="primary" className="justify-self-start" disabled={pending}>
          {pending ? 'Generating…' : 'Generate variants'}
        </AdminButton>
      </form>
    </details>
  </AdminPanel>;
}
