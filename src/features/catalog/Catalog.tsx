import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronDown, PackageCheck } from 'lucide-react';
import { money } from '../../lib/api';
import { CampaignBanner, BannerImage } from '../storefront/CampaignBanner';
import { Failure, Page } from '../../components/Page';
import {
  bannerLink, imageAt, itemPrice, responsiveMedia, useCart, useResource,
  type Banner, type Collection, type Product, type ProductImage,
} from '../storefront/model';
import {
  blank, buttonOutline, buttonPrimary, buttonWhite, contentWidth, copy,
  field, fieldControl, kicker, notice, pageSection, underlinedLink,
} from '../storefront/styles';

const option = 'inline-flex min-h-[45px] min-w-11 items-center justify-center gap-[.4rem] border border-[#888] bg-white px-[.72rem] py-[.45rem] text-[#141414] aria-pressed:border-[#111] aria-pressed:bg-[#111] aria-pressed:text-white';

function CatalogImage({ image, className }: { image?: ProductImage; className?: string }) {
  return image ? <img className={`block w-full ${className ?? ''}`} src={image.url} srcSet={responsiveMedia(image.url)} sizes="(max-width: 620px) 96vw, 46vw" alt={image.alt} loading="lazy" decoding="async" /> : null;
}

function ProductCard({ product }: { product: Product }) {
  const price = itemPrice(product);
  return <Link className="group min-w-0 no-underline" to={`/products/${encodeURIComponent(product.slug)}`}>
    <div className="grid aspect-[10/11] place-items-center overflow-hidden bg-[#f0f0f0]">
      <CatalogImage className="h-full object-cover transition-transform duration-350 group-hover:scale-[1.035] motion-reduce:transition-none" image={imageAt(product, 0)} />
    </div>
    <h3 className="mt-[.65rem] text-[1.08rem] font-[750] tracking-[-.025em]">{product.name}</h3>
    {typeof price === 'number' && <p className="mt-1 text-[.92rem] text-[#555]">From {money(price)}</p>}
  </Link>;
}

function ProductGrid({ products }: { products: Product[] }) {
  return <div className="grid grid-cols-3 gap-x-[clamp(.55rem,1.6vw,1.3rem)] gap-y-6 max-[620px]:grid-cols-2">
    {products.map((product) => <ProductCard key={product.id} product={product} />)}
  </div>;
}

