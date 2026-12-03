import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CircleAlert, PackageCheck } from 'lucide-react';
import { money } from './api';
import {
  bannerLink, imageAt, itemPrice, responsiveMedia, useCart, useResource,
  type Banner, type Collection, type Product, type ProductImage,
} from './shop';

export function Failure({ message, retry }: { message: string; retry?: () => void }) {
  return <div className="shop-stack shop-stack--small">
    <p className="shop-notice shop-notice--error" role="alert"><CircleAlert size={16} aria-hidden="true" /> {message}</p>
    {retry && <button className="shop-button shop-button--outline" onClick={retry} type="button">Try again</button>}
  </div>;
}

export function Page({ title, children, summary }: { title: string; children: ReactNode; summary?: string }) {
  return <section className="shop-page shop-wrap">
    <header className="shop-page-heading">
      <h1 className="shop-title">{title}</h1>
      {summary && <p>{summary}</p>}
    </header>
    {children}
  </section>;
}

function CatalogImage({ image, className }: { image?: ProductImage; className?: string }) {
  return image ? <img className={className} src={image.url} srcSet={responsiveMedia(image.url)} sizes="(max-width: 620px) 96vw, 46vw" alt={image.alt} loading="lazy" decoding="async" /> : null;
}

function ProductCard({ product }: { product: Product }) {
  const price = itemPrice(product);
  return <Link className="shop-card" to={`/products/${encodeURIComponent(product.slug)}`}>
    <div className="shop-card-photo">
      <CatalogImage image={imageAt(product, 0)} />
    </div>
    <h3>{product.name}</h3>
    {typeof price === 'number' && <p>From {money(price)}</p>}
  </Link>;
}

function ProductGrid({ products }: { products: Product[] }) {
  return <div className="shop-grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>;
}

export function CampaignBanner({ banner }: { banner: Banner }) {
  const desktop = banner.desktopImage ?? banner.desktopImageUrl;
  const mobile = banner.mobileImage ?? banner.mobileImageUrl;
  const label = banner.cta ?? banner.ctaLabel ?? banner.ctaText;
  return <section className="shop-collection-banner">
    {desktop && <picture>
      {mobile && <source media="(max-width: 620px)" srcSet={responsiveMedia(mobile) ?? mobile} sizes="100vw" />}
      <img loading="lazy" src={desktop} srcSet={responsiveMedia(desktop)} sizes="100vw" alt={banner.altText ?? banner.alt ?? ''} />
    </picture>}
    <div>
      <h2>{banner.headline}</h2>
      {label && <a className="shop-link" href={bannerLink(banner.destination, '/shop')}>{label}</a>}
    </div>
  </section>;
}

