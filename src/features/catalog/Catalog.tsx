import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Boxes, ChevronDown, PackageCheck, Ruler, Truck } from 'lucide-react';
import { money } from '../../lib/api';
import { CampaignBanner, BannerImage, bannerArtwork } from '../storefront/CampaignBanner';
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

function CatalogImage({ image, className, sizes = '(max-width: 767px) 96vw, 46vw', priority = false }: {
  image?: ProductImage; className?: string; sizes?: string; priority?: boolean;
}) {
  return image ? <img className={`block w-full ${className ?? ''}`} src={image.url} srcSet={responsiveMedia(image.url)} sizes={sizes} alt={image.alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" /> : null;
}

function ProductCard({ product }: { product: Product }) {
  const price = itemPrice(product);
  const image = imageAt(product, 0);
  const hasPriceRange = product.variants?.some((variant) => variant.price !== price);
  const soldOut = product.variants?.length && product.variants.every((variant) => variant.availability < 1);
  return <Link className="group min-w-0 no-underline" to={`/products/${encodeURIComponent(product.slug)}`}>
    {image && <div className="relative mb-3 aspect-[4/5] overflow-hidden bg-[#f2f1ee]">
      <CatalogImage className="absolute inset-0 h-full object-contain transition-transform duration-350 group-hover:scale-[1.035] motion-reduce:transition-none" image={image} sizes="(max-width: 767px) 46vw, (max-width: 1023px) 30vw, 24vw" />
    </div>}
    <h3 className="text-[clamp(.97rem,1.5vw,1.13rem)] leading-tight font-bold tracking-[-.027em] group-hover:underline group-hover:underline-offset-4">{product.name}</h3>
    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[.92rem] text-[#555]">
      {typeof price === 'number' && <p className="tabular-nums">{hasPriceRange ? 'From ' : ''}{money(price)}</p>}
      {!!soldOut && <p>Sold out</p>}
    </div>
  </Link>;
}

function ProductGrid({ products }: { products: Product[] }) {
  const columns = products.length < 3 ? 'max-w-[900px]' : products.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-3 lg:grid-cols-4';
  return <div className={`grid grid-cols-2 gap-x-[clamp(.65rem,1.7vw,1.5rem)] gap-y-[clamp(1.5rem,3.3vw,2.75rem)] ${columns}`}>
    {products.map((product) => <ProductCard key={product.id} product={product} />)}
  </div>;
}

function HomeHero({ banner, featured, hasProducts, empty }: { banner?: Banner; featured?: Product; hasProducts: boolean; empty: boolean }) {
  const artwork = bannerArtwork(banner);
  const featuredImage = featured && imageAt(featured, 0);
  const cta = banner?.cta || banner?.ctaLabel || banner?.ctaText;
  const body = banner?.body || (empty && !cta ? 'The online shop is getting ready. Contact us for product and availability questions.' : '');
  return <section className="bg-[#151514] text-white">
    <div className="mx-auto grid w-full max-w-[1640px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.32fr)]">
      <div className="flex flex-col justify-center px-[clamp(1rem,5.4vw,6rem)] py-[clamp(2.75rem,7.4vw,7.5rem)] motion-safe:transition-[opacity,translate] motion-safe:duration-500 motion-safe:starting:translate-y-3 motion-safe:starting:opacity-0">
        <h1 className="max-w-[15ch] font-display text-[clamp(3.15rem,6.75vw,7rem)] leading-[.92] font-extrabold tracking-[-.075em] text-balance wrap-anywhere">{banner?.headline || 'Men’s underwear'}</h1>
        {body && <p className="mt-5 max-w-[39ch] text-[clamp(1rem,1.55vw,1.2rem)] leading-[1.6] text-white/85">{body}</p>}
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 empty:hidden">
          {(cta || hasProducts) && <Link className={`${buttonWhite} group gap-3`} to={bannerLink(banner?.destination, '/shop')}>
            {cta || 'Shop underwear'} <ArrowRight className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" size={17} aria-hidden="true" />
          </Link>}
          {empty && !cta && <a className={`${buttonWhite} group gap-3`} href="mailto:shop@comfortskinbd.com">Contact Comfort Skin <ArrowRight className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" size={17} aria-hidden="true" /></a>}
        </div>
      </div>
      {artwork && <div className="relative aspect-square overflow-hidden bg-[#242421] sm:aspect-[4/3] md:aspect-auto md:min-h-[min(49vw,700px)]">
        <BannerImage banner={banner} hero />
      </div>}
      {!artwork && featured && featuredImage && <Link className="group relative flex min-h-[265px] items-end overflow-hidden bg-[#e9e7e3] no-underline md:min-h-[min(49vw,700px)]" to={`/products/${encodeURIComponent(featured.slug)}`}>
        <div className="relative aspect-[5/4] w-full md:static">
          <CatalogImage className="absolute inset-0 h-full object-contain p-6 pb-20 transition-transform duration-500 group-hover:scale-[1.03] md:p-10 md:pb-24 motion-reduce:transition-none" image={featuredImage} sizes="(max-width: 767px) 100vw, 56vw" priority />
        </div>
        <span className="absolute right-3.5 bottom-3.5 left-3.5 flex items-center justify-between gap-3 bg-white px-4 py-3 text-sm font-semibold text-[#141414] sm:right-5 sm:bottom-5 sm:left-auto sm:max-w-[75%]">
          {featured.name} <ArrowRight className="shrink-0" size={16} aria-hidden="true" />
        </span>
      </Link>}
      {!artwork && !featuredImage && <div className="relative aspect-[5/3] min-h-44 overflow-hidden bg-[#242421] md:aspect-auto md:min-h-[min(46vw,630px)]">
        <img className="absolute inset-0 h-full w-full object-cover" src="/brand/comfort-skin-fabric.webp" srcSet="/brand/comfort-skin-fabric-small.webp 640w, /brand/comfort-skin-fabric.webp 1440w" sizes="(max-width: 767px) 100vw, 56vw" alt="" fetchPriority="high" />
      </div>}
    </div>
  </section>;
}

function collectionMatches(value: string | Collection | undefined, slug: string, collection?: Collection) {
  if (!value) return false;
  return typeof value === 'string' ? value === slug || value === collection?.name : value.slug === slug || value.id === collection?.id;
}

function inCollection(product: Product, collection: Collection) {
  return product.collections?.some((entry) => collectionMatches(entry, collection.slug, collection)) || collectionMatches(product.category, collection.slug, collection);
}

const sectionTitle = 'font-display text-[clamp(2rem,4.7vw,4.25rem)] leading-none font-extrabold tracking-[-.065em] text-balance';

const shoppingHelp = [
  { title: 'Find your fit', description: 'Measure your waist and find sizing advice for your style.', to: '/size-guide', Icon: Ruler },
  { title: 'Delivery and returns', description: 'Get help with deliveries, exchanges and tracking in Bangladesh.', to: '/help', Icon: Truck },
  { title: 'Wholesale orders', description: 'Apply for a trade account and request a quote for bulk orders.', to: '/wholesale', Icon: Boxes },
];

export function HomePage({ banners }: { banners: Banner[] }) {
  const products = useResource<Product[]>('/products');
  const collections = useResource<Collection[]>('/collections');
  const catalog = products.data ?? [];
  const hero = banners.find((banner) => banner.placement === 'hero' || banner.placement === 'home');
  const featured = catalog.find((product) => !product.demo && imageAt(product, 0));
  const publishedCollections = collections.data?.filter((collection) => catalog.some((product) => inCollection(product, collection))) ?? [];
  return <>
    <HomeHero banner={hero} featured={featured} hasProducts={catalog.length > 0} empty={products.data?.length === 0} />
    {products.error && <section className={`${contentWidth} py-8`} aria-label="Catalog status"><Failure message={products.error} retry={products.retry} /></section>}
    {catalog.length > 0 && <section className={`${contentWidth} py-[clamp(2.5rem,6vw,5.5rem)]`}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h2 className={sectionTitle}>Shop the collection</h2>
        <Link className={`${underlinedLink} gap-2`} to="/shop">View all underwear <ArrowRight size={16} aria-hidden="true" /></Link>
      </header>
      <ProductGrid products={catalog.slice(0, 4)} />
    </section>}
    {publishedCollections.length > 0 && <section className="bg-[#f2f1ee]">
      <div className={`${contentWidth} py-[clamp(2.5rem,5vw,4.75rem)]`}>
        <h2 className={`${sectionTitle} mb-6`}>Shop by collection</h2>
        <ul className="grid gap-px border border-[#d9d8d4] bg-[#d9d8d4] md:grid-cols-2 lg:grid-cols-3">
          {publishedCollections.map((collection) => <li key={collection.id}>
            <Link className="flex h-full min-h-18 items-center justify-between gap-3 bg-white px-5 py-4 text-[1.05rem] font-bold no-underline hover:bg-[#faf9f7] hover:underline hover:underline-offset-4" to={`/collections/${encodeURIComponent(collection.slug)}`}>
              {collection.name}<ArrowRight className="shrink-0" size={18} aria-hidden="true" />
            </Link>
          </li>)}
        </ul>
      </div>
    </section>}
    <nav className={`${contentWidth} py-[clamp(1.6rem,4.3vw,3.6rem)]`} aria-label="Shopping help">
      <ul className="grid gap-3 md:grid-cols-3">
        {shoppingHelp.map(({ title, description, to, Icon }) => <li key={to}>
          <Link className="group grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 border border-[#e3e1dd] p-4 no-underline hover:border-[#141414] sm:p-5 motion-safe:transition-colors" to={to}>
            <Icon className="mt-0.5 shrink-0" size={21} strokeWidth={1.7} aria-hidden="true" />
            <span className="grid gap-1.5">
              <span className="font-semibold tracking-[-.02em] group-hover:underline group-hover:underline-offset-4">{title}</span>
              <span className="text-sm leading-relaxed text-[#555]">{description}</span>
            </span>
            <ArrowRight className="mt-0.5 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" size={17} aria-hidden="true" />
          </Link>
        </li>)}
      </ul>
    </nav>
  </>;
}

export function CatalogPage({ banners }: { banners: Banner[] }) {
  const [search, setSearch] = useSearchParams();
  const { hash } = useLocation();
  const { slug } = useParams();
  const data = useResource<Product[]>('/products');
  const collections = useResource<Collection[]>('/collections');
  const collection = collections.data?.find((entry) => entry.slug === slug);
  const q = (search.get('q') ?? '').trim();
  const query = q.toLowerCase();
  const sort = search.get('sort') ?? 'featured';
  const catalog = data.data ?? [];
  const publishedCollections = collections.data?.filter((entry) => catalog.some((product) => inCollection(product, entry))) ?? [];
  const collectionProducts = slug ? catalog.filter((product) => collection
    ? inCollection(product, collection)
    : product.collections?.some((entry) => collectionMatches(entry, slug)) || collectionMatches(product.category, slug)) : catalog;
  const products = collectionProducts.filter((product) => !query || [product.name, product.description, product.type,
    typeof product.category === 'string' ? product.category : product.category?.name,
    ...(product.collections ?? []).map((entry) => typeof entry === 'string' ? entry : entry.name),
    ...(product.variants ?? []).flatMap((variant) => [variant.color, variant.sku])]
    .some((value) => value?.toLowerCase().includes(query)));
  if (sort === 'low') products.sort((a, b) => (itemPrice(a) ?? 0) - (itemPrice(b) ?? 0));
  if (sort === 'high') products.sort((a, b) => (itemPrice(b) ?? 0) - (itemPrice(a) ?? 0));
  const collectionBanners = banners.filter((entry) => entry.placement === 'collection');
  const banner = collection && collectionBanners.find((entry) => entry.collectionId === collection.id)
    || collectionBanners.find((entry) => !entry.collectionId);
  const collectionUrl = slug ? `/collections/${encodeURIComponent(slug)}` : '/shop';
  const showFilters = collectionProducts.length > 0 || !!q || hash === '#shop-search';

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
    {publishedCollections.length > 0 && <nav className="mb-5 flex flex-wrap gap-2" aria-label="Collections">
      {[{ name: 'All underwear', to: '/shop' }, ...publishedCollections.map((entry) => ({ name: entry.name, to: `/collections/${encodeURIComponent(entry.slug)}` }))].map(({ name, to }) => <NavLink className="inline-flex min-h-11 items-center border border-[#d9d9d9] px-3.5 py-1.5 text-sm font-semibold no-underline hover:border-[#141414] aria-[current=page]:border-[#141414] aria-[current=page]:bg-[#141414] aria-[current=page]:text-white" to={to} key={to} end>{name}</NavLink>)}
    </nav>}
    {showFilters && <section className="mb-6 flex flex-wrap justify-between gap-x-6 gap-y-[.85rem] border-y border-[#d9d9d9] py-3.5" aria-label="Filter products">
      <form className="flex flex-wrap items-end gap-2 max-[520px]:grid max-[520px]:w-full max-[520px]:grid-cols-[minmax(0,1fr)_auto]" onSubmit={filter} key={search.toString()}>
        <label className={`${field} max-[520px]:col-span-full`}>Search
          <input className={`${fieldControl} min-[521px]:w-[min(280px,43vw)]`} id="shop-search" name="q" type="search" defaultValue={q} placeholder="Style, brand or color" />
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
    </section>}
    {data.error ? <Failure message={data.error} retry={data.retry} />
      : data.data ? products.length ? <ProductGrid products={products} /> : <div className={blank}>
        <h2 className="text-lg font-bold">{q ? 'No matching products' : 'Products are currently unavailable'}</h2>
        {q ? <Link className={underlinedLink} to={collectionUrl}>Clear search</Link>
          : slug && catalog.length > 0 ? <Link className={underlinedLink} to="/shop">Browse all underwear</Link>
            : <a className={underlinedLink} href="mailto:shop@comfortskinbd.com">Contact us about availability</a>}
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

const swatchColors: Partial<Record<string, string>> = { black: 'bg-[#121212]', white: 'bg-white', navy: 'bg-[#162542]', 'light gray': 'bg-[#bababa]', charcoal: 'bg-[#48494a]', red: 'bg-[#ba2633]', burgundy: 'bg-[#742438]', olive: 'bg-[#545a37]', beige: 'bg-[#d4c0a0]', lavender: 'bg-[#b8a8d7]' };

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
  const packPrices = colorVariants.filter((variant) => variant.pack === pack).map((variant) => variant.price);
  const price = chosen?.price ?? (packPrices.length ? Math.min(...packPrices) : itemPrice(product));
  const from = !chosen && new Set(packPrices).size > 1;
  const images = product.images ?? [];
  const category = typeof product.category === 'string' ? product.category : product.category?.name;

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
      {images.length > 0 && <div className={`grid gap-3 ${images.length > 1 ? 'md:grid-cols-[clamp(52px,6vw,82px)_minmax(0,1fr)]' : ''}`}>
        {images.length > 1 && <div className="order-2 flex flex-wrap gap-2 md:order-0 md:flex-col" role="group" aria-label="Product photos">
          {images.map((_, index) => <button className="w-15 border-2 border-transparent bg-[#f2f1ee] aria-pressed:border-[#141414] md:w-full" type="button" key={index} onClick={() => setPhoto(index)} aria-pressed={photo === index} aria-label={`View photo ${index + 1} of ${images.length}`}>
            <CatalogImage className="aspect-square object-contain" image={imageAt(product, index)} sizes="82px" />
          </button>)}
        </div>}
        <CatalogImage className="aspect-square bg-[#f2f1ee] object-contain" image={imageAt(product, photo)} priority />
      </div>}
      <div className="grid gap-4 leading-[1.55] max-[620px]:gap-[.9rem]">
        {category && <p className={`${kicker} text-[#555]`}>{category}</p>}
        <h1 className="font-display text-[clamp(2.5rem,5.2vw,5.4rem)] leading-[.95] font-extrabold tracking-[-.07em] text-balance">{product.name}</h1>
        {typeof price === 'number' && <p className="text-[1.22rem] font-[750] tabular-nums">{from ? 'From ' : ''}{money(price)}</p>}
        {product.description && <p className="max-w-[58ch] text-[#444]">{product.description}</p>}
        {colors.length > 0 && <ProductChoices title="Color">
          {colors.map((value) => <button className={option} key={value} type="button" aria-pressed={color === value} onClick={() => chooseColor(value)}>
            {swatchColors[value.toLowerCase()] && <span className={`inline-block size-3.5 rounded-full border border-[#888] ${swatchColors[value.toLowerCase()]}`} aria-hidden="true" />}{value}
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
          {chosen ? chosen.availability > 0 ? <><PackageCheck size={17} aria-hidden="true" /> In stock</> : 'This variant is out of stock.' : sizes.length > 0 ? 'Select a size to see availability.' : 'This style is currently unavailable.'}
        </p>
        {sizes.length > 0 && <button className={`${buttonPrimary} w-full`} type="button" onClick={addSelection} disabled={!chosen || chosen.availability < 1}>{chosen && chosen.availability < 1 ? 'Out of stock' : 'Add to bag'}</button>}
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
  const demoChart = import.meta.env.DEV && product?.demo;
  const guidance = product?.sizeGuide?.trim();
  return <Page title="Size guide" summary={product?.name}>
    <div className={copy}>
      {slug && !product && (result.error
        ? <Failure message={result.error} retry={result.retry} />
        : <p role="status">Loading size guidance…</p>)}
      {!slug && <>
        <h2 className="font-display text-2xl font-bold tracking-[-.035em]">Measure your waist</h2>
        <p>Wrap a soft measuring tape around your waist where the waistband will sit. Keep the tape level and close to your body without pulling it tight.</p>
        <p>Compare your measurement with the size guide on the product page. Sizing may vary by brand and style.</p>
      </>}
      {guidance && <p className="whitespace-pre-wrap">{guidance}</p>}
      {product && !demoChart && !guidance && <p>For help choosing a size for this style, email <a className="underline underline-offset-4" href="mailto:shop@comfortskinbd.com">shop@comfortskinbd.com</a>.</p>}
      {demoChart && <>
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
        <p>Demo catalog measurements.</p>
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
