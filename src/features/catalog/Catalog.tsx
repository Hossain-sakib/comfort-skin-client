import { CloseButton } from '../../components/CloseButton';
import { imageAt } from './images';
import { Preloader } from '../../components/Preloader';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Minus, PackageCheck, Plus } from 'lucide-react';
import { money } from '../../lib/api';
import { BannerCarousel, packBanner, shopBanners, wholesaleBanner } from '../storefront/BannerCarousel';
import { Failure, Page } from '../../components/Page';
import { contentLanguage, itemPrice, sellableVariants, useCart, useResource, type Banner, type Collection, type Product } from '../storefront/model';
import { blank, buttonOutline, buttonPrimary, contentWidth, copy, kicker, notice, pageSection, underlinedLink } from '../storefront/styles';
import { collectionMatches, inCollection } from './collections';
import { CatalogControls } from './CatalogControls';
import { CatalogImage, ProductGrid } from './ProductGrid';
import { WaistSizeChart } from './WaistSizeChart';
import { photoForColor, ProductGallery } from './ProductGallery';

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
  const catalog = data.data ?? [];
  const publishedCollections = collections.data?.filter((entry) => catalog.some((product) => inCollection(product, entry))) ?? [];
  const collectionProducts = slug ? catalog.filter((product) => collection
    ? inCollection(product, collection)
    : product.collections?.some((entry) => collectionMatches(entry, slug)) || collectionMatches(product.category, slug)) : catalog;
  const categoryFilter = search.get('category');
  const categories = [...new Map(catalog.flatMap(product =>
    product.category && typeof product.category !== 'string' ? [[product.category.slug, product.category] as const] : [],
  )).values()];
  const categoryProducts = categoryFilter
    ? collectionProducts.filter(product => collectionMatches(product.category, categoryFilter)) : collectionProducts;
  const products = categoryProducts.filter((product) => !query || [product.name, product.description, product.type,
    typeof product.category === 'string' ? product.category : product.category?.name,
    ...(product.collections ?? []).map((entry) => typeof entry === 'string' ? entry : entry.name),
    ...(product.variants ?? []).flatMap((variant) => [variant.brand, variant.color, variant.sku])]
    .some((value) => value?.toLowerCase().includes(query)));
  if (sort === 'low') products.sort((a, b) => (itemPrice(a) ?? 0) - (itemPrice(b) ?? 0));
  if (sort === 'high') products.sort((a, b) => (itemPrice(b) ?? 0) - (itemPrice(a) ?? 0));
  const collectionBanners = banners.filter((entry) => entry.placement === 'collection' && (!entry.collectionId || entry.collectionId === collection?.id));
  const collectionUrl = slug ? `/collections/${encodeURIComponent(slug)}` : '/shop';
  const summary = collection?.description;

  return <Page title={collection?.name ?? 'Shop fashion'} summary={summary} summaryLanguage={contentLanguage(summary)}>
    <div className="grid min-w-0 gap-4">
    {categories.length > 1 && <nav aria-label="Categories" className="flex flex-wrap gap-2 border-b border-neutral-200 pb-4">
      {[{ slug: '', name: 'All categories' }, ...categories].map(category => <button key={category.slug} type="button"
        className={option} aria-pressed={(categoryFilter ?? '') === category.slug} onClick={() => {
          const next = new URLSearchParams(search);
          if (category.slug) next.set('category', category.slug);
          else next.delete('category');
          next.delete('pack');
          setSearch(next);
        }}>{category.name}</button>)}
    </nav>}
    {publishedCollections.length > 0 && <nav className="flex min-w-0 flex-wrap items-center gap-2 border-b border-neutral-200 pb-4" aria-label="Collections">
      {[{ name: 'All styles', to: '/shop' }, ...publishedCollections.map((entry) => ({ name: entry.name, to: `/collections/${encodeURIComponent(entry.slug)}` }))].map(({ name, to }) => <NavLink className="inline-flex min-h-11 shrink-0 items-center rounded-sm border border-neutral-200 px-3 text-sm font-medium whitespace-nowrap text-neutral-700 no-underline hover:border-black aria-[current=page]:border-black aria-[current=page]:bg-black aria-[current=page]:text-white" to={to} key={to} end>{name}</NavLink>)}
    </nav>}
    <div className="min-w-0">
    <CatalogControls search={search} apply={setSearch} count={data.data ? products.length : undefined} />
    {data.error ? <Failure message={data.error} retry={data.retry} />
      : data.data ? products.length ? <ProductGrid products={products} /> : <div className={`${blank} rounded-2xl`}>
        <h2 className="text-lg font-bold">{q || categoryFilter ? 'No matching products' : 'The collection is being prepared'}</h2>
        {q || categoryFilter ? <Link className={underlinedLink} to={collectionUrl}>Clear filters</Link>
          : slug && catalog.length > 0 ? <Link className={underlinedLink} to="/shop">Browse all products</Link>
            : <a className={underlinedLink} href="mailto:shop@comfortskinbd.com">Contact us about availability</a>}
      </div> : <Preloader label="Loading products…" />}
    </div>
    </div>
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
    <div className="pt-1 pb-[.6rem] whitespace-pre-line text-[#555]">{children}</div>
  </details>;
}

