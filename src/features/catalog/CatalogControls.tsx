import { useId, useState, type FormEvent } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { SelectControl } from '../../components/SelectControl';
import { buttonOutline, buttonPrimary, field, fieldControl } from '../storefront/styles';

export function CatalogControls({ search, apply, count }: {
  search: URLSearchParams; apply: (next: URLSearchParams) => void; count?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const term = search.get('q') ?? '';
  const pack = search.get('pack') ?? '';
  const sort = search.get('sort') ?? 'featured';
  const filterCount = Number(Boolean(pack)) + Number(sort !== 'featured');

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('q') ?? '').trim();
    const next = new URLSearchParams(search);
    if (value) next.set('q', value);
    else next.delete('q');
    apply(next);
  }

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const next = new URLSearchParams(search);
    const selectedPack = String(fields.get('pack') ?? '');
    const selectedSort = String(fields.get('sort') ?? 'featured');
    if (selectedPack) next.set('pack', selectedPack);
    else next.delete('pack');
    if (selectedSort !== 'featured') next.set('sort', selectedSort);
    else next.delete('sort');
    apply(next);
    setExpanded(false);
  }

  return <section aria-label="Search and filter" className="mb-6 grid gap-3 sm:mb-8">
    <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
      <form key={term} onSubmit={submitSearch} className="flex min-w-[min(100%,16rem)] flex-1 items-center gap-2 sm:max-w-[36rem]">
        <div className="relative min-w-0 flex-1">
          <input className={`${fieldControl} scroll-mt-24 pr-12`} aria-label="Search styles or brands" name="q" id="shop-search" type="search" placeholder="Search styles or brands" defaultValue={term} />
          <button type="submit" aria-label="Search" className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-sm bg-[#f1ece2] hover:bg-[#e6ded0]"><Search size={17} /></button>
        </div>
      </form>
      <button className={`${buttonOutline} gap-2`} aria-expanded={expanded} aria-controls={panelId} type="button" onClick={() => setExpanded(!expanded)}>
        <SlidersHorizontal size={16} aria-hidden="true" /> Filters{filterCount > 0 ? ` (${filterCount})` : ''}
      </button>
      {count !== undefined && <p className="flex-1 text-right text-sm text-[#655c52]" role="status">{count} {count === 1 ? 'style' : 'styles'}</p>}
    </div>
    <div id={panelId} hidden={!expanded}>
      {expanded && <form key={search.toString()} onSubmit={submitFilters} className="grid gap-3 rounded-lg border border-[#e0d9ce] bg-[#f5efe6] p-4 motion-safe:transition-opacity motion-safe:duration-300 motion-safe:starting:opacity-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <div className={field}>
          <label htmlFor={`${panelId}-pack`}>Pack size</label>
          <SelectControl id={`${panelId}-pack`} className={fieldControl} name="pack" defaultValue={pack}>
            <option value="">All packs</option><option value="1">Single pair</option><option value="3">Box of three</option>
          </SelectControl>
        </div>
        <div className={field}>
          <label htmlFor={`${panelId}-sort`}>Sort by</label>
          <SelectControl id={`${panelId}-sort`} className={fieldControl} name="sort" defaultValue={sort}>
            <option value="featured">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option>
          </SelectControl>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={buttonPrimary} type="submit">Apply filters</button>
          {filterCount > 0 && <button className={buttonOutline} type="button" onClick={() => {
            apply(term ? new URLSearchParams({ q: term }) : new URLSearchParams());
            setExpanded(false);
          }}>Clear</button>}
        </div>
      </form>}
    </div>
  </section>;
}
