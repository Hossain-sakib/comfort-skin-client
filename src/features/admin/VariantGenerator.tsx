import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../../lib/api';
import { pickedColourName } from './galleryColours';
import { SwatchPicker } from './SwatchPicker';
import { SelectControl } from '../../components/SelectControl';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { asRows, dataRows, rowId, string, type Row } from './model';
import { AdminButton, AdminNotice, AdminPanel, adminActionClass, controlClass, fieldLabelClass } from './ui';

const clothingSizes = ['S', 'M', 'L', 'XL', 'XXL'];
const checkInput = 'size-4 shrink-0 accent-neutral-950';
const checkbox = 'flex min-h-11 items-center gap-2 rounded border border-neutral-200 px-3 text-sm';

function toggle<T>(values: T[], value: T) {
  return values.includes(value) ? values.filter(item => item !== value) : [...values, value];
}

function stockFieldName(colour: string, size: string) {
  return `variant-stock:${JSON.stringify([colour, size])}`;
}

export function readVariantSetup(form: HTMLFormElement) {
  const inputs = new FormData(form);
  if (inputs.has('unnamed-variant-colour')) throw new Error('Pick a colour or enter a colour name for every option.');
  const colours = [...new Set(inputs.getAll('variant-colour').map(String))];
  const sizes = inputs.getAll('variant-size').map(String);
  const swatches = colours.flatMap(colour => {
    const value = inputs.getAll(`variant-swatch:${colour}`).at(-1);
    const band = inputs.getAll(`variant-band:${colour}`).at(-1);
    return value === undefined && band === undefined ? [] : [{
      colour,
      ...(typeof value === 'string' && { value: value || null }),
      ...(typeof band === 'string' && { band: band || null }),
    }];
  });
  if (!colours.length || !sizes.length) throw new Error('Select at least one colour and one size.');
  const price = Math.round(Number(inputs.get('variant-price')) * 100);
  const quantity = Number(inputs.get('variant-stock'));
  const openingStock = colours.flatMap(colour => sizes.flatMap(size => {
    const amount = inputs.get(stockFieldName(colour, size));
    return typeof amount === 'string' && amount !== '' ? [{ colour, size, quantity: Number(amount) }] : [];
  }));
  const locationId = String(inputs.get('variant-location') ?? '');
  const skuPrefix = String(inputs.get('variant-sku-prefix') ?? '').trim();
  if ((quantity > 0 || openingStock.some(entry => entry.quantity > 0)) && !locationId) throw new Error('Choose an inventory location for the opening stock.');
  return { colours, sizes, swatches, openingStock, packs: [{ packSize: 1, price, quantity }], locationId: locationId || undefined, skuPrefix: skuPrefix || undefined };
}