export function HomePage({ banners }: { banners: Banner[] }) {
  const products = useResource<Product[]>('/products');
  const collections = useResource<Collection[]>('/collections');
  const hero = banners.find((banner) => banner.placement === 'hero' || banner.placement === 'home');
  const hasImage = !!(hero?.desktopImage || hero?.desktopImageUrl || hero?.mobileImage || hero?.mobileImageUrl);
  const heroBackground = hasImage
    ? 'min-h-[clamp(450px,55vw,770px)] items-end bg-[#262626] max-[620px]:min-h-0 max-[620px]:pt-[min(100vw,520px)] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-[linear-gradient(90deg,#000b_0%,#0006_35%,transparent_74%)] max-[620px]:before:bottom-auto max-[620px]:before:h-[min(100vw,520px)] max-[620px]:before:bg-[linear-gradient(0deg,#262626,transparent_32%)]'
    : 'min-h-[clamp(340px,35vw,540px)] items-center bg-[#101010]';
  const heroPadding = hasImage ? 'pt-16 pb-[clamp(2.4rem,5.4vw,6rem)] max-[620px]:pt-0 max-[620px]:pb-[2.15rem]' : 'py-[clamp(3.25rem,8vw,7rem)] text-center';
  const collection = collections.data?.[0];
  return <>
    <section className={`relative isolate flex overflow-hidden text-white ${heroBackground}`}>
      <BannerImage banner={hero} hero />
      <div className={`${contentWidth} ${heroPadding}`}>
        <p className={kicker}>Comfort Skin</p>
        <h1 className={`mt-3 font-display text-[clamp(2.85rem,8.2vw,8.6rem)] leading-[.91] font-extrabold tracking-[-.075em] text-balance max-[620px]:text-[clamp(3.25rem,14vw,5.3rem)] ${hasImage ? 'max-w-[10.5ch]' : 'mx-auto max-w-[14ch]'}`}>{hero?.headline || 'Everyday starts here.'}</h1>
        <p className={`mt-5 mb-6 max-w-[37ch] leading-[1.55] ${hasImage ? '' : 'mx-auto'}`}>{hero?.body || 'Underwear designed for the daily rotation.'}</p>
        <a className={buttonWhite} href={bannerLink(hero?.destination, '/shop')}>
          {hero?.cta || hero?.ctaLabel || hero?.ctaText || 'Shop underwear'}
        </a>
      </div>
    </section>
    <section className={`${contentWidth} py-[clamp(2.7rem,6.2vw,6rem)]`}>
      <header className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className={`${kicker} mb-[.45rem]`}>The collection</p>
          <h2 className="font-display text-[clamp(2rem,4.6vw,4.5rem)] leading-none font-extrabold tracking-[-.065em]">In rotation</h2>
        </div>
        <Link className={underlinedLink} to="/shop">Shop all</Link>
      </header>
      {products.error ? <Failure message={products.error} retry={products.retry} /> : products.data
        ? products.data.length ? <ProductGrid products={products.data.slice(0, 3)} /> : <p className={blank}>Products are currently unavailable.</p>
        : <p role="status">Loading products…</p>}
    </section>
    <section className="bg-[#101010] text-white">
      <div className={`${contentWidth} grid justify-items-start gap-[1.15rem] py-[clamp(2rem,5vw,5rem)]`}>
        <h2 className="font-display text-[clamp(2.65rem,6.4vw,6rem)] leading-[.95] font-extrabold tracking-[-.075em] text-balance">{collection?.name ?? 'Find your fit'}</h2>
        <p className="max-w-[42ch] leading-[1.55]">{collection?.description || 'Measure your waist and see how to read the size guide.'}</p>
        <Link className={buttonWhite} to={collection ? `/collections/${encodeURIComponent(collection.slug)}` : '/size-guide'}>
          {collection ? 'Explore the collection' : 'View size guide'}
        </Link>
      </div>
    </section>
  </>;
}

function collectionMatches(value: string | Collection | undefined, slug: string, collection?: Collection) {
  if (!value) return false;
  return typeof value === 'string' ? value === slug || value === collection?.name : value.slug === slug || value.id === collection?.id;
}