function swatch(value: string) {
  const name = value.toLowerCase();
  if (name.includes('check')) return 'bg-[repeating-conic-gradient(#202020_0%_25%,#fff_0%_50%)] bg-size-[8px_8px]';
  if (name.includes('camo')) return 'bg-[radial-gradient(ellipse_at_25%_30%,#252b20_22%,transparent_24%),radial-gradient(ellipse_at_74%_74%,#777b4d_25%,#414832_27%)]';
  const shades = [
    ['royal blue','bg-[#244fb2]'], ['silver','bg-[#c2c7cb]'], ['dusty pink','bg-[#c3939c]'], ['forest green','bg-[#274a3d]'], ['mauve','bg-[#865476]'], ['peach','bg-[#e3ad90]'], ['cream','bg-[#e8ddc1]'], ['plum','bg-[#763d62]'], ['burgundy','bg-[#622439]'], ['red','bg-[#bc172d]'], ['olive','bg-[#505637]'],
    ['navy','bg-[#14213c]'], ['charcoal','bg-[#454549]'], ['heather gray','bg-[#aaa9a7]'],
    ['light gray','bg-[#c4c3c2]'], ['beige','bg-[#d1b895]'], ['taupe','bg-[#a18a7e]'],
    ['tan','bg-[#bd9a7f]'], ['brown','bg-[#49332d]'], ['chocolate','bg-[#49332d]'], ['lilac','bg-[#c0b7da]'],
  ];
  const body = name.split(' with ')[0];
  return shades.find(([label]) => body.includes(label))?.[1] ?? 'bg-neutral-950';
}

function SwatchSample({ color, className, bodyColor }: { color: string; className: string; bodyColor?: string | null }) {
  return <span className={`block shrink-0 rounded-sm border border-neutral-400 ${className} ${bodyColor ? '' : swatch(color)}`}
    style={bodyColor ? { backgroundColor: bodyColor } : undefined} aria-hidden="true" />;
}

