import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ChevronDown, PackageCheck } from 'lucide-react';
import { money } from '../../lib/api';
import { CampaignBanner } from '../storefront/CampaignBanner';
import { Failure, Page } from '../../components/Page';
import { imageAt, itemPrice, productPacks, useCart, useResource, type Banner, type Collection, type Product } from '../storefront/model';
import { blank, buttonOutline, buttonPrimary, copy, field, fieldControl, kicker, notice, pageSection, underlinedLink } from '../storefront/styles';
import { collectionMatches, inCollection } from './collections';
import { CatalogImage, ProductArtworkPlaceholder, ProductGrid } from './ProductGrid';

const option = 'inline-flex min-h-11 min-w-11 max-w-full items-center justify-center gap-2 rounded-full border border-[#9e968e] bg-white px-3 py-2 text-left text-sm leading-snug wrap-anywhere text-[#141414] motion-safe:transition-colors aria-pressed:border-[#111] aria-pressed:bg-[#111] aria-pressed:text-white';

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
  const packFilter = search.get('pack');
  const selectedPack = packFilter === '1' || packFilter === '3' ? Number(packFilter) : undefined;
  const catalog = data.data ?? [];
  const publishedCollections = collections.data?.filter((entry) => catalog.some((product) => inCollection(product, entry))) ?? [];
  const collectionProducts = slug ? catalog.filter((product) => collection
    ? inCollection(product, collection)
    : product.collections?.some((entry) => collectionMatches(entry, slug)) || collectionMatches(product.category, slug)) : catalog;
  const packProducts = selectedPack === undefined ? collectionProducts : collectionProducts.filter((product) => productPacks(product).some((option) => option.pack === selectedPack));
  const products = packProducts.filter((product) => !query || [product.name, product.description, product.type,
    typeof product.category === 'string' ? product.category : product.category?.name,
    ...(product.collections ?? []).map((entry) => typeof entry === 'string' ? entry : entry.name),
    ...(product.variants ?? []).flatMap((variant) => [variant.color, variant.sku])]
    .some((value) => value?.toLowerCase().includes(query)));
  if (sort === 'low') products.sort((a, b) => (itemPrice(a, selectedPack) ?? 0) - (itemPrice(b, selectedPack) ?? 0));
  if (sort === 'high') products.sort((a, b) => (itemPrice(b, selectedPack) ?? 0) - (itemPrice(a, selectedPack) ?? 0));
  const collectionBanners = banners.filter((entry) => entry.placement === 'collection');
  const banner = collection && collectionBanners.find((entry) => entry.collectionId === collection.id)
    || collectionBanners.find((entry) => !entry.collectionId);
  const collectionUrl = slug ? `/collections/${encodeURIComponent(slug)}` : '/shop';
  const showFilters = collectionProducts.length > 0 || !!q || selectedPack !== undefined || hash === '#shop-search';

  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    const term = String(fields.get('q') ?? '').trim();
    const order = String(fields.get('sort') ?? 'featured');
    const pack = String(fields.get('pack') ?? '');
    if (term) next.set('q', term);
    if (order !== 'featured') next.set('sort', order);
    if (pack === '1' || pack === '3') next.set('pack', pack);
    setSearch(next);
  }
  return <Page title={collection?.name ?? 'Shop underwear'} summary={collection?.description || (selectedPack === 1 ? 'Single pairs' : selectedPack === 3 ? 'Boxes of three' : undefined)}>
    {banner && <CampaignBanner banner={banner} />}
    {publishedCollections.length > 0 && <nav className="mb-5 flex flex-wrap gap-2" aria-label="Collections">
      {[{ name: 'All underwear', to: '/shop' }, ...publishedCollections.map((entry) => ({ name: entry.name, to: `/collections/${encodeURIComponent(entry.slug)}` }))].map(({ name, to }) => <NavLink className="inline-flex min-h-11 items-center rounded-full border border-[#d9d9d9] px-3.5 py-1.5 text-sm font-semibold no-underline hover:border-[#141414] aria-[current=page]:border-[#141414] aria-[current=page]:bg-[#141414] aria-[current=page]:text-white" to={to} key={to} end>{name}</NavLink>)}
    </nav>}
    {showFilters && <section className="mb-6 flex flex-wrap justify-between gap-x-6 gap-y-[.85rem] border-y border-[#d9d9d9] py-3.5" aria-label="Filter products">
      <form className="flex flex-wrap items-end gap-2 max-[520px]:grid max-[520px]:w-full max-[520px]:grid-cols-[minmax(0,1fr)_auto]" onSubmit={filter} key={search.toString()}>
        <label className={`${field} max-[520px]:col-span-full`}>Search
          <input className={`${fieldControl} scroll-mt-24 min-[521px]:w-[min(280px,43vw)]`} id="shop-search" name="q" type="search" defaultValue={q} placeholder="Style, brand or color" />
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
        <label className={field}>Pack
          <select className={fieldControl} name="pack" defaultValue={selectedPack ?? ''}>
            <option value="">All packs</option>
            <option value="1">Single pair</option>
            <option value="3">Box of three</option>
          </select>
        </label>
        <button className={`${buttonOutline} rounded-full max-[520px]:col-span-full`} type="submit">Apply</button>
      </form>
      {data.data && <p className="self-center text-[.9rem] text-[#555]" role="status">{products.length} {products.length === 1 ? 'product' : 'products'}</p>}
    </section>}
    {data.error ? <Failure message={data.error} retry={data.retry} />
      : data.data ? products.length ? <ProductGrid products={products} pack={selectedPack} /> : <div className={`${blank} rounded-2xl`}>
        <h2 className="text-lg font-bold">{q || selectedPack ? 'No matching products' : 'The collection is being prepared'}</h2>
        {q || selectedPack ? <Link className={underlinedLink} to={collectionUrl}>Clear filters</Link>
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
      {images.length > 0 ? <div className={`grid gap-3 ${images.length > 1 ? 'md:grid-cols-[clamp(52px,6vw,82px)_minmax(0,1fr)]' : ''}`}>
        {images.length > 1 && <div className="order-2 flex flex-wrap gap-2 md:order-0 md:flex-col" role="group" aria-label="Product photos">
          {images.map((_, index) => <button className="w-15 border-2 border-transparent bg-[#f2f1ee] aria-pressed:border-[#141414] md:w-full" type="button" key={index} onClick={() => setPhoto(index)} aria-pressed={photo === index} aria-label={`View photo ${index + 1} of ${images.length}`}>
            <CatalogImage className="aspect-square object-contain" image={imageAt(product, index)} sizes="82px" />
          </button>)}
        </div>}
        <CatalogImage className="aspect-square rounded-2xl bg-[#f2f1ee] object-contain" image={imageAt(product, photo)} priority />
      </div> : <div className="relative aspect-[5/3] overflow-hidden rounded-2xl min-[621px]:aspect-square"><ProductArtworkPlaceholder name={product.name} /></div>}
      <div className="grid gap-4 leading-[1.55] max-[620px]:gap-[.9rem]">
        {category && <p className={`${kicker} text-[#555]`}>{category}</p>}
        <h1 className="font-display text-[clamp(2rem,4.25vw,4.65rem)] leading-[1.02] font-[790] tracking-[-.055em] text-balance wrap-anywhere">{product.name}</h1>
        {!product.preview && typeof price === 'number' && <p className="text-[1.22rem] font-[750] tabular-nums">{from ? 'From ' : ''}{money(price)}</p>}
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
        {product.preview && <div className="grid gap-2 rounded-2xl bg-[#f3f0eb] p-4">
          <h2 className="font-semibold">Catalog preview</h2>
          {!!product.packOptions?.length && <ul className="grid gap-1 text-sm tabular-nums">
            {product.packOptions.map(({ pack, price }) => <li key={pack} className="flex justify-between gap-3"><span>{pack === 1 ? 'Single pair' : `${pack}-piece box`}</span><strong>{money(price)}</strong></li>)}
          </ul>}
          <p className="text-sm text-[#554f48]">Ask us about sizes and availability for this style.</p>
          <a className={`${underlinedLink} w-fit text-sm font-semibold`} href={`mailto:shop@comfortskinbd.com?subject=${encodeURIComponent(`Availability for ${product.name}`)}`}>Contact Comfort Skin</a>
        </div>}
        {!product.preview && <p className="text-[.91rem] text-[#494949] [&_svg]:inline [&_svg]:align-[-.15em]" role="status">
          {chosen ? chosen.availability > 0 ? <><PackageCheck size={17} aria-hidden="true" /> In stock</> : 'This variant is out of stock.' : sizes.length > 0 ? 'Select a size to see availability.' : 'This style is currently unavailable.'}
        </p>}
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