export function CatalogPage({ banners }: { banners: Banner[] }) {
  const [search, setSearch] = useSearchParams();
  const { slug } = useParams();
  const data = useResource<Product[]>(slug ? `/products?collection=${encodeURIComponent(slug)}` : '/products');
  const collections = useResource<Collection[]>('/collections');
  const collection = collections.data?.find((entry) => entry.slug === slug);
  const q = (search.get('q') ?? '').trim();
  const sort = search.get('sort') ?? 'featured';
  const products = (data.data ?? []).filter((product) => {
    const inCollection = !slug || !product.collections || product.collections.some((entry) => collectionMatches(entry, slug, collection)) || collectionMatches(product.category, slug, collection);
    return inCollection && (!q || [product.name, product.description, product.type,
      typeof product.category === 'string' ? product.category : product.category?.name]
      .some((value) => value?.toLowerCase().includes(q.toLowerCase())));
  });
  if (sort === 'low') products.sort((a, b) => (itemPrice(a) ?? 0) - (itemPrice(b) ?? 0));
  if (sort === 'high') products.sort((a, b) => (itemPrice(b) ?? 0) - (itemPrice(a) ?? 0));
  const banner = banners.find((entry) => entry.placement === 'collection' && (!entry.collectionId || entry.collectionId === collection?.id));
  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    const term = String(fields.get('q') ?? '').trim();
    const order = String(fields.get('sort') ?? 'featured');
    if (term) next.set('q', term);
    if (order !== 'featured') next.set('sort', order);
    setSearch(next);
  }
  return <Page title={collection?.name ?? 'Shop underwear'} summary={collection?.description}>
    {banner && <CampaignBanner banner={banner} />}
    <section className="mb-[1.4rem] flex flex-wrap justify-between gap-x-6 gap-y-[.85rem] border-y border-[#d9d9d9] py-3" aria-label="Filter products">
      <form className="flex flex-wrap items-end gap-2" onSubmit={filter} key={search.toString()}>
        <label className={field}>Search
          <input className={`${fieldControl} max-w-[min(225px,73vw)]`} id="shop-search" name="q" type="search" defaultValue={q} placeholder="Search styles" />
        </label>
        <label className={field}>Sort
          <span className="relative block">
            <select className={`${fieldControl} appearance-none pr-8`} name="sort" defaultValue={sort}>
              <option value="featured">Featured</option>
              <option value="low">Price low to high</option>
              <option value="high">Price high to low</option>
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" size={14} aria-hidden="true" />
          </span>
        </label>
        <button className={buttonOutline} type="submit">Apply</button>
      </form>
      {data.data && <p className="self-center text-[.9rem] text-[#555]" role="status">{products.length} {products.length === 1 ? 'product' : 'products'}</p>}
    </section>
    {(collections.data?.length ?? 0) > 0 && !slug && <nav className="mb-4 flex flex-wrap gap-[.9rem] border-b border-[#d9d9d9]" aria-label="Collections">
      {collections.data?.map((entry) => <Link className="flex min-h-11 items-center px-[.35rem] py-[.1rem] no-underline aria-[current=page]:border-b-2 aria-[current=page]:border-[#111] aria-[current=page]:font-[750]" key={entry.id} to={`/collections/${encodeURIComponent(entry.slug)}`}>{entry.name}</Link>)}
    </nav>}
    {data.error ? <Failure message={data.error} retry={data.retry} />
      : data.data ? products.length ? <ProductGrid products={products} /> : <div className={blank}>
        <p>No products matched your search.</p>
        {q && <Link className={underlinedLink} to={slug ? `/collections/${encodeURIComponent(slug)}` : '/shop'}>Clear search</Link>}
      </div> : <p role="status">Loading products…</p>}
  </Page>;
}

function ProductChoices({ title, children, link }: { title: string; children: ReactNode; link?: ReactNode }) {
  return <fieldset className="min-w-0">
    <legend className="mb-[.45rem] text-[.88rem] font-[670]">{title}</legend>
    <div className="flex flex-wrap gap-[.55rem]">{children}</div>
    {link}
  </fieldset>;
}

function ProductDetails({ title, children }: { title: string; children: ReactNode }) {
  return <details className="border-t border-[#d9d9d9] py-[.65rem] leading-[1.55] last:border-b">
    <summary className="min-h-[35px] cursor-pointer py-[.35rem] font-[680]">{title}</summary>
    <p className="pt-1 pb-[.6rem] text-[#555]">{children}</p>
  </details>;
}

const swatchColors: Partial<Record<string, string>> = { black: 'bg-[#121212]', white: 'bg-white' };

