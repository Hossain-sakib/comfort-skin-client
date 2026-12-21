import { imageAt } from './images';
import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { type Product, type ProductImage } from '../storefront/model';
import { CatalogImage, ProductArtworkPlaceholder } from './ProductGrid';

const galleryButton = 'grid size-11 shrink-0 place-items-center rounded border border-neutral-300 bg-white text-black hover:bg-neutral-100';

export function photoForColor(photos: ProductImage[], color: string) {
  return photos.find(image => image.color === color) ?? photos.find(image => image.colors?.includes(color));
}

export function ProductGallery({ product, color, pack, setColors }: { product: Product; color: string; pack: number; setColors: string[] }) {
  const [kind, setKind] = useState<'product' | 'packaging'>('product');
  const [selected, setSelected] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  const thumbnails = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const seen = new Set<string>();
  const images = (product.images ?? []).map((_, index) => imageAt(product, index))
    .filter((image): image is ProductImage => {
      if (!image || seen.has(image.url)) return false;
      seen.add(image.url);
      return true;
    });
  const photos = images.filter((image) => image.kind !== 'packaging');
  const boxes = images.filter((image) => image.kind === 'packaging');
  const currentKind = (kind === 'packaging' && boxes.length > 0) || photos.length === 0 ? 'packaging' : 'product';
  const shown = currentKind === 'packaging' ? boxes : photos;
  const matchingPhotos = photos.filter(image => image.color === color);
  const printed = /print|camouflage|check/i.test(color);
  const preferred = currentKind === 'packaging'
    ? boxes.find(image => image.url.includes('print-retail') === printed)
    : photoForColor(photos, color);
  const index = Math.max(0, shown.findIndex(image => image.url === (selected ?? preferred?.url)));
  const photo = shown[index];

  useLayoutEffect(() => {
    const strip = thumbnails.current;
    const active = strip?.querySelector('[aria-pressed="true"]');
    if (!strip || !active || !strip.clientWidth) return;
    const bounds = strip.getBoundingClientRect();
    const position = active.getBoundingClientRect();
    if (position.left < bounds.left) strip.scrollLeft -= bounds.left - position.left;
    else if (position.right > bounds.right) strip.scrollLeft += position.right - bounds.right;
  }, [photo?.url]);

  if (!photo) return <div className="relative aspect-square overflow-hidden"><ProductArtworkPlaceholder /></div>;

  const navigate = (step: number) => setSelected(shown[(index + step + shown.length) % shown.length].url);
  const chooseKind = (next: typeof kind) => { setKind(next); setSelected(undefined); };

  const setPhotos = setColors.flatMap((slot) => photos.find((image) => image.color === slot) ?? []);
  const showSet = pack > 1 && currentKind === 'product' && !selected && setPhotos.length === pack;
  const columns = pack > 6 ? 3 : 2;
  const setPreview = showSet && <div role="img" aria-label={`Selected box items · ${setColors.join(' / ')}`} className="mx-auto grid aspect-square w-full max-w-[min(100%,75vh)] md:max-w-[min(100%,clamp(14rem,calc(100dvh-15rem),52rem))] gap-2 px-4 py-3 sm:px-7"
    style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${Math.ceil(pack / columns)}, minmax(0, 1fr))` }}>
    {setPhotos.map((entry, pair) => <CatalogImage key={pair} image={{ ...entry, alt: '' }}
      className="size-full min-h-0 object-contain" sizes="(max-width: 550px) 45vw, 260px" />)}
  </div>;

  const boxPairs = pack === 3 ? setPhotos : pack === 1 ? matchingPhotos.slice(0, 1) : [];
  const boxWindow = photo.url === '/catalog/calvin-solid-retail-box.webp' ? 'left-[50%] top-[31.3%] h-[43.4%] w-[18%]'
    : photo.url === '/catalog/calvin-print-retail-box.webp' ? 'left-[48.2%] top-[29.6%] h-[49.2%] w-[21.5%]' : '';
  const boxPreview = currentKind === 'packaging' && boxPairs.length > 0 && (
    boxWindow ? <div role="img" aria-label="Box preview with the selected colours" className="relative mx-auto aspect-square h-full max-h-[75vh] w-auto max-w-full">
      <CatalogImage image={{ ...photo, alt: '' }} className="size-full object-contain" />
      <div className={`absolute grid overflow-hidden rounded-[8%] bg-neutral-100 ${boxWindow}`} aria-hidden="true">
        {boxPairs.map((pair, i) => <div className="relative min-h-0 overflow-hidden" key={i}>
          <img src={pair.url} alt="" className="absolute top-1/2 left-1/2 w-[275%] max-w-none -translate-x-1/2 -translate-y-[42%]" />
        </div>)}
      </div>
    </div> : <div role="img" aria-label="Retail box and selected colour" className="grid w-full grid-cols-2 items-center px-2">
      <CatalogImage image={{ ...photo, alt: '' }} className="object-contain" />
      <CatalogImage image={{ ...boxPairs[0], alt: '' }} className="object-contain" />
    </div>
  );

  return <div className="grid w-full min-w-0 gap-3 p-3 md:sticky md:top-24 md:p-6">
    {photos.length > 0 && boxes.length > 0 && <div className="grid grid-cols-2 gap-1 rounded-md bg-neutral-100 p-1 md:flex md:gap-4 md:rounded-none md:border-b md:border-neutral-200 md:bg-transparent md:p-0" role="group" aria-label="Gallery type">
      {([['product', pack > 1 && matchingPhotos.length ? 'Set preview' : 'Product photos'], ['packaging', 'Box photos']] as const).map(([value, label]) => <button
        key={value} type="button" aria-pressed={currentKind === value} onClick={() => chooseKind(value)}
        className="min-h-11 rounded-sm px-2 text-xs font-semibold text-neutral-600 aria-pressed:bg-white aria-pressed:text-black md:rounded-none md:border-b-2 md:border-transparent md:px-1 md:text-sm md:aria-pressed:border-black">{label}</button>)}
    </div>}
    <div className="relative aspect-square overflow-hidden rounded-sm border border-neutral-200 bg-white md:aspect-auto md:h-[clamp(14rem,calc(100dvh-15rem),52rem)]"
      onTouchStart={(event) => {
        const point = event.touches[0];
        touchStart.current = point ? { x: point.clientX, y: point.clientY } : null;
        swiped.current = false;
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        const end = event.changedTouches[0];
        touchStart.current = null;
        if (!start || !end || shown.length < 2) return;
        const delta = end.clientX - start.x;
        if (Math.abs(delta) < 45 || Math.abs(delta) <= Math.abs(end.clientY - start.y) * 1.3) return;
        swiped.current = true;
        navigate(delta > 0 ? -1 : 1);
      }}>
      <button type="button" className="grid size-full cursor-zoom-in place-items-center" aria-label="Enlarge photo" onClick={() => {
        if (!swiped.current) dialog.current?.showModal();
        swiped.current = false;
      }}>
        {boxPreview || setPreview || <CatalogImage key={photo.url} image={photo} sizes="(max-width: 767px) 94vw, 52vw" className="size-full object-contain motion-safe:transition-opacity motion-safe:duration-300 motion-safe:starting:opacity-70" priority />}
        <span className={`absolute right-3 bottom-3 ${galleryButton}`} aria-hidden="true"><Maximize2 size={17} /></span>
      </button>
      {shown.length > 1 && <div className="pointer-events-none absolute inset-x-2 top-1/2 hidden -translate-y-1/2 justify-between md:flex sm:inset-x-3">
        <button type="button" className={`pointer-events-auto ${galleryButton}`} aria-label="Previous photo" onClick={() => navigate(-1)}><ChevronLeft size={20} /></button>
        <button type="button" className={`pointer-events-auto ${galleryButton}`} aria-label="Next photo" onClick={() => navigate(1)}><ChevronRight size={20} /></button>
      </div>}
    </div>
    {shown.length > 1 && <div className="grid grid-cols-[auto_1fr_auto] items-center rounded-md bg-neutral-50 md:hidden" role="group" aria-label="Photo navigation">
      <button type="button" className="grid size-11 place-items-center" aria-label="Previous photo" onClick={() => navigate(-1)}><ChevronLeft size={18} /></button>
      <span className="text-center text-xs font-semibold tabular-nums" aria-live="polite">Photo {index + 1} of {shown.length}</span>
      <button type="button" className="grid size-11 place-items-center" aria-label="Next photo" onClick={() => navigate(1)}><ChevronRight size={18} /></button>
    </div>}
    {shown.length > 1 && <div ref={thumbnails} className="hidden min-w-0 gap-2 overflow-x-auto md:flex p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Select a photo">
      {shown.map((entry) => <button key={entry.url} type="button" aria-pressed={entry.url === photo.url} aria-label={entry.alt}
        className="size-16 shrink-0 overflow-hidden rounded border border-neutral-300 bg-white aria-pressed:border-2 aria-pressed:border-black sm:size-20"
        onClick={() => setSelected(entry.url)}>
        <CatalogImage image={entry} className="size-full object-contain" sizes="80px" />
      </button>)}
    </div>}
    <dialog ref={dialog} aria-label={photo.alt} className="m-auto w-full max-h-[92dvh] max-w-[min(96vw,900px)] bg-white p-1 backdrop:bg-black/75">
      <button type="button" className={`absolute top-2 right-2 ${galleryButton}`} aria-label="Close enlarged photo" onClick={() => dialog.current?.close()}><X size={19} /></button>
      {boxPreview || setPreview || <CatalogImage image={photo} className="max-h-[89dvh] object-contain" sizes="min(96vw, 900px)" />}
    </dialog>
  </div>;
}