export function HomePage({ banners }: { banners: Banner[] }) {
  const products = useResource<Product[]>('/products');
  const collections = useResource<Collection[]>('/collections');
  const hero = banners.find((banner) => banner.placement === 'hero' || banner.placement === 'home');
  const desktop = hero?.desktopImage || hero?.desktopImageUrl || '/media/hero.webp';
  const mobile = hero ? (hero.mobileImage || hero.mobileImageUrl || desktop) : '/media/hero-mobile.webp';
  const collection = collections.data?.[0];
  return <>
    <section className="shop-hero">
      <picture>
        <source media="(max-width: 620px)" srcSet={responsiveMedia(mobile) ?? mobile} sizes="100vw" />
        <img src={desktop} srcSet={responsiveMedia(desktop)} sizes="100vw" fetchPriority="high" alt={hero?.altText ?? hero?.alt ?? 'Two adult models wearing Comfort Skin underwear in a monochrome studio'} />
      </picture>
      <div className="shop-wrap shop-hero-content">
        <p className="shop-kicker">Comfort Skin</p>
        <h1>{hero?.headline || 'Everyday starts here.'}</h1>
        <p>{hero?.body || 'Underwear designed for the daily rotation.'}</p>
        <a className="shop-button shop-button--white" href={bannerLink(hero?.destination, '/shop')}>
          {hero?.cta || hero?.ctaLabel || hero?.ctaText || 'Shop underwear'}
        </a>
      </div>
    </section>
    <section className="shop-wrap shop-section">
      <header className="shop-section-heading">
        <div>
          <p className="shop-kicker">The collection</p>
          <h2>In rotation</h2>
        </div>
        <Link className="shop-link" to="/shop">Shop all</Link>
      </header>
      {products.error ? <Failure message={products.error} retry={products.retry} /> : products.data
        ? products.data.length ? <ProductGrid products={products.data.slice(0, 3)} /> : <p className="shop-blank">Products are currently unavailable.</p>
        : <p role="status">Loading products…</p>}
    </section>
    <section className="shop-editorial">
      <img src="/media/editorial.webp" srcSet={responsiveMedia('/media/editorial.webp')} sizes="(max-width: 620px) 100vw, 54vw" alt="Three models in crew-neck T-shirts and Comfort Skin trunks" loading="lazy" decoding="async" />
      <div className="shop-editorial-copy">
        <p className="shop-kicker">Men’s underwear</p>
        <h2>The Everyday Collection</h2>
        <p>Choose a shorter trunk or a longer boxer brief, with size and pack options for the way you shop.</p>
        <Link className="shop-button shop-button--white" to={collection ? `/collections/${encodeURIComponent(collection.slug)}` : '/shop'}>Explore the collection</Link>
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
    <section className="shop-filters" aria-label="Filter products">
      <form className="shop-filter-form" onSubmit={filter} key={search.toString()}>
        <label className="shop-field">Search
          <input id="shop-search" name="q" type="search" defaultValue={q} placeholder="Search styles" />
        </label>
        <label className="shop-field">Sort
          <select name="sort" defaultValue={sort}>
            <option value="featured">Featured</option>
            <option value="low">Price low to high</option>
            <option value="high">Price high to low</option>
          </select>
        </label>
        <button className="shop-button shop-button--outline" type="submit">Apply</button>
      </form>
      {data.data && <p className="shop-count" role="status">{products.length} {products.length === 1 ? 'product' : 'products'}</p>}
    </section>
    {(collections.data?.length ?? 0) > 0 && !slug && <nav className="shop-tabs" aria-label="Collections">
      {collections.data?.map((entry) => <Link key={entry.id} to={`/collections/${encodeURIComponent(entry.slug)}`}>{entry.name}</Link>)}
    </nav>}
    {data.error ? <Failure message={data.error} retry={data.retry} />
      : data.data ? products.length ? <ProductGrid products={products} /> : <div className="shop-blank">
        <p>No products matched your search.</p>
        {q && <Link className="shop-link" to={slug ? `/collections/${encodeURIComponent(slug)}` : '/shop'}>Clear search</Link>}
      </div> : <p role="status">Loading products…</p>}
  </Page>;
}

