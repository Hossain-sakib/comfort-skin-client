import { imageAt, responsiveMedia } from './images';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Images } from 'lucide-react';
import { money } from '../../lib/api';
import { buttonPrimary } from '../storefront/styles';
import { itemPrice, productPacks, type Product, type ProductImage } from '../storefront/model';

type ImageProps = { image?: ProductImage; className?: string; sizes?: string; priority?: boolean };

export function CatalogImage({ image, ...props }: ImageProps) {
  return image ? <CatalogPhoto key={image.url} image={image} {...props} /> : null;
}

function CatalogPhoto({ image, className, sizes = '(max-width: 767px) 96vw, 46vw', priority = false }: Omit<ImageProps, 'image'> & { image: ProductImage }) {
  const [state, setState] = useState<'responsive' | 'original' | 'unavailable'>('responsive');
  const srcSet = state === 'responsive' ? responsiveMedia(image.url) : undefined;
  const layout = `block w-full ${className ?? ''}`;
  if (state === 'unavailable') return <div className={`relative min-h-16 ${layout}`}><ProductArtworkPlaceholder label="Photo unavailable" /></div>;

  return <img key={state} className={layout} src={image.url} srcSet={srcSet} sizes={srcSet ? sizes : undefined}
    alt={image.alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async"
    onError={event => setState(srcSet && event.currentTarget.currentSrc !== event.currentTarget.src ? 'original' : 'unavailable')} />;
}

export function ProductArtworkPlaceholder({ label = 'Photo pending' }: { label?: string } = {}) {
  return <div className="absolute inset-0 grid content-center justify-items-center gap-2 bg-neutral-100 text-neutral-600">
    <Images strokeWidth={1.4} size={26} aria-hidden="true" />
    <span className="text-xs font-medium">{label}</span>
  </div>;
}

export function ProductCard({ product, pack }: { product: Product; pack?: number }) {
  const price = itemPrice(product, pack);
  const image = product.images?.map((_, index) => imageAt(product, index)).find(Boolean);
  const hasPriceRange = productPacks(product).some((variant) => (pack === undefined || variant.pack === pack) && variant.price !== price);
  const purchasable = product.variants?.some(variant => variant.pack === 1 && variant.availability > 0);
  const soldOut = Boolean(product.variants?.length) && !purchasable;
  const productUrl = `/products/${encodeURIComponent(product.slug)}${pack ? `?pack=${pack}` : ''}`;
  return <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-md border border-neutral-200 bg-white">
    <Link className="group grid flex-1 min-w-0 grid-rows-[auto_1fr] text-neutral-950 no-underline outline-offset-[-3px] focus-visible:outline-2 focus-visible:outline-neutral-950" to={productUrl}>
      <div className="relative aspect-square overflow-hidden bg-neutral-100">
        {image ? <CatalogImage className="absolute inset-0 h-full object-contain mix-blend-multiply" image={image} sizes="(max-width: 1023px) 48vw, 32vw" />
          : <ProductArtworkPlaceholder />}
      </div>
      <div className="flex min-w-0 flex-col items-start gap-1.5 p-2.5 sm:p-3">
        <h3 className="text-[clamp(.875rem,1.3vw,1.0625rem)] leading-snug font-semibold tracking-tight wrap-anywhere underline-offset-4 group-hover:underline">{product.name}</h3>
        <div className="mt-auto flex w-full flex-wrap items-baseline justify-between gap-x-2 gap-y-1 pt-0.5">
          {typeof price === 'number' && <p className="text-sm font-semibold tabular-nums sm:text-base">
            {hasPriceRange && <span className="mr-1 text-xs font-normal text-neutral-600">From</span>}{money(price)}
          </p>}
          {product.preview ? <p className="text-xs text-neutral-600">Preview</p> : !!soldOut && <p className="text-xs text-neutral-600">Sold out</p>}
        </div>
      </div>
    </Link>
    {!product.preview && purchasable && <Link className={`${buttonPrimary} w-full rounded-none! px-2 text-xs uppercase tracking-wide outline-offset-[-4px] focus-visible:outline-white sm:text-sm`} to={productUrl + '#purchase-options'}
      aria-label={`Buy now: ${product.name}`}>Buy now</Link>}
  </article>;
}

export function ProductGrid({ products, pack }: { products: Product[]; pack?: number }) {
  return <div className="grid grid-cols-2 gap-x-[clamp(.75rem,1.8vw,1.75rem)] gap-y-[clamp(1.5rem,3vw,2.5rem)] lg:grid-cols-3">
    {products.map((product) => <ProductCard key={product.id} product={product} pack={pack} />)}
  </div>;
}
