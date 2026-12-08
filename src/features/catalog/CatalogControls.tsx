import { type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { SelectControl } from '../../components/SelectControl';
import { fieldControl } from '../storefront/styles';

const packs = [
  { value: '', label: 'All packs' },
  { value: '1', label: 'Single pairs' },
  { value: '3', label: 'Boxes of three' },
];

export function CatalogControls({ search, apply, count }: {
  search: URLSearchParams; apply: (next: URLSearchParams) => void; count?: number;
}) {
  const term = search.get('q') ?? '';
  const pack = search.get('pack') ?? '';
  const sort = search.get('sort') ?? 'featured';

  function update(key: string, value: string) {
    const next = new URLSearchParams(search);
    if (value) next.set(key, value);
    else next.delete(key);
    apply(next);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update('q', String(new FormData(event.currentTarget).get('q') ?? '').trim());
  }

  return <section aria-label="Search and filter" className="mb-6 grid gap-3 sm:mb-8">
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center">
      <form key={term} onSubmit={submitSearch} className="relative min-w-0">
        <input className={`${fieldControl} scroll-mt-24 pr-14`} aria-label="Search styles or brands" name="q" id="shop-search" type="search" placeholder="Search styles or brands" defaultValue={term} />
        <button type="submit" aria-label="Search" className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-sm hover:bg-neutral-100"><Search size={18} /></button>
      </form>
      <SelectControl aria-label="Sort products" className={fieldControl} value={sort} onChange={(event) => update('sort', event.currentTarget.value === 'featured' ? '' : event.currentTarget.value)}>
        <option value="featured">Featured</option>
        <option value="low">Price low to high</option>
        <option value="high">Price high to low</option>
      </SelectControl>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Pack size">
        {packs.map(({ value, label }) => <button key={value} type="button" aria-pressed={pack === value}
          className="min-h-10 rounded-sm border border-neutral-300 bg-white px-3 text-xs font-semibold motion-safe:transition-colors hover:border-black aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white sm:text-sm"
          onClick={() => update('pack', value)}>{label}</button>)}
      </div>
      {count !== undefined && <p className="text-sm text-neutral-600" role="status">{count} {count === 1 ? 'style' : 'styles'}</p>}
    </div>
  </section>;
}
