import { useState, type ReactNode } from 'react';
import { Link, NavLink, useParams, useSearchParams } from 'react-router-dom';
import { Minus, PackageCheck, Plus } from 'lucide-react';
import { money } from '../../lib/api';
import { BannerCarousel, packBanner, shopBanners, wholesaleBanner } from '../storefront/BannerCarousel';
import { Failure, Page } from '../../components/Page';
import { imageAt, itemPrice, productPacks, useCart, useResource, type Banner, type Collection, type Product } from '../storefront/model';
import { blank, buttonPrimary, contentWidth, copy, kicker, notice, pageSection, underlinedLink } from '../storefront/styles';
import { collectionMatches, inCollection } from './collections';
import { CatalogControls } from './CatalogControls';
import { ProductGrid } from './ProductGrid';
import { ProductGallery } from './ProductGallery';

const option = 'inline-flex min-h-11 min-w-11 max-w-full items-center justify-center gap-2 rounded-md border border-[#979797] bg-white px-3 py-2 text-left text-sm leading-snug wrap-anywhere text-[#141414] motion-safe:transition-colors aria-pressed:border-[#111] aria-pressed:bg-[#111] aria-pressed:text-white';

export function CatalogPage({ banners }: { banners: Banner[] }) {
  const [search, setSearch] = useSearchParams();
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
  const collectionBanners = banners.filter((entry) => entry.placement === 'collection' && (!entry.collectionId || entry.collectionId === collection?.id));
  const collectionUrl = slug ? `/collections/${encodeURIComponent(slug)}` : '/shop';
  const summary = selectedPack === 1 ? 'Single pairs' : selectedPack === 3 ? 'Boxes of three' : collection?.description || 'Export-quality men’s trunks.';

  return <Page title={collection?.name ?? 'Shop trunks'} summary={summary}>
    {publishedCollections.length > 0 && <nav className="mb-5 flex min-w-0 items-center gap-5 overflow-x-auto border-b border-[#d4d4d4] sm:gap-7" aria-label="Collections">
      {[{ name: 'All styles', to: '/shop' }, ...publishedCollections.map((entry) => ({ name: entry.name, to: `/collections/${encodeURIComponent(entry.slug)}` }))].map(({ name, to }) => <NavLink className="inline-flex min-h-11 shrink-0 items-center border-b-2 border-transparent px-1 font-medium whitespace-nowrap text-[#555555] no-underline hover:text-[#171717] aria-[current=page]:border-[#1c1c1c] aria-[current=page]:font-semibold aria-[current=page]:text-[#171717]" to={to} key={to} end>{name}</NavLink>)}
    </nav>}
    <CatalogControls search={search} apply={setSearch} count={data.data ? products.length : undefined} />
    {data.error ? <Failure message={data.error} retry={data.retry} />
      : data.data ? products.length ? <ProductGrid products={products} pack={selectedPack} /> : <div className={`${blank} rounded-2xl`}>
        <h2 className="text-lg font-bold">{q || selectedPack ? 'No matching products' : 'The collection is being prepared'}</h2>
        {q || selectedPack ? <Link className={underlinedLink} to={collectionUrl}>Clear filters</Link>
          : slug && catalog.length > 0 ? <Link className={underlinedLink} to="/shop">Browse all underwear</Link>
            : <a className={underlinedLink} href="mailto:shop@comfortskinbd.com">Contact us about availability</a>}
      </div> : <p role="status">Loading products…</p>}
    <div className="mt-12 sm:mt-18"><BannerCarousel slides={[...collectionBanners, ...shopBanners]} label="Shop more" /></div>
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

function swatch(value: string) {
  const name = value.toLowerCase();
  if (name.includes('check')) return 'bg-[repeating-conic-gradient(#202020_0%_25%,#fff_0%_50%)] bg-size-[8px_8px]';
  if (name.includes('camo')) return 'bg-[radial-gradient(ellipse_at_25%_30%,#252b20_22%,transparent_24%),radial-gradient(ellipse_at_74%_74%,#777b4d_25%,#414832_27%)]';
  const shades = [
    ['burgundy','bg-[#622439]'], ['bright red','bg-[#bc172d]'], ['olive','bg-[#505637]'],
    ['navy','bg-[#14213c]'], ['charcoal','bg-[#454549]'], ['heather gray','bg-[#aaa9a7]'],
    ['light gray','bg-[#c4c3c2]'], ['beige','bg-[#d1b895]'], ['taupe','bg-[#a18a7e]'],
    ['tan','bg-[#bd9a7f]'], ['brown','bg-[#49332d]'], ['lilac','bg-[#c0b7da]'],
  ];
  const body = name.split(' with ')[0];
  return shades.find(([label]) => body.includes(label))?.[1] ?? 'bg-neutral-950';
}

function ProductContent({ product, initialColor }: { product: Product; initialColor: string | null }) {
  const { add } = useCart();
  const variants = product.variants ?? [];
  const available = variants.find((variant) => variant.availability > 0) ?? variants[0];
  const [color, setColor] = useState(() => variants.find((variant) => variant.color === (initialColor ?? imageAt(product, 0)?.color))?.color ?? available?.color ?? '');
  const [size, setSize] = useState('');
  const [pack, setPack] = useState(available?.pack ?? 1);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const colors = [...new Set(variants.filter((variant) => variant.pack === pack).map((variant) => variant.color))];
  const colorVariants = variants.filter((variant) => variant.color === color);
  const packs = [...new Set(variants.map((variant) => variant.pack))].sort((a, b) => a - b);
  const sizes = [...new Set(colorVariants.filter((variant) => variant.pack === pack).map((variant) => variant.size))];
  const chosen = colorVariants.find((variant) => variant.size === size && variant.pack === pack);
  const packPrices = colorVariants.filter((variant) => variant.pack === pack).map((variant) => variant.price);
  const price = chosen?.price ?? (packPrices.length ? Math.min(...packPrices) : itemPrice(product));
  const from = !chosen && new Set(packPrices).size > 1;
  const quantityLimit = Math.max(1, Math.min(99, chosen?.availability ?? 1));
  const orderQuantity = Math.min(quantity, quantityLimit);
  const category = typeof product.category === 'string' ? product.category : product.category?.name;

  function chooseColor(next: string) {
    setColor(next);
    setQuantity(1);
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
      image: (product.images ?? []).flatMap((_, index) => imageAt(product, index) ?? []).find((entry) => entry.color === chosen.color)?.url ?? imageAt(product, 0)?.url ?? '', size: chosen.size, color: chosen.color,
      pack: chosen.pack, price: chosen.price, quantity: orderQuantity, availability: chosen.availability,
    });
    setMessage(`${orderQuantity} × ${product.name}, size ${chosen.size}, added to your bag.`);
  }

  return <section className={pageSection}>
    <nav className="mb-5 flex flex-wrap items-center gap-[.6rem] text-[.88rem] text-[#555] [&_a]:underline [&_a]:underline-offset-[.2em]" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/shop">Men’s underwear</Link><span>/</span><span aria-current="page">{product.name}</span></nav>
    <div className="grid grid-cols-[minmax(0,520px)_minmax(0,560px)] justify-center items-start gap-[clamp(1rem,5vw,5.5rem)] max-md:grid-cols-1">
      <ProductGallery key={color + pack} product={product} color={color} pack={pack} />
      <div className="grid gap-4 leading-[1.55] max-[620px]:gap-[.9rem]">
        {category && <p className={`${kicker} text-[#555]`}>{category}</p>}
        <h1 className="font-display text-[clamp(2rem,4.4vw,4.85rem)] leading-[.97] font-[710] tracking-[-.055em] text-balance wrap-anywhere">{product.name}</h1>
        {!product.preview && typeof price === 'number' && <p className="text-[1.22rem] font-[750] tabular-nums">{from ? 'From ' : ''}{money(price)}</p>}
        {product.description && <p className="max-w-[58ch] text-[#444]">{product.description}</p>}
        {packs.length > 0 && <ProductChoices title="Pack">
          {packs.map((value) => <button className={option} key={value} type="button" aria-pressed={pack === value} onClick={() => {
            if (value === pack) return;
            const choices = variants.filter((variant) => variant.pack === value);
            const nextColor = choices.find((variant) => variant.color === color)?.color
              ?? choices.find((variant) => variant.availability > 0)?.color ?? choices[0]?.color ?? '';
            setPack(value);
            setColor(nextColor);
            setQuantity(1);
            setMessage('');
            if (!choices.some((variant) => variant.color === nextColor && variant.size === size)) setSize('');
          }}>{value === 1 ? 'Single pair' : `${value}-piece box`}</button>)}
        </ProductChoices>}
        {colors.length > 0 && <ProductChoices title={pack === 3 ? `Colour set · ${color}` : `Colour · ${color}`}>
          {colors.map((value) => <button type="button" key={value} aria-label={value} title={value} aria-pressed={color === value}
            className="inline-flex min-h-11 max-w-full items-center gap-2 rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-left text-xs font-semibold hover:border-black aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white"
            onClick={() => chooseColor(value)}>
            <span className={`size-5 shrink-0 rounded-sm border border-neutral-400 ${swatch(value)}`} aria-hidden="true" />
            <span>{value.replace(" with ", " · ").replace(/ Waistband$/, "")}</span>
          </button>)}
        </ProductChoices>}
        {pack === 3 && colors.length > 0 && <p className="text-xs text-neutral-600">Each set contains three pairs in the selected colour.</p>}
        {sizes.length > 0 && <ProductChoices title="Size" link={<details className="relative mt-1 w-fit max-w-full">
          <summary className={`${underlinedLink} cursor-pointer text-sm`}>Size guide</summary>
          <div className="absolute left-0 z-20 w-72 max-w-[calc(100vw-3rem)] rounded-md border border-neutral-300 bg-white p-3 text-sm leading-relaxed shadow-lg">
            <p className="max-h-40 overflow-y-auto whitespace-pre-wrap">{product.sizeGuide?.trim() || 'Measure around your waist where the waistband sits. Keep the tape level and snug. Sizing can vary by brand.'}</p>
            <Link className="mt-2 inline-block underline underline-offset-4" to={`/size-guide?product=${encodeURIComponent(product.slug)}`}>Full size guide</Link>
          </div>
        </details>}>
          {sizes.map((value) => <button className={option} key={value} type="button" aria-pressed={size === value} onClick={() => { setSize(value); setQuantity(1); setMessage(''); }}>{value}</button>)}
        </ProductChoices>}
        {product.preview && <div className="grid gap-2 rounded-2xl bg-[#f0f0f0] p-4">
          <h2 className="font-semibold">Catalog preview</h2>
          {!!product.packOptions?.length && <ul className="grid gap-1 text-sm tabular-nums">
            {product.packOptions.map(({ pack, price }) => <li key={pack} className="flex justify-between gap-3"><span>{pack === 1 ? 'Single pair' : `${pack}-piece box`}</span><strong>{money(price)}</strong></li>)}
          </ul>}
          <p className="text-sm text-[#505050]">Contact us for sizes and availability.</p>
          <a className={`${underlinedLink} w-fit text-sm font-semibold`} href={`mailto:shop@comfortskinbd.com?subject=${encodeURIComponent(`Availability for ${product.name}`)}`}>Contact Comfort Skin</a>
        </div>}
        {!product.preview && <p className="text-[.91rem] text-[#494949] [&_svg]:inline [&_svg]:align-[-.15em]" role="status">
          {chosen ? chosen.availability > 0 ? <><PackageCheck size={17} aria-hidden="true" /> In stock</> : 'This variant is out of stock.' : sizes.length > 0 ? 'Select a size to see availability.' : 'This style is currently unavailable.'}
        </p>}
        {sizes.length > 0 && <div className="grid gap-2">
          <span className="text-sm font-semibold" id="product-quantity">Quantity</span>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            <div className="flex items-center rounded border border-neutral-400" role="group" aria-labelledby="product-quantity">
              <button className="grid size-11 place-items-center disabled:text-neutral-400" aria-label="Decrease quantity" type="button" disabled={orderQuantity <= 1} onClick={() => setQuantity(orderQuantity - 1)}><Minus size={16} /></button>
              <output className="min-w-8 text-center text-sm tabular-nums">{orderQuantity}</output>
              <button className="grid size-11 place-items-center disabled:text-neutral-400" aria-label="Increase quantity" type="button" disabled={orderQuantity >= quantityLimit} onClick={() => setQuantity(orderQuantity + 1)}><Plus size={16} /></button>
            </div>
            <button className={`${buttonPrimary} min-w-0`} type="button" onClick={addSelection} disabled={!chosen || chosen.availability < 1}>{chosen && chosen.availability < 1 ? 'Out of stock' : 'Add to bag'}</button>
          </div>
        </div>}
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

export function ProductPage({ banners }: { banners: Banner[] }) {
  const { slug } = useParams();
  const [search] = useSearchParams();
  const result = useResource<Product>(slug ? `/products/${encodeURIComponent(slug)}` : undefined);
  if (!result.data) return <Page title="Product">
    {result.error ? <Failure message={result.error} retry={result.retry} /> : <p role="status">Loading product…</p>}
  </Page>;
  const product = result.data;
  const featured = banners.filter((banner) => banner.placement === 'collection' && (!banner.collectionId ||
    product.collections?.some((collection) => typeof collection !== 'string' && collection.id === banner.collectionId)));
  return <>
    <ProductContent key={`${product.id}-${search.get('color') ?? ''}`} product={product} initialColor={search.get('color')} />
    <div className={`${contentWidth} mb-12`}><BannerCarousel slides={[...featured, ...shopBanners]} label="More from Comfort Skin" /></div>
  </>;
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
    <div className="mt-12"><BannerCarousel slides={[packBanner, wholesaleBanner]} label="More ways to shop" /></div>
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
    <div className="mt-12"><BannerCarousel slides={shopBanners} label="Shopping guides" /></div>
  </Page>;
}
