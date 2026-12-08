import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { imageAt, type Product, type ProductImage } from '../storefront/model';
import { CatalogImage, ProductArtworkPlaceholder } from './ProductGrid';

const galleryButton = 'grid size-11 shrink-0 place-items-center rounded border border-neutral-300 bg-white text-black hover:bg-neutral-100';

export function ProductGallery({ product, color, pack }: { product: Product; color: string; pack: number }) {
  const [kind, setKind] = useState<'product' | 'packaging'>(pack === 3 ? 'packaging' : 'product');
  const [selected, setSelected] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);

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
  const rank = (image: ProductImage) => image.color === color ? 0 : image.colors?.includes(color) ? 1 : image.color ? 3 : 2;
  const printed = /print|camouflage|check/i.test(color);
  const gallery = currentKind === 'packaging'
    ? [...boxes].sort((a, b) => Number(b.url.includes('print-retail') === printed) - Number(a.url.includes('print-retail') === printed))
    : [...photos].sort((a, b) => rank(a) - rank(b));
  const index = Math.max(0, gallery.findIndex((image) => image.url === selected));
  const photo = gallery[index];
  if (!photo) return <div className="relative aspect-square overflow-hidden"><ProductArtworkPlaceholder /></div>;

  const navigate = (step: number) => setSelected(gallery[(index + step + gallery.length) % gallery.length].url);
  const chooseKind = (next: typeof kind) => { setKind(next); setSelected(undefined); };

  return <div className="grid w-full max-w-[520px] min-w-0 justify-self-center gap-3">
    {photos.length > 0 && boxes.length > 0 && <div className="flex gap-4 border-b border-neutral-200" role="group" aria-label="Gallery type">
      {([['product', 'Product photos'], ['packaging', 'Box photos']] as const).map(([value, label]) => <button
        key={value} type="button" aria-pressed={currentKind === value} onClick={() => chooseKind(value)}
        className="min-h-11 border-b-2 border-transparent px-1 text-sm font-semibold text-neutral-600 aria-pressed:border-black aria-pressed:text-black">{label}</button>)}
    </div>}
    <div className="relative aspect-square overflow-hidden rounded-sm border border-neutral-200 bg-white">
      <button type="button" className="block size-full cursor-zoom-in" aria-label="Enlarge photo" onClick={() => dialog.current?.showModal()}>
        <CatalogImage key={photo.url} image={photo} sizes="(max-width: 550px) 94vw, 520px" className="size-full object-contain motion-safe:transition-opacity motion-safe:duration-300 motion-safe:starting:opacity-70" priority />
        <span className={`absolute right-3 bottom-3 ${galleryButton}`} aria-hidden="true"><Maximize2 size={17} /></span>
      </button>
      {gallery.length > 1 && <div className="pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between sm:inset-x-3">
        <button type="button" className={`pointer-events-auto ${galleryButton}`} aria-label="Previous photo" onClick={() => navigate(-1)}><ChevronLeft size={20} /></button>
        <button type="button" className={`pointer-events-auto ${galleryButton}`} aria-label="Next photo" onClick={() => navigate(1)}><ChevronRight size={20} /></button>
      </div>}
    </div>
    {gallery.length > 1 && <div className="flex gap-2 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Select a photo">
      {gallery.map((entry) => <button key={entry.url} type="button" aria-pressed={entry.url === photo.url} aria-label={entry.alt}
        className="size-16 shrink-0 overflow-hidden rounded border border-neutral-300 bg-white aria-pressed:border-black aria-pressed:ring-1 aria-pressed:ring-black sm:size-20"
        onClick={() => setSelected(entry.url)}>
        <CatalogImage image={entry} className="size-full object-contain" sizes="80px" />
      </button>)}
    </div>}
    <dialog ref={dialog} aria-label={photo.alt} className="m-auto max-h-[92dvh] max-w-[min(96vw,900px)] bg-white p-1 backdrop:bg-black/75">
      <button type="button" className={`absolute top-2 right-2 ${galleryButton}`} aria-label="Close enlarged photo" onClick={() => dialog.current?.close()}><X size={19} /></button>
      <CatalogImage image={photo} className="max-h-[89dvh] object-contain" sizes="min(96vw, 900px)" />
    </dialog>
  </div>;
}