function ProductContent({ product, initialColor }: { product: Product; initialColor: string | null }) {
  const { add } = useCart();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const purchaseOptions = useRef<HTMLDivElement>(null);
  const sizeGuide = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (hash !== '#purchase-options') return;
    const options = purchaseOptions.current;
    options?.focus({ preventScroll: true });
    options?.scrollIntoView({ block: 'start' });
  }, [hash]);
  const variants = sellableVariants(product);
  const available = variants.find(variant => variant.color === initialColor)
    ?? variants.find(variant => variant.availability > 0) ?? variants[0];
  const brands = [...new Set(variants.flatMap(variant => variant.brand ? [variant.brand] : []))];
  const [brand, setBrand] = useState(available?.brand ?? '');
  const [color, setColor] = useState(available?.color ?? '');
  const [size, setSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');
  const brandVariants = brand ? variants.filter(variant => variant.brand === brand) : variants;
  const colors = [...new Set(brandVariants.map(variant => variant.color))];
  const colorVariants = brandVariants.filter(variant => variant.color === color);
  const sizes = [...new Set(colorVariants.map(variant => variant.size))];
  const chosen = colorVariants.find(variant => variant.size === size);
  const availability = chosen?.availability;
  const prices = colorVariants.map(variant => variant.price);
  const price = chosen?.price ?? (prices.length ? Math.min(...prices) : itemPrice(product));
  const from = !chosen && new Set(prices).size > 1;
  const brandImages = brand ? product.images.filter(image => typeof image !== 'string'
    && (image.brand === brand || image.color?.startsWith(`${brand} · `))) : [];
  const gallery = brandImages.length ? { ...product, images: brandImages } : product;
  const displayColor = (value: string) => brand && value.startsWith(`${brand} · `) ? value.slice(brand.length + 3) : value;
  const colorPhoto = photoForColor(gallery.images.flatMap((_, index) => {
    const image = imageAt(gallery, index);
    return image && image.kind !== 'packaging' ? [image] : [];
  }), color);
  const quantityLimit = Math.max(1, Math.min(99, availability ?? 1));
  const orderQuantity = Math.min(quantity, quantityLimit);
  const swatchFor = (value: string) => {
    const variant = variants.find((item) => item.color === value);
    return { bodyColor: variant?.swatchBody };
  };
  const highlights = product.highlights?.split(/\r?\n/).map(line => line.trim()).filter(Boolean) ?? [];
  const category = typeof product.category === 'string' ? product.category : product.category?.name;

  function chooseColor(next: string) {
    setQuantity(1);
    setMessage('');
    setColor(next);
    if (!variants.some((variant) => variant.color === next && variant.size === size)) setSize('');
  }

  function addSelection(buyNow = false) {
    if (!chosen || !chosen.availability) return;
    add({
      variantId: chosen.id, name: product.name, slug: product.slug,
      image: colorPhoto?.url ?? imageAt(gallery, 0)?.url ?? '',
      size, color, pack: chosen.pack, price: chosen.price, quantity: orderQuantity, availability: chosen.availability,
    });
    if (buyNow) navigate('/checkout');
    else setMessage(`${orderQuantity} × ${product.name}, size ${size}, added to your cart.`);
  }

  return <section className={pageSection}>
    <nav className="mb-5 flex flex-wrap items-center gap-[.6rem] text-[.88rem] text-[#555] [&_a]:underline [&_a]:underline-offset-[.2em]" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/shop">Shop</Link><span>/</span><span aria-current="page">{product.name}</span></nav>
    <div className="grid w-full min-w-0 gap-4 md:grid-cols-2 lg:gap-6">
      <div className="min-w-0 rounded-md border border-neutral-200 bg-white" aria-label="Product gallery" role="region">
        <ProductGallery key={color} product={gallery} color={color} />
      </div>
      <div className="flex min-w-0 flex-col gap-4 rounded-md border border-neutral-200 bg-white p-4 leading-[1.55] md:p-6">
        {category && <p className={`${kicker} text-[#555]`}>{category}</p>}
        <h1 className="font-display text-[clamp(1.65rem,3.1vw,2.9rem)] leading-[1.1] font-[710] tracking-[-.055em] text-balance wrap-anywhere">{product.name}</h1>
        {!product.preview && typeof price === 'number' && <p className="text-[1.22rem] font-[750] tabular-nums">{from ? 'From ' : ''}{money(price)}</p>}
        {product.slug === 'boxer' && <p className="text-sm font-semibold">3 pieces per box</p>}
        <a className={underlinedLink} href="#product-details">View product details</a>
        <div ref={purchaseOptions} id="purchase-options" tabIndex={-1} className="grid scroll-mt-24 gap-4 outline-none">
          {brands.length > 0 && <ProductChoices title="Brand">
            {brands.map(value => <button className={option} key={value} type="button" aria-pressed={brand === value}
              onClick={() => {
                if (brand === value) return;
                const next = variants.filter(variant => variant.brand === value);
                setBrand(value);
                setColor((next.find(variant => variant.availability > 0) ?? next[0])?.color ?? '');
                setSize('');
                setQuantity(1);
                setMessage('');
              }}>{value}</button>)}
          </ProductChoices>}
          {colors.length > 0 && <ProductChoices title="Colour">
            {colors.map((value) => <button type="button" key={value} aria-label={displayColor(value)} title={displayColor(value)} aria-pressed={color === value}
              className="grid size-11 place-items-center rounded border border-neutral-300 bg-white hover:border-black aria-pressed:border-black aria-pressed:ring-1 aria-pressed:ring-black"
              onClick={() => chooseColor(value)}>
              <SwatchSample color={value} {...swatchFor(value)} className="size-6" />
            </button>)}
          </ProductChoices>}
          {color && colors.length > 0 && <figure className="flex min-w-0 items-center gap-3 rounded-md border border-neutral-200 p-2 md:hidden">
            {colorPhoto && <div className="size-28 shrink-0 overflow-hidden rounded-sm bg-neutral-50">
              <CatalogImage image={colorPhoto} className="h-full object-contain" sizes="112px" />
            </div>}
            <figcaption className="min-w-0 text-sm wrap-anywhere" aria-live="polite">
              <span className="block font-semibold">{displayColor(color)}</span>
              {!colorPhoto && <span className="text-neutral-600">Photo unavailable for this colour.</span>}
            </figcaption>
          </figure>}
          {sizes.length > 0 && <ProductChoices title="Size" link={<details ref={sizeGuide} className="relative mt-1 w-fit max-w-full">
            <summary className={`${underlinedLink} cursor-pointer text-sm`}>Size guide</summary>
            <div className="absolute left-0 z-20 w-72 max-w-[calc(100vw-3rem)] rounded-md border border-neutral-300 bg-white p-3 text-sm leading-relaxed shadow-lg">
              <div className="mb-2 flex items-center justify-between gap-2">
                <strong>Size guide</strong>
                <CloseButton label="Close size guide" onClose={() => {
                  if (!sizeGuide.current) return;
                  sizeGuide.current.open = false;
                  sizeGuide.current.querySelector('summary')?.focus();
                }} />
              </div>
              {product.sizeGuide?.trim() ? <p className="max-h-48 overflow-y-auto whitespace-pre-wrap">{product.sizeGuide.trim()}</p> : <WaistSizeChart />}
              <Link className="mt-2 inline-block underline underline-offset-4" to={`/size-guide?product=${encodeURIComponent(product.slug)}`}>Full size guide</Link>
            </div>
          </details>}>
            {sizes.map((value) => <button className={option} key={value} type="button" aria-pressed={size === value} onClick={() => { setSize(value); setQuantity(1); setMessage(''); }}>{value}</button>)}
          </ProductChoices>}
          {product.preview && <div className="grid gap-2 rounded-2xl bg-[#f0f0f0] p-4">
            <h2 className="font-semibold">Catalog preview</h2>
            <p className="text-sm text-[#505050]">Contact us for sizes and availability.</p>
            <a className={`${underlinedLink} w-fit text-sm font-semibold`} href={`mailto:shop@comfortskinbd.com?subject=${encodeURIComponent(`Availability for ${product.name}`)}`}>Contact Comfort Skin</a>
          </div>}
          {!product.preview && <p className="text-[.91rem] text-[#494949] [&_svg]:inline [&_svg]:align-[-.15em]" role="status">
            {availability !== undefined ? availability > 0 ? <><PackageCheck size={17} aria-hidden="true" /> In stock</> : 'This variant is out of stock.' : sizes.length > 0 ? 'Select a size to see availability.' : 'This style is currently unavailable.'}
          </p>}
          {sizes.length > 0 && <div className="grid gap-2">
            <span className="text-sm font-semibold" id="product-quantity">{product.slug === 'boxer' ? 'Boxes' : 'Quantity'}</span>
            <div className="flex w-fit items-center rounded border border-neutral-400" role="group" aria-labelledby="product-quantity">
              <button className="grid size-11 place-items-center disabled:text-neutral-400" aria-label="Decrease quantity" type="button" disabled={orderQuantity <= 1} onClick={() => setQuantity(orderQuantity - 1)}><Minus size={16} /></button>
              <output className="min-w-8 text-center text-sm tabular-nums">{orderQuantity}</output>
              <button className="grid size-11 place-items-center disabled:text-neutral-400" aria-label="Increase quantity" type="button" disabled={orderQuantity >= quantityLimit} onClick={() => setQuantity(orderQuantity + 1)}><Plus size={16} /></button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <button className={`${buttonOutline} w-full`} type="button" onClick={() => addSelection()} disabled={!availability}>{availability === 0 ? 'Out of stock' : 'Add to cart'}</button>
              {!product.preview && <button className={`${buttonPrimary} w-full`} type="button" disabled={!availability} onClick={() => addSelection(true)}>Buy now</button>}
            </div>
          </div>}
        </div>
        {message && <p role="status" className={notice}>{message} <Link className="underline underline-offset-[.2em]" to="/cart">View cart</Link></p>}
        <Link className={`${underlinedLink} w-fit text-sm font-semibold`} to="/wholesale?contact=1">Buy wholesale</Link>
      </div>
    </div>
    <section id="product-details" aria-labelledby="product-details-title" className="mt-6 scroll-mt-28 rounded-md border border-neutral-200 bg-white p-4 md:mt-8 md:p-6">
      <h2 id="product-details-title" className="text-xl font-bold tracking-tight md:text-2xl">Product details</h2>
      <div className="mt-4 grid gap-5 md:grid-cols-2 md:gap-8">
        <div className="min-w-0 space-y-4 text-[#444]">
          {product.description && <p lang={contentLanguage(product.description)} className="leading-relaxed whitespace-pre-line wrap-anywhere">{product.description}</p>}
          {product.slug === 'boxer' && <div>
            <h3 className="font-semibold text-black">What’s in the box</h3>
            <p className="mt-1">Three boxers in your selected brand, colour, and size.</p>
          </div>}
          {highlights.length > 0 && <div>
            <h3 className="font-semibold text-black">Highlights</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {highlights.map((line, index) => <li key={index} lang={contentLanguage(line)} className="wrap-anywhere">{line}</li>)}
            </ul>
          </div>}
        </div>
        <div className="min-w-0">
          {product.material && <ProductDetails title="Fabric"><span lang={contentLanguage(product.material)}>{product.material}</span></ProductDetails>}
          {product.fitNotes && <ProductDetails title="Fit and sizing">
            <p lang={contentLanguage(product.fitNotes)}>{product.fitNotes}</p>
            <Link className="mt-2 inline-block underline" to={`/size-guide?product=${encodeURIComponent(product.slug)}`}>View size guide</Link>
          </ProductDetails>}
          {product.care && <ProductDetails title="Care instructions"><span lang={contentLanguage(product.care)}>{product.care}</span></ProductDetails>}
          <ProductDetails title="Delivery and exchanges">
            <p>Orders ship within Bangladesh. Your delivery charge is shown at checkout.</p>
            <Link className="mt-2 inline-block underline" to="/help">Delivery and exchange information</Link>
          </ProductDetails>
        </div>
      </div>
    </section>
  </section>;
}

