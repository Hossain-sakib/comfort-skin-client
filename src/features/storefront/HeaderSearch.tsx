import { CloseButton } from '../../components/CloseButton';
import { imageAt } from '../catalog/images';
import { useEffect, useId, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { CatalogImage } from '../catalog/ProductGrid';
import { useResource, type Product } from './model';

export function HeaderSearch() {
  const [value, setValue] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const navigate = useNavigate();
  const term = value.trim();
  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(term), 180);
    return () => window.clearTimeout(timer);
  }, [term]);
  const ready = open && term.length > 1 && query === term;
  const result = useResource<Product[]>(ready ? '/products?view=summary&q=' + encodeURIComponent(query) : undefined);
  const results = ready ? result.data : undefined;
  function closeSearch() {
    (trigger.current?.offsetWidth ? trigger.current : field.current)?.focus();
    setOpen(false);
  }
  function shop() {
    setOpen(false);
    navigate('/shop' + (term ? '?q=' + encodeURIComponent(term) : ''));
  }
  return <div className="min-[881px]:relative" onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={(event) => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    closeSearch();
  }}>
    <button ref={trigger} type="button" aria-label="Open product search" aria-expanded={open} className="grid size-10 place-items-center min-[881px]:hidden" onClick={() => {
      setOpen(true);
      requestAnimationFrame(() => field.current?.focus());
    }}><Search size={19} /></button>
    <div className={open ? 'max-[880px]:absolute max-[880px]:inset-x-3 max-[880px]:top-full max-[880px]:mt-2 max-[880px]:rounded max-[880px]:border max-[880px]:border-neutral-300 max-[880px]:bg-white max-[880px]:p-2 max-[880px]:shadow-lg' : 'max-[880px]:hidden'}>
      <div className="flex items-center gap-2">
        <form role="search" className="relative min-w-0 flex-1" onSubmit={(event) => { event.preventDefault(); shop(); }}>
          <Search className="pointer-events-none absolute top-3 left-2.5 text-neutral-600" size={15} aria-hidden="true" />
          <input ref={field} aria-label="Search products" aria-controls={open ? id : undefined} type="search" maxLength={100} autoComplete="off" placeholder="Search products" className="h-10 w-full rounded border border-neutral-300 bg-white pr-2 pl-8 text-sm text-neutral-950 min-[881px]:w-36 xl:w-44" value={value} onFocus={() => setOpen(true)} onChange={(event) => { setValue(event.target.value); setOpen(true); }} />
        </form>
        {open && <CloseButton label="Close search" onClose={closeSearch} className="min-[881px]:hidden" />}
      </div>
      {open && term.length > 1 && <div id={id} className="mt-2 max-h-[60vh] overflow-auto rounded border border-neutral-200 bg-white p-2 text-sm text-neutral-950 shadow-lg min-[881px]:absolute min-[881px]:right-0 min-[881px]:w-80">
        <div className="hidden justify-end min-[881px]:flex"><CloseButton label="Close search results" onClose={closeSearch} /></div>
        {results?.length ? <>
          <ul>
            {results.slice(0, 5).map((product) => {
              const image = imageAt(product, 0);
              return <li key={product.id}><Link className="flex min-h-12 items-center gap-3 rounded px-2 py-1 hover:bg-neutral-100" to={'/products/' + encodeURIComponent(product.slug)} onClick={() => setOpen(false)}>
                {image && <CatalogImage image={{ ...image, alt: '' }} sizes="40px" className="size-10 shrink-0 object-contain" />}
                <span>{product.name}</span>
              </Link></li>;
            })}
          </ul>
          <button className="mt-1 min-h-10 w-full border-t border-neutral-200 text-left font-semibold" type="button" onClick={shop}>View all matches</button>
        </> : <p role="status" className="px-2 py-2">{ready && result.error ? 'Search is temporarily unavailable.' : results ? 'No matching products.' : 'Searching…'}</p>}
      </div>}
    </div>
  </div>;
}
