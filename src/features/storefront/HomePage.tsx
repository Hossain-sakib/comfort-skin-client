import { ArrowRight, ArrowUpRight, Boxes, ChevronDown, Ruler, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Failure } from '../../components/Page';
import { inCollection } from '../catalog/collections';
import { CatalogImage, ProductGrid } from '../catalog/ProductGrid';
import accessoriesStudio from './artwork/accessories-studio.webp';
import accessoriesEditorial from './artwork/accessories-editorial.webp';
import mobileEssentials from './artwork/mobile-essentials.webp';
import mobileBox from './artwork/mobile-box.webp';
import { BannerCarousel } from './BannerCarousel';
import { BannerActions, BannerFrame, BannerImage, bannerArtwork } from './CampaignBanner';
import { Preloader } from '../../components/Preloader';
import { Reveal } from './Reveal';
import { imageAt, productPacks, useResource, type Banner, type Collection, type Product } from './model';
import { contentWidth, underlinedLink } from './styles';

const title = 'font-display text-[clamp(1.45rem,3vw,2.75rem)] leading-[1.12] font-[720] tracking-[-.045em] text-balance';
const section = `${contentWidth} scroll-mt-20 py-[clamp(2.25rem,5.5vw,5rem)]`;
const actionLink = 'group inline-flex min-h-12 w-fit items-center justify-center gap-3 rounded-md border px-5 py-3 text-sm font-semibold no-underline motion-safe:transition-colors';
const lightLink = `${actionLink} border-transparent bg-[#fafafa] text-[#171717] hover:bg-white`;
const arrow = 'shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5';
function HomeHero({ banner }: { banner: Banner }) {
  const source = bannerArtwork(banner) ? banner : exportBanner;
  const artwork = { ...source, mobileImage: source.mobileImage || source.mobileImageUrl || (banner.destination?.startsWith('/wholesale') || banner.id === boxBanner.id ? mobileBox : mobileEssentials) };
  return <BannerFrame featured mobileOverlay artwork={<BannerImage banner={artwork} hero />} actions={<BannerActions banner={banner} />}>
    <h2 className="max-w-[16ch] font-display text-[clamp(1.75rem,4vw,3.75rem)] leading-[1.04] font-[750] tracking-[-.052em] text-balance wrap-anywhere">{banner.headline}</h2>
    {banner.body && <p className="max-w-[40ch] text-sm leading-relaxed text-neutral-300 sm:text-base">{banner.body}</p>}
  </BannerFrame>;
}

const exportBanner: Banner = {
  id: 'export-quality', placement: 'hero', headline: 'Men’s trunks for wholesale',
  body: 'Trade quotes for Jockey, Tommy Hilfiger and Calvin Klein trunks.',
  cta: 'Request a quote', destination: '/wholesale?contact=1',
  desktopImage: '/catalog/campaign-model-jockey-full.webp',
  alt: 'Model wearing navy Jockey trunks with a tonal waistband',
};

const retailBanner: Banner = {
  id: 'home-retail', placement: 'hero', headline: 'Find your everyday pair',
  body: 'পছন্দের রং ও সাইজ বেছে নিন। Explore the collection and available packs.',
  cta: 'Shop the collection', destination: '/shop',
  desktopImage: '/catalog/campaign-model-tommy-beige-wide.webp',
  alt: 'Model wearing beige Tommy Hilfiger trunks with a navy waistband',
};

const boxBanner: Banner = {
  id: 'home-three-piece', placement: 'hero', headline: 'Build your own box',
  body: 'Choose a box size and pick the colours you want.',
  cta: 'Browse trunks', destination: '/shop',
  desktopImage: '/catalog/campaign-model-jockey-burgundy-wide.webp',
  alt: 'Model wearing burgundy Jockey trunks with a plum waistband',
};