export function ProductPage({ banners }: { banners: Banner[] }) {
  const { slug } = useParams();
  const [search] = useSearchParams();
  const result = useResource<Product>(slug ? `/products/${encodeURIComponent(slug)}` : undefined);
  if (!result.data) return <Page title="Product">
    {result.error ? <Failure message={result.error} retry={result.retry} /> : <Preloader label="Loading product…" />}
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
  const guidance = product?.sizeGuide?.trim();
  return <Page title="Size guide" summary={product?.name}>
    <div className={copy}>
      {slug && !product && (result.error
        ? <Failure message={result.error} retry={result.retry} />
        : <Preloader label="Loading size guidance…" />)}
      {!slug && <>
        <h2 className="font-display text-2xl font-bold tracking-[-.035em]">Measure your waist</h2>
        <p lang="bn">কোমরের মাপ নিতে ফিতা সোজা রাখুন। বেশি টানবেন না।</p>
        <p lang="bn">পণ্যের পাতায় সাইজ চার্ট দেখে মাপ মিলিয়ে নিন। সব ব্র্যান্ড বা ডিজাইনের মাপ এক রকম হয় না।</p>
      </>}
      {guidance && <p className="whitespace-pre-wrap">{guidance}</p>}
      {(!slug || product) && !guidance && <WaistSizeChart />}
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
      <p lang="bn">অর্ডার করার সময় জেলা আর পুরো ঠিকানা লিখুন। পার্সেল কোথায় আছে দেখতে অর্ডার নম্বর ও ট্র্যাকিংয়ের তথ্য রেখে দিন।</p>
      <p><Link className={underlinedLink} to="/track">Track an order</Link></p>
      <h2 className="font-display text-xl font-bold">Returns and exchanges</h2>
      <p lang="bn">ফেরত পাঠানোর আগে নিয়ম দেখে নিন। স্বাস্থ্যবিধির কারণে খোলা বা পরা অন্তর্বাস ফেরত নেওয়ার ক্ষেত্রে কিছু সীমাবদ্ধতা আছে। ভুল বা নষ্ট পণ্য পেলে প্যাকেট আর অর্ডার নম্বর রেখে দিন।</p>
      <p lang="bn">ডেলিভারি বা ফেরত নিয়ে সহায়তার জন্য ইমেইল করুন <a className="underline" href="mailto:shop@comfortskinbd.com">shop@comfortskinbd.com</a>.</p>
    </section>
    <div className="mt-12"><BannerCarousel slides={shopBanners} label="Shopping guides" /></div>
  </Page>;
}