export function VariantFields({ images, variants = [], defaultAllSizes = false }: { images: unknown; variants?: Row[]; defaultAllSizes?: boolean }) {
  const gallery = asRows(images).filter(photo => photo.kind !== 'packaging');
  const photoColours = gallery.flatMap(photo => [string(photo.color), ...(Array.isArray(photo.colors) ? photo.colors.map(string) : [])]).filter(Boolean);
  const existingSwatches = new Map(variants.filter(variant => variant.color)
    .map(variant => [string(variant.color), { body: string(variant.swatchBody), band: string(variant.swatchBand) }]));
  const existingColours = [...existingSwatches.keys()];
  const [swatches, setSwatches] = useState(new Map<string, { body: string; band: string }>());
  const nextColourId = useRef(0);
  const [drafts, setDrafts] = useState<{ id: number; name: string; body: string; band: string }[]>([]);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [selectedExisting, setSelectedExisting] = useState<string[]>([]);
  const [clothingSelection, setClothingSelection] = useState<string[]>(defaultAllSizes ? clothingSizes : []);
  const [customSizes, setCustomSizes] = useState('');
  const [singleOption, setSingleOption] = useState(false);
  const [singleColour, setSingleColour] = useState('');
  const addedSizes = [...new Map(customSizes.split(',').map(size => size.trim()).filter(Boolean)
    .filter(size => !clothingSelection.some(value => value.toLowerCase() === size.toLowerCase()))
    .map(size => [size.toLowerCase(), size])).values()];
  const selectedSizes = singleOption ? ['One size'] : [...clothingSelection, ...addedSizes];
  const options = [...new Map([...photoColours, ...existingColours].map(colour => [colour.toLowerCase(), colour])).values()];
  const [location, setLocation] = useState('');
  const locations = useResource<unknown>('/admin/locations');
  const activeLocations = dataRows(locations.data).filter(row => Boolean(row.active));
  const stockLocation = location || (activeLocations.length === 1 ? rowId(activeLocations[0]) : '');
  const alignedLabel = `${fieldLabelClass} row-span-2 grid-rows-subgrid`;

  const isAutomatic = (colour: string) => photoColours.some(photo => photo.toLowerCase() === colour.toLowerCase());
  const isSelected = (colour: string) => isAutomatic(colour) ? !excluded.includes(colour) : selectedExisting.includes(colour);
  const picked = options.filter(isSelected);
  const assigned = new Map(options.map(colour => [colour.toLowerCase(), {
    colour, ...(swatches.get(colour) ?? existingSwatches.get(colour) ?? { body: '', band: '' }),
  }]));
  const rows = drafts.map(draft => {
    const bodyName = pickedColourName(draft.body);
    const bandName = pickedColourName(draft.band);
    const autoName = bodyName && (bandName ? `${bodyName} with ${bandName} waistband` : bodyName);
    const manual = draft.name.trim();
    const name = manual || autoName;
    if (!name) return { ...draft, autoName, colour: '' };
    let colour = name;
    if (!manual) {
      let suffix = 2;
      for (let match = assigned.get(colour.toLowerCase()); match; match = assigned.get(colour.toLowerCase())) {
        if ((!match.body || match.body.toLowerCase() === draft.body.toLowerCase()) &&
            (!match.band || match.band.toLowerCase() === draft.band.toLowerCase())) break;
        colour = `${name} ${suffix++}`;
      }
    }
    const previous = assigned.get(colour.toLowerCase());
    colour = previous?.colour ?? colour;
    assigned.set(colour.toLowerCase(), { colour, body: draft.body || previous?.body || '', band: draft.band || previous?.band || '' });
    return { ...draft, autoName, colour };
  });
  const chosenSingleColour = options.includes(singleColour) ? singleColour : options[0] ?? 'Standard';
  const stockColours = singleOption ? [chosenSingleColour] : [...new Set([...picked, ...rows.map(row => row.colour).filter(Boolean)])];
  const colourCount = stockColours.length;
  const count = colourCount * selectedSizes.length;

  function addRow() {
    const id = nextColourId.current++;
    setDrafts(current => [...current, { id, name: '', body: '', band: '' }]);
  }

  function updateRow(id: number, field: 'name' | 'body' | 'band', value: string) {
    setDrafts(current => current.map(row => row.id === id ? { ...row, [field]: value } : row));
  }

  return <div className="grid gap-4">
    <div className="grid gap-3 sm:grid-cols-2">
      <label className={alignedLabel}><span>Price per item (BDT)</span>
        <input className={controlClass} name="variant-price" type="number" min="0" step="0.01" required />
      </label>
      <label className={alignedLabel}><span>Starting stock per variant</span>
        <input className={controlClass} name="variant-stock" type="number" min="0" max="10000" step="1" defaultValue="0" required />
      </label>
      {activeLocations.length === 1 ? <input type="hidden" name="variant-location" value={stockLocation} /> : <label className={alignedLabel}><span>Inventory location</span>
        <SelectControl className={controlClass} name="variant-location" value={stockLocation} onChange={event => setLocation(event.target.value)}>
          <option value="">Choose a stock location</option>
          {activeLocations.map(row => <option key={rowId(row)} value={rowId(row)}>{string(row.name)}</option>)}
        </SelectControl>
      </label>}
    </div>
    <fieldset className="grid gap-2 rounded-md border border-neutral-200 p-3">
      <legend className="px-1 text-sm font-semibold">Product options</legend>
      <label className="flex min-h-10 items-center gap-2 text-sm">
        <input className={checkInput} type="checkbox" checked={singleOption} onChange={event => setSingleOption(event.target.checked)} />
        One option (no size choices)
      </label>
      {singleOption && <>
        <input type="hidden" name="variant-size" value="One size" />
        {options.length > 1 ? <label className={fieldLabelClass}>Product colour
          <SelectControl className={controlClass} name="variant-colour" value={chosenSingleColour} onChange={event => setSingleColour(event.target.value)}>
            {options.map(colour => <option key={colour} value={colour}>{colour}</option>)}
          </SelectControl>
        </label> : <input type="hidden" name="variant-colour" value={chosenSingleColour} />}
      </>}
    </fieldset>
    {!singleOption && <details className="rounded-md border border-neutral-200 p-3" open={!defaultAllSizes || options.length === 0 || undefined}>
      <summary className="cursor-pointer text-sm font-semibold">Colours and sizes
        <span className="ml-2 font-normal text-neutral-600">{colourCount} colours · {selectedSizes.length} sizes</span>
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
          {rows.map((row, index) => <fieldset key={row.id} className="grid min-w-0 gap-3 rounded-md border border-neutral-200 p-3" aria-label={`New colour ${index + 1}`}>
            <div className="flex items-center gap-2">
              <input className={controlClass} aria-label={`Colour name ${index + 1}`} autoFocus placeholder={row.autoName || 'Colour name (optional with main colour)'} maxLength={160}
                value={row.name} onChange={event => updateRow(row.id, 'name', event.target.value)}
                onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
              <AdminButton className="shrink-0" size="icon" aria-label={`Remove new colour ${index + 1}`}
                onClick={() => setDrafts(current => current.filter(item => item.id !== row.id))}>
                <Trash2 size={16} aria-hidden="true" />
              </AdminButton>
            </div>
            <details>
              <summary className="cursor-pointer text-sm font-medium text-neutral-700">Pick swatches</summary>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div className={fieldLabelClass}>
                  <span>Main colour</span>
                  <SwatchPicker label={`Main colour ${index + 1}`} value={row.body} onChange={value => updateRow(row.id, 'body', value)} />
                </div>
                <div className={fieldLabelClass}>
                  <span>Waistband colour</span>
                  <SwatchPicker label={`Waistband colour ${index + 1}`} value={row.band} onChange={value => updateRow(row.id, 'band', value)} />
                </div>
              </div>
            </details>
            {row.colour ? <>
              <input type="hidden" name="variant-colour" value={row.colour} />
              {row.body && <input type="hidden" name={`variant-swatch:${row.colour}`} value={row.body} />}
              {row.band && <input type="hidden" name={`variant-band:${row.colour}`} value={row.band} />}
            </> : row.band && <input type="hidden" name="unnamed-variant-colour" value="1" />}
          </fieldset>)}
          <AdminButton className="justify-self-start" size="icon" aria-label="Add another colour" title="Add another colour" onClick={addRow}>
            <Plus size={18} aria-hidden="true" />
          </AdminButton>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Sizes</legend>
          <div className="flex flex-wrap gap-2">{clothingSizes.map(size => <label className={checkbox} key={size}>
            <input className={checkInput} type="checkbox" name="variant-size" value={size} checked={clothingSelection.includes(size)} onChange={() => setClothingSelection(current => toggle(current, size))} />
            {size}
          </label>)}</div>
          <label className={`${fieldLabelClass} mt-3`}>Custom sizes
            <input className={controlClass} value={customSizes} onChange={event => setCustomSizes(event.target.value)}
              placeholder="e.g. Adjustable, 38 mm, 42 mm" maxLength={480} />
          </label>
          <p className="mt-1 text-xs text-neutral-600">Separate sizes with commas. Use up to 12 sizes per setup.</p>
          {addedSizes.map(size => <input type="hidden" key={size} name="variant-size" value={size} />)}
        </fieldset>
      </div>
    </details>}
    {count > 0 && <details className="rounded-md border border-neutral-200 p-3">
      <summary className="cursor-pointer text-sm font-semibold">Set different stock by colour and size</summary>
      <p className="mt-2 text-sm text-neutral-600">Leave a quantity blank to use the default opening stock.</p>
      {stockColours.map(colour => <fieldset key={colour} className="mt-3 grid gap-2 sm:grid-cols-3">
        <legend className="text-sm font-semibold">{colour}</legend>
        {selectedSizes.map(size => <label key={size} className={fieldLabelClass}>
          <span>{size}</span>
          <input className={controlClass} name={stockFieldName(colour, size)} aria-label={`Opening stock for ${colour}, ${size}`}
            type="number" min="0" max="10000" step="1" placeholder="Default" />
        </label>)}
      </fieldset>)}
    </details>}
    <details>
      <summary className="cursor-pointer text-sm font-medium">Use a custom SKU prefix</summary>
      <label className={`${fieldLabelClass} mt-2 max-w-sm`}><span>SKU prefix <small className="font-normal">(optional)</small></span>
        <input className={controlClass} name="variant-sku-prefix" maxLength={60} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*" placeholder="Generated automatically" />
      </label>
    </details>
    <p className="text-sm text-neutral-600">{count} {count === 1 ? 'variant' : 'variants'} · Automatic SKUs</p>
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
        <details className="@container group px-3 py-2 sm:px-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 text-sm [&::-webkit-details-marker]:hidden">
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1">
              <strong className="wrap-anywhere">{colour}</strong>
              <span className="text-xs text-neutral-600">{[...new Set(rows.map(row => string(row.size)))].join(', ')}</span>
            </div>
            <ChevronDown className="shrink-0 group-open:rotate-180" size={16} aria-hidden="true" />
          </summary>
          <div className="mt-1 rounded-md border border-neutral-200">
            <div aria-hidden="true" className="hidden grid-cols-[3rem_minmax(0,1fr)_7rem_4.5rem] gap-3 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-600 @min-[31rem]:grid">
              <span>Size</span><span>SKU</span><span className="text-right">Price</span>{onEdit && <span className="text-right">Action</span>}
            </div>
            <ul className="divide-y divide-neutral-200 text-sm">
              {rows.map(row => <li className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 border-t border-neutral-100 px-2 py-2 first:border-t-0 @min-[31rem]:grid-cols-[3rem_minmax(0,1fr)_7rem_4.5rem] @min-[31rem]:gap-x-3 @min-[31rem]:px-3" key={rowId(row)}>
                <strong className="col-start-1 row-start-1 self-start @min-[31rem]:self-center">{string(row.size)}</strong>
                <div className="col-start-2 row-start-1 min-w-0 wrap-anywhere">
                  <span>{string(row.sku)}</span>
                  {!row.active && <span className="block text-xs text-neutral-600">Inactive</span>}
                </div>
                <span className="col-start-2 row-start-2 tabular-nums @min-[31rem]:col-start-3 @min-[31rem]:row-start-1 @min-[31rem]:text-right">{money(Number(row.price))}</span>
                {onEdit && <AdminButton size="small" className="col-start-3 row-start-1 row-span-2 justify-self-end @min-[31rem]:col-start-4 @min-[31rem]:row-span-1" aria-label={`Edit ${string(row.sku)}`} onClick={() => onEdit(row)}>Edit</AdminButton>}
              </li>)}
            </ul>
          </div>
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