const featuredBrands = [
  { key: 'jockey', name: 'Jockey', logo: 'jockey.png', caption: 'Heather tones and contrast waistbands.' },
  { key: 'tommy-hilfiger', name: 'Tommy Hilfiger', logo: 'tommy-hilfiger.svg', caption: 'Classic colours with signature flag waistbands.' },
  { key: 'calvin-klein', name: 'Calvin Klein', logo: 'calvin-klein.svg', caption: 'Soft neutrals, graphic checks and prints.' },
];

function BrandCollection({ collections, products }: { collections: Collection[]; products: Product[] }) {
  return <section id="collections" className={`${section} scroll-mt-24`}>
    <Reveal>
      <div className="mb-7 grid items-end gap-3 sm:grid-cols-[1fr_auto] sm:gap-5 lg:mb-10">
        <div>
          <h2 className={title}><span lang="bn">ব্র্যান্ড অনুযায়ী কেনাকাটা</span></h2>
        </div>
        <Link className={`${underlinedLink} gap-2 text-sm font-semibold`} to="/shop">View all products <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 lg:gap-4">
        {featuredBrands.map(({ name, key, logo, caption }) => {
          const collection = collections.find((entry) => (entry.slug === key || entry.slug === `brand-${key}`) && products.some((product) => inCollection(product, entry)));
          return <Link key={key} aria-label={`Shop ${name}`} to={collection ? `/collections/${encodeURIComponent(collection.slug)}` : `/shop?q=${encodeURIComponent(name)}`}
            className="group grid min-w-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-50 no-underline hover:border-neutral-950 motion-safe:transition-colors">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] content-center items-center gap-x-3 gap-y-1.5 p-3 sm:gap-y-3 sm:p-5">
              <img className="h-7 w-32 max-w-full object-contain object-left sm:h-10 sm:w-40" src={`/brand/retail/${logo}`} alt="" loading="lazy" />
              <ArrowUpRight className={`${arrow} col-start-2 row-span-2 row-start-1`} size={19} aria-hidden="true" />
              <p className="row-start-2 text-xs text-neutral-700 sm:text-sm">{caption}</p>
            </div>
          </Link>;
        })}
      </div>
    </Reveal>
  </section>;
}

function FeaturedProducts({ products }: { products: Product[] }) {
  return <section className="scroll-mt-20 border-y border-neutral-200 bg-neutral-50" aria-labelledby="featured-title">
    <Reveal className={section}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 lg:mb-9">
        <h2 id="featured-title" className={title}><span lang="bn">পছন্দের কালেকশন</span></h2>
        <Link className={`${underlinedLink} gap-2 text-sm font-semibold`} to="/shop">Shop all trunks <ArrowRight size={16} /></Link>
      </div>
      <ProductGrid products={products.slice(0, 6)} />
    </Reveal>
  </section>;
}

function ShopCategories({ products }: { products: Product[] }) {
  const categories = new Map<string, { category: Collection; product: Product }>();
  for (const product of products) {
    const category = product.category;
    if (!category || typeof category === 'string') continue;
    if (!categories.has(category.slug)) categories.set(category.slug, { category, product });
  }
  if (!categories.size) return null;
  return <section className={section} aria-labelledby="store-categories">
    <h2 id="store-categories" className={`${title} mb-5`} lang="bn">ক্যাটাগরি</h2>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {[...categories.values()].map(({ category, product }) => <Link key={category.slug}
        to={`/shop?category=${encodeURIComponent(category.slug)}`}
        className="grid overflow-hidden rounded-md border border-neutral-200 bg-neutral-50 no-underline hover:border-neutral-950">
        <CatalogImage image={imageAt(product, 0)} className="aspect-[4/3] w-full bg-white object-contain" sizes="(max-width: 768px) 44vw, 24vw" />
        <span className="flex items-center justify-between gap-2 p-3 text-sm font-semibold sm:p-4">{category.name}<ArrowRight size={16} aria-hidden="true" /></span>
      </Link>)}
    </div>
  </section>;
}