function ProductContent({ product }: { product: Product }) {
  const { add } = useCart();
  const variants = product.variants ?? [];
  const available = variants.find((variant) => variant.availability > 0) ?? variants[0];
  const [color, setColor] = useState(available?.color ?? '');
  const [size, setSize] = useState('');
  const [pack, setPack] = useState(available?.pack ?? 1);
  const [photo, setPhoto] = useState(0);
  const [message, setMessage] = useState('');
  const colors = [...new Set(variants.map((variant) => variant.color))];
  const colorVariants = variants.filter((variant) => variant.color === color);
  const packs = [...new Set(colorVariants.map((variant) => variant.pack))].sort((a,b) => a-b);
  const sizes = [...new Set(colorVariants.filter((variant) => variant.pack === pack).map((variant) => variant.size))];
  const chosen = colorVariants.find((variant) => variant.size === size && variant.pack === pack);
  const price = chosen?.price ?? colorVariants.find((variant) => variant.pack === pack)?.price ?? itemPrice(product);
  const images = product.images ?? [];

  function chooseColor(next: string) {
    setColor(next);
    const eligible = variants.filter((variant) => variant.color === next);
    const nextPack = eligible.find((variant) => variant.pack === pack)?.pack ?? eligible[0]?.pack ?? 1;
    if (!eligible.some((variant) => variant.pack === nextPack && variant.size === size)) setSize('');
    setPack(nextPack);
    setMessage('');
  }

  function addSelection() {
    if (!chosen || chosen.availability < 1) return;
    add({
      variantId: chosen.id, name: product.name, slug: product.slug,
      image: imageAt(product, 0)?.url ?? '', size: chosen.size, color: chosen.color,
      pack: chosen.pack, price: chosen.price, quantity: 1, availability: chosen.availability,
    });
    setMessage(`${product.name}, size ${chosen.size} added to your bag.`);
  }

  return <section className={pageSection}>
    <nav className="mb-5 flex flex-wrap items-center gap-[.6rem] text-[.88rem] text-[#555] [&_a]:underline [&_a]:underline-offset-[.2em]" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/shop">Men’s underwear</Link><span>/</span><span aria-current="page">{product.name}</span></nav>
    <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start gap-[clamp(1rem,5vw,5.5rem)] max-[620px]:grid-cols-1">
      <div className="grid grid-cols-[76px_minmax(0,1fr)] gap-3 max-[880px]:grid-cols-[51px_minmax(0,1fr)] max-[620px]:grid-cols-1">
        <div className="flex flex-col items-stretch gap-[.55rem] max-[620px]:order-2 max-[620px]:flex-row" aria-label="Product photos">
          {images.map((_, index) => <button className="border border-transparent bg-[#f2f2f2] aria-pressed:border-2 aria-pressed:border-[#141414] max-[620px]:w-[63px]" type="button" key={index} onClick={() => setPhoto(index)} aria-pressed={photo === index} aria-label={`View ${imageAt(product,index)?.alt ?? `photo ${index + 1}`}`}>
            <CatalogImage className="aspect-square object-cover" image={imageAt(product, index)} />
          </button>)}
        </div>
        <CatalogImage className="aspect-square bg-[#f0f0f0] object-cover" image={imageAt(product, photo)} />
      </div>
      <div className="grid gap-4 leading-[1.55] max-[620px]:gap-[.9rem]">
        <p className={kicker}>Comfort Skin</p>
        <h1 className="font-display text-[clamp(2.5rem,5.2vw,5.4rem)] leading-[.95] font-extrabold tracking-[-.07em] text-balance">{product.name}</h1>
        {typeof price === 'number' && <p className="text-[1.22rem] font-[750] tabular-nums">{money(price)}</p>}
        <p>{product.description}</p>
        {colors.length > 0 && <ProductChoices title="Color">
          {colors.map((value) => <button className={option} key={value} type="button" aria-pressed={color === value} onClick={() => chooseColor(value)}>
            <span className={`inline-block size-3.5 rounded-full border border-[#888] ${swatchColors[value.toLowerCase()] ?? 'bg-[#777]'}`} aria-hidden="true" />{value}
          </button>)}
        </ProductChoices>}
        {packs.length > 0 && <ProductChoices title="Pack">
          {packs.map((value) => <button className={option} key={value} type="button" aria-pressed={pack === value} onClick={() => {
            setPack(value);
            setMessage('');
            if (!colorVariants.some((variant) => variant.pack === value && variant.size === size)) setSize('');
          }}>{value === 1 ? 'Single' : `${value} pack`}</button>)}
        </ProductChoices>}
        {sizes.length > 0 && <ProductChoices title="Size" link={<Link className={underlinedLink} to={`/size-guide?product=${encodeURIComponent(product.slug)}`}>View size guide</Link>}>
          {sizes.map((value) => <button className={option} key={value} type="button" aria-pressed={size === value} onClick={() => { setSize(value); setMessage(''); }}>{value}</button>)}
        </ProductChoices>}
        <p className="text-[.91rem] text-[#494949] [&_svg]:inline [&_svg]:align-[-.15em]" role="status">
          {chosen ? chosen.availability > 0 ? <><PackageCheck size={17} aria-hidden="true" /> In stock</> : 'This variant is out of stock.' : 'Select a size to see availability.'}
        </p>
        <button className={`${buttonPrimary} w-full`} type="button" onClick={addSelection} disabled={!chosen || chosen.availability < 1}>{chosen && chosen.availability < 1 ? 'Out of stock' : 'Add to bag'}</button>
        {message && <p role="status" className={notice}>{message} <Link className="underline underline-offset-[.2em]" to="/cart">View bag</Link></p>}
        <div>
          {product.material && <ProductDetails title="Fabric">{product.material}</ProductDetails>}
          {product.care && <ProductDetails title="Care">{product.care}</ProductDetails>}
          <ProductDetails title="Delivery and exchanges">Orders ship within Bangladesh. <Link className="underline" to="/help">Check delivery and exchange information.</Link></ProductDetails>
        </div>
      </div>
    </div>
  </section>;
}

