import { createPortal } from 'react-dom';
import { useEffect, useId, useRef, type FormEvent } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { SelectControl } from '../../components/SelectControl';
import { buttonPrimary, fieldControl } from '../storefront/styles';

export function CatalogControls({ search, apply, count, packSizes }: {
  search: URLSearchParams; apply: (next: URLSearchParams) => void; count?: number; packSizes: number[];
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  const drawerTitle = useId();
  const drawerId = useId();

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 48rem)');
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) drawer.current?.close();
    }
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  const packs = [{ value: '', label: 'All packs' }, ...packSizes.map(size => ({ value: String(size), label: size === 1 ? 'Single items' : `${size}-piece boxes` }))];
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

  function controls(mobile = false) {
    return <>
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center">
      <form key={term} onSubmit={submitSearch} className="relative min-w-0">
        <input className={`${fieldControl} scroll-mt-24 pr-14`} aria-label="Search styles or brands" name="q" id={mobile ? undefined : 'shop-search'} type="search" placeholder="Search styles or brands" defaultValue={term} />
        <button type="submit" aria-label="Search" className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-sm hover:bg-neutral-100"><Search size={18} /></button>
      </form>
      <SelectControl aria-label="Sort products" className={fieldControl} value={sort} onChange={(event) => update('sort', event.currentTarget.value === 'featured' ? '' : event.currentTarget.value)}>
        <option value="featured">Featured</option>
        <option value="low">Price low to high</option>
        <option value="high">Price high to low</option>
      </SelectControl>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      {packSizes.some(size => size > 1) && <div className="flex flex-wrap gap-2" role="group" aria-label="Pack size">
        {packs.map(({ value, label }) => <button key={value} type="button" aria-pressed={pack === value}
          className="min-h-10 rounded-sm border border-neutral-300 bg-white px-3 text-xs font-semibold motion-safe:transition-colors hover:border-black aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white sm:text-sm"
          onClick={() => update('pack', value)}>{label}</button>)}
      </div>}
      {count !== undefined && <p className="text-sm text-neutral-600" role="status">{count} {count === 1 ? 'style' : 'styles'}</p>}
    </div>
    </>;
  }

  return <>
    <section aria-label="Search and filter" className="mb-8 hidden gap-3 md:grid">{controls()}</section>
    <div className="mb-4 md:hidden">
      {count !== undefined && <p className="text-sm text-neutral-600" role="status">{count} {count === 1 ? 'style' : 'styles'}</p>}
    </div>
    {createPortal(<button type="button" aria-label="Open filters" aria-haspopup="dialog" aria-controls={drawerId}
        className={`${buttonPrimary} fixed right-4 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 size-12 p-0! shadow-md md:hidden`}
        onClick={() => drawer.current?.showModal()}>
        <SlidersHorizontal size={19} aria-hidden="true" />
      </button>, document.body)}
    <dialog ref={drawer} id={drawerId} aria-labelledby={drawerTitle}
      className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-md border border-neutral-200 bg-white px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-neutral-950 backdrop:bg-black/45">
      <div className="grid gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id={drawerTitle} className="text-xl font-bold">Filter and sort</h2>
          <button type="button" className="grid size-11 place-items-center rounded-md border border-neutral-300" aria-label="Close filters" onClick={() => drawer.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {controls(true)}
        <button type="button" className={buttonPrimary} onClick={() => drawer.current?.close()}>Show results</button>
      </div>
    </dialog>
  </>;
}