function PackOptions({ products }: { products: Product[] }) {
  const sizes = [...new Set(products.flatMap(product => productPacks(product).map(pack => pack.pack)))].sort((a, b) => a - b);
  if (!sizes.some(size => size > 1)) return null;
  return <section className={section} aria-labelledby="pack-options-heading">
    <h2 id="pack-options-heading" className={`${title} mb-5`} lang="bn">প্যাক বেছে নিন</h2>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {sizes.map(size => <Link key={size} to={`/shop?pack=${size}`} className="flex min-h-14 items-center justify-between gap-2 rounded-md border border-neutral-200 bg-neutral-50 p-3 text-sm font-semibold no-underline hover:border-neutral-950">
        {size === 1 ? 'Single items' : `${size}-piece boxes`}<ArrowRight size={16} aria-hidden="true" />
      </Link>)}
    </div>
  </section>;
}

const shoppingLinks = [
  { title: 'Delivery and returns', text: 'Read about courier delivery in Bangladesh and how to request help.', to: '/help', Icon: Truck },
  { title: 'Wholesale orders', text: 'Request trade access and quotes for bulk orders.', to: '/wholesale', Icon: Boxes },
];

const questions = [
  { question: 'How do I choose my size?', answer: 'Measure your waist with a soft tape and compare it with the size guidance for the style you want.', path: '/size-guide', link: 'Open the size guide' },
  { question: 'What comes in each pack?', answer: 'Each product page lists the available pack sizes. For a build-your-own box, choose a colour for each item before adding it to your bag.', path: '/shop', link: 'Browse products' },
  { question: 'How do I track my order?', answer: 'Use the order reference and mobile number from your order, or sign in to view your order history.', path: '/track', link: 'Track an order' },
];

function ShoppingGuide() {
  return <>
    <section className="scroll-mt-20 bg-[#191919] text-[#f2f2f2]" aria-labelledby="fit-title">
      <div className="grid w-full md:grid-cols-2">
        <div className="relative order-2 min-h-[15rem] overflow-hidden bg-[#272727] md:order-1 md:min-h-[25rem]">
          <img className="absolute inset-0 size-full object-cover" src="/catalog/comfort-skin-waist-guide.webp" alt="A man holding a measuring tape level around his waist" loading="lazy" />
        </div>
        <Reveal className="order-1 grid content-center justify-items-start px-[clamp(1.25rem,6vw,6rem)] py-[clamp(3rem,6vw,6rem)] md:order-2">
          <Ruler size={28} strokeWidth={1.5} className="mb-5" aria-hidden="true" />
          <h2 id="fit-title" className={title}><span lang="bn">সঠিক সাইজ বেছে নিন</span></h2>
          <p lang="bn" className="mt-4 max-w-[38ch] leading-relaxed text-[#dbdbdb]">কোমরের মাপ নিয়ে পছন্দের পণ্যের সাইজ গাইডের সঙ্গে মিলিয়ে নিন।</p>
          <Link className={`${lightLink} mt-6`} to="/size-guide">View the size guide <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </Reveal>
      </div>
    </section>
    <section className={`${section} border-t border-[#dbdbdb]`} aria-labelledby="help-heading">
      <Reveal className="grid items-start gap-x-10 gap-y-5 lg:grid-cols-2">
        <h2 id="help-heading" className={`${title} lg:col-span-2`}><span lang="bn">কেনাকাটার আগে জেনে নিন</span></h2>
        <ul className="min-w-0 divide-y divide-[#d3d3d3] border-y border-[#d3d3d3]">
          {shoppingLinks.map(({ title, text, to, Icon }) => <li key={to}>
            <Link to={to} className="group grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-md px-0 py-3 no-underline motion-safe:transition-colors hover:bg-[#f0f0f0] sm:px-2">
              <Icon size={21} strokeWidth={1.75} className="mt-0.5" aria-hidden="true" />
              <span><strong className="block font-semibold">{title}</strong><span className="block text-sm text-[#505050]">{text}</span></span>
              <ArrowRight size={16} className={`${arrow} mt-1`} aria-hidden="true" />
            </Link>
          </li>)}
        </ul>
        <div className="min-w-0 border-y border-[#d3d3d3]">
          {questions.map(({ question, answer, path, link }) => <details key={question} className="group border-b border-[#d3d3d3] last:border-b-0">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 font-semibold [&::-webkit-details-marker]:hidden">{question}<ChevronDown className="shrink-0 motion-safe:transition-transform group-open:rotate-180" size={18} aria-hidden="true" /></summary>
            <p className="max-w-[59ch] text-[#505050]">{answer}</p>
            <Link className={`${underlinedLink} mb-2 gap-1.5 text-sm font-semibold`} to={path}>{link}<ArrowRight size={14} aria-hidden="true" /></Link>
          </details>)}
        </div>
      </Reveal>
    </section>
  </>;
}

