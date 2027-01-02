import { type Dispatch, type SetStateAction } from 'react';
import { CloseButton } from '../../components/CloseButton';
import { SelectControl } from '../../components/SelectControl';
import { useResource } from '../storefront/model';
import { pickedColourName } from './colourNames';
import { FieldInput } from './fields';
import { dataRows, rowId, string } from './model';
import { AdminButton, controlClass, fieldLabelClass } from './ui';

type Size = { id: string; size: string; quantity: string };
export type PhotoGroup = { id: string; colour: string; swatch: string; photos: string[]; price: string; sizes: Size[] };

const newSize = (size = ''): Size => ({ id: crypto.randomUUID(), size, quantity: '0' });

export function readPhotoSetup(groups: PhotoGroup[], location: string) {
  const entries = groups.map((group, index) => {
    const colour = group.colour.trim() || pickedColourName(group.swatch);
    const sizes = group.sizes.map(({ size, quantity }) => ({ size: size.trim(), quantity: Number(quantity) }));
    if (!colour || !group.photos.length || !group.price.trim() || !sizes.length || sizes.some(entry => !entry.size)) {
      throw new Error(`Complete the photo, colour, price, and sizes for variation ${index + 1}.`);
    }
    return { colour, swatch: group.swatch, photos: group.photos, price: Math.round(Number(group.price) * 100), sizes };
  });
  return { groups: entries, locationId: location ? Number(location) : undefined };
}

export function PhotoVariantSetup({ groups, setGroups, location, setLocation, onBusy }: {
  groups: PhotoGroup[];
  setGroups: Dispatch<SetStateAction<PhotoGroup[]>>;
  location: string;
  setLocation: (value: string) => void;
  onBusy: (busy: boolean) => void;
}) {
  const locations = useResource<unknown>('/admin/locations');
  const activeLocations = dataRows(locations.data).filter(row => row.active);
  const count = groups.reduce((total, group) => total + group.sizes.length, 0);

  function update(id: string, change: (group: PhotoGroup) => PhotoGroup) {
    setGroups(current => current.map(group => group.id === id ? change(group) : group));
  }

  return <div className="grid min-w-0 gap-4">
    <p className="text-sm text-neutral-700">Add photos for each colour, then enter the sizes and opening stock. The first photo is used for the swatch and SKUs are generated when you save.</p>
    <label className={`${fieldLabelClass} max-w-sm`}>Stock location
      <SelectControl className={controlClass} value={location || (activeLocations.length === 1 ? rowId(activeLocations[0]) : '')}
        onChange={event => setLocation(event.target.value)} name="photo-stock-location">
        <option value="">Choose a location if adding opening stock</option>
        {activeLocations.map(row => <option key={rowId(row)} value={rowId(row)}>{string(row.name)}</option>)}
      </SelectControl>
    </label>
    {locations.error && <p role="alert" className="text-sm">{locations.error}</p>}
    {groups.map((group, index) => <fieldset key={group.id} className="grid min-w-0 gap-4 rounded-md border border-neutral-200 p-3">
      <legend className="px-1 text-sm font-semibold">Variation {index + 1}</legend>
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap gap-2">
            {group.photos.map((source, photoIndex) => <div key={source} className="relative size-24">
              <img src={source} alt={photoIndex === 0 ? 'Swatch photo' : `Additional photo ${photoIndex}`} className="size-full rounded-md bg-neutral-100 object-contain" />
              <CloseButton className="absolute top-0 right-0" label={`Remove photo ${photoIndex + 1} from variation ${index + 1}`}
                onClose={() => update(group.id, current => ({ ...current, photos: current.photos.filter(photo => photo !== source) }))} />
            </div>)}
          </div>
          {group.photos.length < 8 && <div className="flex flex-wrap items-start gap-2">
            <FieldInput item={{ key: 'photo', label: 'Add photo', kind: 'image' }} value="" onUploadBusy={onBusy}
              onValue={value => {
                const source = string(value);
                if (source) update(group.id, current => current.photos.length < 8
                  ? { ...current, photos: [...new Set([...current.photos, source])] } : current);
              }} />
          </div>}
        </div>
        <CloseButton label={`Remove variation ${index + 1}`} onClose={() => setGroups(current => current.filter(row => row.id !== group.id))} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={fieldLabelClass}>Colour name
          <input className={controlClass} maxLength={160} placeholder={pickedColourName(group.swatch)} value={group.colour}
            onChange={event => update(group.id, current => ({ ...current, colour: event.target.value }))} />
        </label>
        <label className={fieldLabelClass}>Swatch colour
          <input className="h-12 w-20 rounded border border-neutral-300 bg-white p-1" type="color" value={group.swatch}
            onChange={event => update(group.id, current => ({ ...current, swatch: event.target.value }))} />
        </label>
        <label className={fieldLabelClass}>Price (BDT)
          <input className={controlClass} type="number" min="0" max="10000000" step=".01" required value={group.price}
            onChange={event => update(group.id, current => ({ ...current, price: event.target.value }))} />
        </label>
      </div>
      {group.sizes.map((entry, sizeIndex) => <div key={entry.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
        <label className={fieldLabelClass}>Size
          <input className={controlClass} required maxLength={40} value={entry.size}
            onChange={event => update(group.id, current => ({ ...current, sizes: current.sizes.map(row => row.id === entry.id ? { ...row, size: event.target.value } : row) }))} />
        </label>
        <label className={fieldLabelClass}>Opening stock
          <input className={controlClass} type="number" min="0" max="10000" step="1" required value={entry.quantity}
            onChange={event => update(group.id, current => ({ ...current, sizes: current.sizes.map(row => row.id === entry.id ? { ...row, quantity: event.target.value } : row) }))} />
        </label>
        <CloseButton label={`Remove size ${sizeIndex + 1} from variation ${index + 1}`}
          onClose={() => update(group.id, current => ({ ...current, sizes: current.sizes.filter(row => row.id !== entry.id) }))} />
      </div>)}
      {group.sizes.length < 12 && <AdminButton size="small" className="justify-self-start" onClick={() => {
        const entry = newSize();
        update(group.id, current => ({ ...current, sizes: [...current.sizes, entry] }));
      }}>Add size</AdminButton>}
    </fieldset>)}
    {groups.length < 25 && <AdminButton size="small" className="justify-self-start" onClick={() => {
      const group = { id: crypto.randomUUID(), colour: '', swatch: '#171717', photos: [], price: '', sizes: [newSize('One size')] };
      setGroups(current => [...current, group]);
    }}>Add variation photos</AdminButton>}
    <p role="status" className="text-sm text-neutral-700">{count} {count === 1 ? 'variant combination' : 'variant combinations'}</p>
  </div>;
}
