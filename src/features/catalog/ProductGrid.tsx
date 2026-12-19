import { Link } from 'react-router-dom';
import { ArrowUpRight, Images } from 'lucide-react';
import { money } from '../../lib/api';
import { imageAt, itemPrice, productPacks, responsiveMedia, type Product, type ProductImage } from '../storefront/model';

export function CatalogImage({ image, className, sizes = '(max-width: 767px) 96vw, 46vw', priority = false }: {
  image?: ProductImage; className?: string; sizes?: string; priority?: boolean;
}) {
  return image ? <img className={`block w-full ${className ?? ''}`} src={image.url} srcSet={responsiveMedia(image.url)} sizes={sizes} alt={image.alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" /> : null;
}

export function ProductArtworkPlaceholder() {
  return <div className="absolute inset-0 grid content-center justify-items-center gap-2 bg-neutral-100 text-neutral-600">
    <Images strokeWidth={1.4} size={26} aria-hidden="true" />
    <span className="text-xs font-medium">Photo pending</span>
  </div>;
}

export function ProductCard({ product, pack }: { product: Product; pack?: number }) {
  const price = itemPrice(product, pack);
  const image = imageAt(product, 0);
  const hasPriceRange = productPacks(product).some((variant) => (pack === undefined || variant.pack === pack) && variant.price !== price);
  const soldOut = product.variants?.length && product.variants.every((variant) => variant.availability < 1);
  return <Link className="group block min-w-0 overflow-hidden rounded-lg border border-neutral-200 bg-white no-underline hover:border-neutral-400 motion-safe:transition-colors" to={`/products/${encodeURIComponent(product.slug)}${pack ? `?pack=${pack}` : ''}`}>
    <div className="relative aspect-square overflow-hidden border-b border-neutral-100 bg-white">
      {image ? <CatalogImage className="absolute inset-0 h-full object-contain motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.045]" image={image} sizes="(max-width: 767px) 48vw, (max-width: 1023px) 32vw, 29vw" />
        : <ProductArtworkPlaceholder />}
      <span className="absolute top-2.5 right-2.5 grid size-9 place-items-center rounded-md bg-[#fafafa] text-[#171717] shadow-sm motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 sm:size-10" aria-hidden="true"><ArrowUpRight size={16} /></span>
    </div>
    <h3 className="px-3 pt-3 text-[clamp(.84rem,1.4vw,1.06rem)] leading-snug font-[700] tracking-[-.027em] group-hover:underline group-hover:underline-offset-4">{product.name}</h3>
    <div className="mt-1 flex flex-wrap px-3 pb-3 items-center gap-x-3 gap-y-1 text-sm text-[#505050]">
      {typeof price === 'number' && <p className="tabular-nums">{hasPriceRange ? 'From ' : ''}{money(price)}</p>}
      {product.preview ? <p>Preview</p> : !!soldOut && <p>Sold out</p>}
    </div>
  </Link>;
}

export function ProductGrid({ products, pack }: { products: Product[]; pack?: number }) {
  const columns = products.length < 3 ? 'max-w-[900px]' : products.length === 3 ? 'sm:grid-cols-3' : 'md:grid-cols-3 lg:grid-cols-4';
  return <div className={`grid grid-cols-2 gap-x-[clamp(.65rem,1.7vw,1.5rem)] gap-y-[clamp(1.5rem,3.3vw,2.75rem)] ${columns}`}>
    {products.map((product) => <ProductCard key={product.id} product={product} pack={pack} />)}
  </div>;
}