export function HomePage({ banners }: { banners: Banner[] }) {
  const catalog = useResource<Product[]>('/products');
  const collections = useResource<Collection[]>('/collections');
  const products = catalog.data ?? [];
  const featured = products.filter((product) => product.featured);
  const configured = banners.filter((banner) => ['hero', 'home'].includes(banner.placement));
  const wholesaleLead = configured.find((banner) => banner.destination?.split('?')[0] === '/wholesale');
  const leadImage = bannerArtwork(wholesaleLead)?.desktop;
  const legacyArtwork = leadImage === '/catalog/jockey-classic-colours.webp' || leadImage === '/catalog/comfort-skin-model-campaign.webp' || leadImage === '/catalog/campaign-model-jockey-navy.webp';
  const lead = wholesaleLead && {
    ...wholesaleLead,
    ...((legacyArtwork || !bannerArtwork(wholesaleLead)) && {
      desktopImage: exportBanner.desktopImage, mobileImage: undefined, mobileImageUrl: undefined,
      alt: exportBanner.alt, altText: undefined,
    }),
  };
  const extraCampaigns = configured.filter((banner) => banner !== wholesaleLead);
  const slides = [lead ?? exportBanner, ...[...extraCampaigns, retailBanner, boxBanner].slice(0, 2)];
  return <div className="bg-white text-[#171717]">
    <h1 className="sr-only">Comfort Skin fashion for retail and wholesale in Bangladesh</h1>
    <div className={`${contentWidth} pt-3 sm:pt-5`}>
      <BannerCarousel slides={slides} label="Homepage campaigns" featured renderSlide={banner => <HomeHero banner={banner} />} />
    </div>
    {catalog.error && <section className={`${contentWidth} py-6`} aria-label="Catalog status"><Failure message={catalog.error} retry={catalog.retry} /></section>}
    {!catalog.data && !catalog.error && <Preloader label="Loading the collection…" />}
    <ShopCategories products={products} />
    <BrandCollection collections={collections.data ?? []} products={products} />
    {products.length > 0 && <FeaturedProducts products={featured.length > 2 ? featured : products} />}
    <PackOptions products={products} />
    <section className={section} aria-labelledby="accessories-preview-heading">
      <h2 id="accessories-preview-heading" className={`${title} mb-2`}>Accessories preview</h2>
      <p className="mb-5 text-sm text-neutral-700" lang="bn">সামনে আসছে ঘড়ি, সানগ্লাস, বেল্ট ও ক্যাপ।</p>
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        <img src={accessoriesStudio} alt="Studio styling with a watch, sunglasses, a rolled belt, and a charcoal cap"
          className="aspect-[4/3] w-full rounded-md object-cover object-right" width="1200" height="900" loading="lazy" decoding="async" />
        <img src={accessoriesEditorial} alt="Cap, sunglasses, watch, and leather belt arranged on stone steps"
          className="aspect-[4/3] w-full rounded-md object-cover" width="1200" height="900" loading="lazy" decoding="async" />
      </div>
    </section>
    <ShoppingGuide />
  </div>;
}
