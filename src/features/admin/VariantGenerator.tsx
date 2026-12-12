import { useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { SelectControl } from '../../components/SelectControl';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { asRows, dataRows, rowId, string, type Row } from './model';
import { AdminButton, AdminNotice, AdminPanel, controlClass, fieldLabelClass } from './ui';

const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
const packOptions = [{ size: 1, label: 'Single pair' }, { size: 3, label: '3-piece box' }] as const;
const checkbox = 'flex min-h-11 items-center gap-2 rounded border border-neutral-200 px-3 text-sm';

function toggle<T>(values: T[], value: T) {
  return values.includes(value) ? values.filter(item => item !== value) : [...values, value];
}

export function VariantGenerator({ product, variants, onCreated }: {
  product: Row; variants: Row[]; onCreated: (created: number, skipped: number) => void;
}) {
  const gallery = asRows(product.images).filter(photo => photo.kind !== 'packaging');
  const photoColours = [...new Set(gallery.flatMap(photo => [string(photo.color), ...(Array.isArray(photo.colors) ? photo.colors.map(string) : [])]).filter(Boolean))];
  const existingColours = variants.map(variant => string(variant.color)).filter(Boolean);
  const [custom, setCustom] = useState<string[]>([]);
  const options = [...new Set([...photoColours, ...existingColours, ...custom])];
  const [colours, setColours] = useState(photoColours);
  const [newColour, setNewColour] = useState('');
  const [selectedSizes, setSizes] = useState<string[]>([]);
  const [packs, setPacks] = useState<number[]>([1]);
  const [location, setLocation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const locations = useResource<unknown>('/admin/locations');
  const activeLocations = dataRows(locations.data).filter(row => Boolean(row.active));
  const stockLocation = location || (activeLocations.length === 1 ? rowId(activeLocations[0]) : '');
  const count = colours.length * selectedSizes.length * packs.length;

  function addColour() {
    const value = newColour.trim();
    if (!value) return;
    const colour = options.find(entry => entry.toLowerCase() === value.toLowerCase()) ?? value;
    if (!options.includes(colour)) setCustom([...custom, colour]);
    if (!colours.includes(colour)) setColours([...colours, colour]);
    setNewColour('');
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !count) return;
    const inputs = new FormData(event.currentTarget);
    const configured = packs.map(packSize => ({
      packSize,
      price: Math.round(Number(inputs.get(`price-${packSize}`)) * 100),
      quantity: Number(inputs.get(`stock-${packSize}`)),
    }));
    if (configured.some(pack => pack.quantity > 0) && !stockLocation) {
      setError('Choose an inventory location for the opening stock.');
      return;
    }
    setError('');
    setPending(true);
    try {
      const result = await api<{ created: number; skipped: number }>(`/admin/products/${rowId(product)}/variants/generate`, jsonBody('POST', {
        colours, sizes: selectedSizes, packs: configured, locationId: stockLocation || undefined,
      }));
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
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-semibold">Colours</legend>
          <div className="flex flex-wrap gap-2">{options.map(colour => <label className={checkbox} key={colour}>
            <input type="checkbox" checked={colours.includes(colour)} onChange={() => setColours(toggle(colours, colour))} />
            {colour}
          </label>)}</div>
          <div className="flex flex-wrap items-center gap-2">
            <input className={`${controlClass} sm:max-w-64`} aria-label="New colour" placeholder="Add a colour" maxLength={160}
              value={newColour} onChange={event => setNewColour(event.target.value)}
              onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addColour(); } }} />
            <AdminButton onClick={addColour} disabled={!newColour.trim()}>Add colour</AdminButton>
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Sizes</legend>
          <div className="flex flex-wrap gap-2">{sizes.map(size => <label className={checkbox} key={size}>
            <input type="checkbox" checked={selectedSizes.includes(size)} onChange={() => setSizes(toggle(selectedSizes, size))} />
            {size}
          </label>)}</div>
        </fieldset>
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-semibold">Pack types</legend>
          {packOptions.map(({ size, label }) => <div key={size} className="rounded-md border border-neutral-200 p-3">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={packs.includes(size)} onChange={() => setPacks(toggle(packs, size))} />
              {label}
            </label>
            <div className={packs.includes(size) ? 'mt-3 grid gap-2' : 'hidden'}>
              <label className={fieldLabelClass}>Price (BDT)
                <input className={controlClass} name={`price-${size}`} type="number" min="0" step="0.01" required={packs.includes(size)} disabled={!packs.includes(size)} />
              </label>
              <label className={fieldLabelClass}>Opening quantity per variant
                <input className={controlClass} name={`stock-${size}`} type="number" min="0" max="10000" step="1" defaultValue="0" required={packs.includes(size)} disabled={!packs.includes(size)} />
              </label>
            </div>
          </div>)}
        </fieldset>
        <label className={fieldLabelClass}>Inventory location
          <SelectControl className={controlClass} value={stockLocation} onChange={event => setLocation(event.target.value)}>
            <option value="">Choose a stock location</option>
            {activeLocations.map(row => <option key={rowId(row)} value={rowId(row)}>{string(row.name)}</option>)}
          </SelectControl>
        </label>
        <p className="text-sm text-neutral-600">Quantity is counted in the selected pack type. Existing variants keep their price and stock.</p>
        {error && <AdminNotice error>{error}</AdminNotice>}
        <AdminButton type="submit" tone="primary" className="justify-self-start" disabled={pending || count === 0 || count > 300}>
          {pending ? 'Generating…' : `Generate ${count} ${count === 1 ? 'variant' : 'variants'}`}
        </AdminButton>
      </form>
    </details>
  </AdminPanel>;
}
