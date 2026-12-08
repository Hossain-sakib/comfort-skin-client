import { Link } from 'react-router-dom';
import { ArrowUpRight, Images } from 'lucide-react';
import { money } from '../../lib/api';
import { imageAt, itemPrice, productPacks, responsiveMedia, type Product, type ProductImage } from '../storefront/model';

export function CatalogImage({ image, className, sizes = '(max-width: 767px) 96vw, 46vw', priority = false }: {
  image?: ProductImage; className?: string; sizes?: string; priority?: boolean;
}) {
  return image ? <img className={`block w-full ${className ?? ''}`} src={image.url} srcSet={responsiveMedia(image.url)} sizes={sizes} alt={image.alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" /> : null;
}

const colorBands: Partial<Record<string, string>> = {
  navy: 'bg-[#222b3e]', gray: 'bg-[#a2a19e]', charcoal: 'bg-[#4a4a4a]', black: 'bg-[#292929]', burgundy: 'bg-[#623145]', beige: 'bg-[#c0a78b]',
  red: 'bg-[#a22d3a]', olive: 'bg-[#686d4b]', sand: 'bg-[#bea78b]', taupe: 'bg-[#aa9386]', tan: 'bg-[#be9b7d]', chocolate: 'bg-[#5a4843]', lilac: 'bg-[#a89dc0]',
};

export function ProductArtworkPlaceholder({ name }: { name: string }) {
  const primary = name.split('–').at(-1)?.toLowerCase().match(/\b(navy|gray|charcoal|black|burgundy|beige|red|olive|sand|taupe|tan|chocolate|lilac)\b/)?.[1];
  const band = colorBands[primary ?? ''] ?? 'bg-[#453e38]';
  return <div className="absolute inset-0 isolate flex flex-col items-start justify-end gap-2 overflow-hidden bg-linear-to-br from-[#f4efe8] to-[#e3d9cd] p-4 text-[#514a41] sm:p-6">
    <span className={`pointer-events-none absolute -top-5 -right-[20%] -z-10 h-[115%] w-[59%] rotate-[34deg] rounded-full opacity-90 shadow-xl motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:-translate-x-2 ${band}`} aria-hidden="true" />
    <Images className="mb-auto" strokeWidth={1.3} size={24} aria-hidden="true" />
    <span className="max-w-[75%] rounded-full bg-[#f9f6f1]/90 px-2.5 py-1 text-xs font-medium">Photo pending</span>
  </div>;
}

export function ProductCard({ product, pack }: { product: Product; pack?: number }) {
  const price = itemPrice(product, pack);
  const image = imageAt(product, 0);
  const hasPriceRange = productPacks(product).some((variant) => (pack === undefined || variant.pack === pack) && variant.price !== price);
  const soldOut = product.variants?.length && product.variants.every((variant) => variant.availability < 1);
  return <Link className="group block min-w-0 no-underline" to={`/products/${encodeURIComponent(product.slug)}`}>
    <div className="relative mb-3 aspect-[4/4.25] overflow-hidden rounded-[1.1rem] bg-[#eae5dc]">
      {image ? <CatalogImage className="absolute inset-0 h-full object-contain motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.045]" image={image} sizes="(max-width: 767px) 66vw, (max-width: 1023px) 31vw, 24vw" />
        : <ProductArtworkPlaceholder name={product.name} />}
      <span className="absolute top-2.5 right-2.5 grid size-9 place-items-center rounded-full bg-[#fcfaf7] text-[#171717] shadow-sm motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 sm:size-10" aria-hidden="true"><ArrowUpRight size={16} /></span>
    </div>
    <h3 className="text-[clamp(.94rem,1.5vw,1.13rem)] leading-snug font-[700] tracking-[-.027em] group-hover:underline group-hover:underline-offset-4">{product.name}</h3>
    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#554f48]">
      {typeof price === 'number' && <p className="tabular-nums">{hasPriceRange ? 'From ' : ''}{money(price)}</p>}
      {product.preview ? <p>Preview</p> : !!soldOut && <p>Sold out</p>}
    </div>
  </Link>;
}

export function ProductGrid({ products, pack }: { products: Product[]; pack?: number }) {
  const columns = products.length < 3 ? 'max-w-[900px]' : products.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-3 lg:grid-cols-4';
  return <div className={`grid grid-cols-2 gap-x-[clamp(.65rem,1.7vw,1.5rem)] gap-y-[clamp(1.5rem,3.3vw,2.75rem)] ${columns}`}>
    {products.map((product) => <ProductCard key={product.id} product={product} pack={pack} />)}
  </div>;
}