export function ProductPage() {
  const { slug } = useParams();
  const result = useResource<Product>(slug ? `/products/${encodeURIComponent(slug)}` : undefined);
  if (!result.data) return <Page title="Product">
    {result.error ? <Failure message={result.error} retry={result.retry} /> : <p role="status">Loading product…</p>}
  </Page>;
  return <ProductContent key={result.data.id} product={result.data} />;
}

export function SizeGuide() {
  const [search] = useSearchParams();
  const slug = search.get('product');
  const result = useResource<Product>(slug ? `/products/${encodeURIComponent(slug)}` : undefined);
  const product = result.data;
  const measurements = !slug || product?.demo;
  return <Page title="Size guide" summary={product ? `Measurements and fit guidance for ${product.name}.` : undefined}>
    <div className={copy}>
      {slug && !product && (result.error
        ? <Failure message={result.error} retry={result.retry} />
        : <p role="status">Loading size guidance…</p>)}
      {product?.sizeGuide && <p className="whitespace-pre-wrap">{product.sizeGuide}</p>}
      {product && !measurements && !product.sizeGuide && <p>Size guidance is unavailable for this style.</p>}
      {measurements && <>
        {!product?.sizeGuide && <p>Measure around the waist where the waistband will sit. Keep the tape level and relaxed.</p>}
        <div className="overflow-auto">
        <table className="w-full border-collapse text-left [&_td]:leading-[1.4] [&_th]:text-[.9rem] [&_th]:text-[#3b3b3b] [&_:is(th,td)]:border-b [&_:is(th,td)]:border-[#d9d9d9] [&_:is(th,td)]:px-3 [&_:is(th,td)]:py-[.8rem] [&_:is(th,td)]:align-top">
          <caption className="sr-only">Demo men’s underwear waist measurements</caption>
          <thead><tr><th scope="col">Size</th><th scope="col">Waist in cm</th><th scope="col">Waist in inches</th></tr></thead>
          <tbody>
            <tr><th scope="row">S</th><td>71–76</td><td>28–30</td></tr>
            <tr><th scope="row">M</th><td>81–86</td><td>32–34</td></tr>
            <tr><th scope="row">L</th><td>91–97</td><td>36–38</td></tr>
            <tr><th scope="row">XL</th><td>102–107</td><td>40–42</td></tr>
          </tbody>
        </table>
        </div>
        <p>Measurements are for the demo catalog. Confirm the final garment measurements before selling.</p>
      </>}
      <div><Link className={buttonPrimary} to={product ? `/products/${encodeURIComponent(product.slug)}` : '/shop'}>
        {product ? 'Back to product' : 'Shop underwear'}
      </Link></div>
    </div>
  </Page>;
}

export function StoreInfo() {
  return <Page title="Delivery and returns">
    <section className={copy}>
      <h2 className="font-display text-xl font-bold">Delivery in Bangladesh</h2>
      <p>Enter your district and delivery address at checkout. Keep your order reference and tracking access details to check the shipment status.</p>
      <p><Link className={underlinedLink} to="/track">Track an order</Link></p>
      <h2 className="font-display text-xl font-bold">Returns and exchanges</h2>
      <p>Check eligibility before returning underwear. Opened or worn underwear is subject to hygiene restrictions. If an item arrives damaged or incorrect, retain the packaging and the order reference.</p>
      <p>For help with delivery or returns, email <a className="underline" href="mailto:shop@comfortskinbd.com">shop@comfortskinbd.com</a>.</p>
    </section>
  </Page>;
}
