import { useEffect, useId, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { imageAt, useResource, type Product } from './model';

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
  const result = useResource<Product[]>(ready ? '/products?q=' + encodeURIComponent(query) : undefined);
  const results = ready ? result.data : undefined;
  function shop() {
    setOpen(false);
    navigate('/shop' + (term ? '?q=' + encodeURIComponent(term) : ''));
  }
  return <div className="md:relative" onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={(event) => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    setOpen(false);
    (trigger.current?.offsetWidth ? trigger.current : field.current)?.focus();
  }}>
    <button ref={trigger} type="button" aria-label="Open product search" aria-expanded={open} className="grid size-11 place-items-center md:hidden" onClick={() => {
      setOpen(true);
      requestAnimationFrame(() => field.current?.focus());
    }}><Search size={19} /></button>
    <div className={open ? 'max-md:absolute max-md:inset-x-3 max-md:top-full max-md:mt-2 max-md:rounded max-md:border max-md:border-neutral-300 max-md:bg-white max-md:p-2 max-md:shadow-lg' : 'max-md:hidden'}>
      <form role="search" className="relative" onSubmit={(event) => { event.preventDefault(); shop(); }}>
        <Search className="pointer-events-none absolute top-3 left-2.5 text-neutral-600" size={15} aria-hidden="true" />
        <input ref={field} aria-label="Search products" aria-controls={open ? id : undefined} type="search" maxLength={100} autoComplete="off" placeholder="Search products" className="h-10 w-full rounded border border-neutral-300 bg-white pr-2 pl-8 text-sm md:w-36 xl:w-44" value={value} onFocus={() => setOpen(true)} onChange={(event) => { setValue(event.target.value); setOpen(true); }} />
      </form>
      {open && term.length > 1 && <div id={id} className="mt-2 max-h-[60vh] overflow-auto rounded border border-neutral-200 bg-white p-2 text-sm shadow-lg md:absolute md:right-0 md:w-80">
        {results?.length ? <>
          <ul>
            {results.slice(0, 5).map((product) => {
              const image = imageAt(product, 0);
              return <li key={product.id}><Link className="flex min-h-12 items-center gap-3 rounded px-2 py-1 hover:bg-neutral-100" to={'/products/' + encodeURIComponent(product.slug)} onClick={() => setOpen(false)}>
                {image && <img src={image.url} alt="" className="size-10 shrink-0 object-contain" />}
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