function ProductContent({ product }: { product: Product }) {
  const { add } = useCart();
  const variants = product.variants ?? [];
  const available = variants.find((variant) => variant.availability > 0) ?? variants[0];
  const [color, setColor] = useState(available?.color ?? '');
  const [size, setSize] = useState('');
  const [pack, setPack] = useState(available?.pack ?? 1);
  const [photo, setPhoto] = useState(0);
  const [notice, setNotice] = useState('');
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
    setNotice('');
  }

  function addSelection() {
    if (!chosen || chosen.availability < 1) return;
    add({
      variantId: chosen.id, name: product.name, slug: product.slug,
      image: imageAt(product, 0)?.url ?? '', size: chosen.size, color: chosen.color,
      pack: chosen.pack, price: chosen.price, quantity: 1, availability: chosen.availability,
    });
    setNotice(`${product.name}, size ${chosen.size} added to your bag.`);
  }

  return <section className="shop-wrap shop-page">
    <nav className="shop-breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/shop">Men’s underwear</Link><span>/</span><span aria-current="page">{product.name}</span></nav>
    <div className="shop-product">
      <div className="shop-gallery">
        <div className="shop-gallery-thumbs" aria-label="Product photos">
          {images.map((_, index) => <button type="button" key={index} onClick={() => setPhoto(index)} aria-pressed={photo === index} aria-label={`View ${imageAt(product,index)?.alt ?? `photo ${index + 1}`}`}>
            <CatalogImage image={imageAt(product, index)} />
          </button>)}
        </div>
        <CatalogImage className="shop-gallery-main" image={imageAt(product, photo)} />
      </div>
      <div className="shop-product-info">
        <p className="shop-kicker">Comfort Skin</p>
        <h1>{product.name}</h1>
        {typeof price === 'number' && <p className="shop-price">{money(price)}</p>}
        <p>{product.description}</p>
        {colors.length > 0 && <fieldset className="shop-choice-group">
          <legend>Color</legend>
          <div className="shop-options">
            {colors.map((value) => <button className="shop-option" key={value} type="button" aria-pressed={color === value} onClick={() => chooseColor(value)}>
              <span className={`shop-swatch shop-swatch--${value.toLowerCase().replace(/[^a-z]/g,'-')}`} aria-hidden="true" />{value}
            </button>)}
          </div>
        </fieldset>}
        {packs.length > 0 && <fieldset className="shop-choice-group">
          <legend>Pack</legend>
          <div className="shop-options">
            {packs.map((value) => <button className="shop-option" key={value} type="button" aria-pressed={pack === value} onClick={() => {
              setPack(value);
              setNotice('');
              if (!colorVariants.some((variant) => variant.pack === value && variant.size === size)) setSize('');
            }}>{value === 1 ? 'Single' : `${value} pack`}</button>)}
          </div>
        </fieldset>}
        {sizes.length > 0 && <fieldset className="shop-choice-group">
          <legend>Size</legend>
          <div className="shop-options">
            {sizes.map((value) => <button className="shop-option" key={value} type="button" aria-pressed={size === value} onClick={() => { setSize(value); setNotice(''); }}>{value}</button>)}
          </div>
          <Link className="shop-link" to={`/size-guide?product=${encodeURIComponent(product.slug)}`}>View size guide</Link>
        </fieldset>}
        <p className="shop-variant-stock" role="status">
          {chosen ? chosen.availability > 0 ? <><PackageCheck size={17} aria-hidden="true" /> In stock</> : 'This variant is out of stock.' : 'Select a size to see availability.'}
        </p>
        <button className="shop-button shop-button--wide" type="button" onClick={addSelection} disabled={!chosen || chosen.availability < 1}>{chosen && chosen.availability < 1 ? 'Out of stock' : 'Add to bag'}</button>
        {notice && <p role="status" className="shop-notice">{notice} <Link to="/cart">View bag</Link></p>}
        <div>
          {product.material && <details className="shop-details"><summary>Fabric</summary><p>{product.material}</p></details>}
          {product.care && <details className="shop-details"><summary>Care</summary><p>{product.care}</p></details>}
          <details className="shop-details"><summary>Delivery and exchanges</summary><p>Orders ship within Bangladesh. <Link to="/help">Check delivery and exchange information.</Link></p></details>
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
    <div className="shop-copy shop-stack">
      {slug && !product && (result.error
        ? <Failure message={result.error} retry={result.retry} />
        : <p role="status">Loading size guidance…</p>)}
      {product?.sizeGuide && <p className="shop-size-guidance">{product.sizeGuide}</p>}
      {product && !measurements && !product.sizeGuide && <p>Size guidance is unavailable for this style.</p>}
      {measurements && <>
        {!product?.sizeGuide && <p>Measure around the waist where the waistband will sit. Keep the tape level and relaxed.</p>}
        <div className="shop-table-wrap">
        <table className="shop-table">
          <caption className="sr-shop">Demo men’s underwear waist measurements</caption>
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
      <div><Link className="shop-button" to={product ? `/products/${encodeURIComponent(product.slug)}` : '/shop'}>
        {product ? 'Back to product' : 'Shop underwear'}
      </Link></div>
    </div>
  </Page>;
}

export function StoreInfo() {
  return <Page title="Delivery and returns">
    <section className="shop-copy shop-stack">
      <h2>Delivery in Bangladesh</h2>
      <p>Enter your district and delivery address at checkout. Keep your order reference and tracking access details to check the shipment status.</p>
      <p><Link className="shop-link" to="/track">Track an order</Link></p>
      <h2>Returns and exchanges</h2>
      <p>Check eligibility before returning underwear. Opened or worn underwear is subject to hygiene restrictions. If an item arrives damaged or incorrect, retain the packaging and the order reference.</p>
    </section>
  </Page>;
}
