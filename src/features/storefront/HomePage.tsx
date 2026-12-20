import { ArrowRight, ArrowUpRight, Boxes, ChevronDown, Ruler, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '../../components/Brand';
import { Failure } from '../../components/Page';
import { inCollection } from '../catalog/collections';
import { CatalogImage, ProductGrid } from '../catalog/ProductGrid';
import accessoriesStudio from './artwork/campaign-stone-1600.webp';
import accessoriesEditorial from './artwork/campaign-stone-768.webp';
import fashionDetails from './artwork/campaign-cotton-1600.webp';
import fashionDetailsMobile from './artwork/campaign-cotton-768.webp';
import fashionStudio from './artwork/campaign-studio-1600.webp';
import fashionStudioMobile from './artwork/campaign-studio-768.webp';
import fashionWeekend from './artwork/fashion-weekend.webp';
import fashionWeekendMobile from './artwork/fashion-weekend-680.webp';
import { BannerCarousel } from './BannerCarousel';
import { BannerImage, bannerArtwork } from './CampaignBanner';
import { Preloader } from '../../components/Preloader';
import { bannerLink, contentLanguage, imageAt, useResource, type Banner, type Collection, type Product } from './model';
import { buttonWhite, contentWidth, underlinedLink } from './styles';

const title = 'font-display text-[clamp(1.45rem,3vw,2.75rem)] leading-[1.12] font-[720] tracking-[-.045em] text-balance';
const section = `${contentWidth} scroll-mt-20 py-[clamp(2.25rem,5.5vw,5rem)]`;
const actionLink = 'group inline-flex min-h-12 w-fit items-center justify-center gap-3 rounded-md border px-5 py-3 text-sm font-semibold no-underline motion-safe:transition-colors';
const lightLink = `${actionLink} border-transparent bg-[#fafafa] text-[#171717] hover:bg-white`;
const arrow = 'shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5';
function HomeHero({ banner }: { banner: Banner }) {
  const source = bannerArtwork(banner) ? banner : exportBanner;
  return <article className="relative isolate flex min-h-[clamp(11rem,45vw,17rem)] items-end overflow-hidden bg-black text-white md:min-h-[clamp(27rem,40vw,38rem)] md:items-center">
    <BannerImage banner={source} hero />
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/90 via-black/35 to-transparent md:bg-linear-to-r md:from-black/90 md:via-black/45 md:to-transparent" />
    <div data-banner-copy className={`${contentWidth} relative grid justify-items-start gap-1 pt-2 pb-3 md:gap-4 md:py-16`}>
      <div className="mb-1 hidden rounded-sm bg-black/55 px-2 py-1 text-white md:block"><Brand inverse className="w-[145px]" /></div>
      <h2 lang={contentLanguage(banner.headline)} className="max-w-[28ch] font-display text-[clamp(1.3rem,4.3vw,4rem)] leading-tight font-bold text-balance wrap-anywhere md:max-w-[18ch]">{banner.headline}</h2>
      {banner.body && <p lang={contentLanguage(banner.body)} className="max-w-[38ch] text-[.8125rem] leading-relaxed text-neutral-100 md:text-base">{banner.body}</p>}
      <Link className={`${buttonWhite} mt-1 gap-2 max-md:min-h-10 max-md:px-3 max-md:py-1.5 md:mt-2`} to={bannerLink(banner.destination, '/shop')}>{banner.cta || banner.ctaLabel || banner.ctaText || 'Shop the collection'}<ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
    <img src="/brand/comfort-skin-logo.webp" width="24" height="24" alt=""
      className="absolute right-4 bottom-2.5 size-6 rounded-sm bg-white object-contain md:hidden" />
  </article>;
}

const exportBanner: Banner = {
  id: 'export-quality', placement: 'hero', headline: 'পাইকারি কেনাকাটা',
  body: 'দোকানের জন্য ট্রাঙ্কস লাগবে? দাম জানতে যোগাযোগ করুন।',
  cta: 'Request a quote', destination: '/wholesale?contact=1',
  desktopImage: fashionStudio, mobileImage: fashionStudioMobile,
  alt: 'Folded charcoal linen and kraft boxes on dark stone',
};

const retailBanner: Banner = {
  id: 'home-retail', placement: 'hero', headline: 'প্রতিদিনের ট্রাঙ্কস',
  body: 'আপনার পছন্দের রং আর সাইজ বেছে নিন।',
  cta: 'Shop the collection', destination: '/shop',
  desktopImage: fashionWeekend, mobileImage: fashionWeekendMobile,
  alt: 'Linen overshirt, cap and wristwatch on warm limestone',
};

const boxBanner: Banner = {
  id: 'home-three-piece', placement: 'hero', headline: 'পছন্দের রঙে এক বক্স',
  body: 'এক বক্সে রাখতে পারেন আপনার পছন্দের কয়েকটি রং।',
  cta: 'Browse trunks', destination: '/shop',
  desktopImage: fashionDetails, mobileImage: fashionDetailsMobile,
  alt: 'Folded navy and olive cotton beside a kraft box',
};

const accessoriesBanner: Banner = {
  id: 'accessories-preview', placement: 'hero', headline: 'নতুন কিছু আসছে',
  body: 'শিগগিরই পাবেন ঘড়ি, সানগ্লাস, বেল্ট আর ক্যাপ।',
  cta: 'Shop the collection', destination: '/shop',
  desktopImage: accessoriesStudio, mobileImage: accessoriesEditorial,
  alt: 'Watch, belt, cap and sunglasses on warm stone',
};

const featuredBrands = [
  { key: 'jockey', name: 'Jockey', logo: 'jockey.png', caption: 'ভিন্ন রঙের কোমরব্যান্ড।' },
  { key: 'tommy-hilfiger', name: 'Tommy Hilfiger', logo: 'tommy-hilfiger.svg', caption: 'কোমরব্যান্ডে ব্র্যান্ডের চেনা পতাকার নকশা।' },
  { key: 'calvin-klein', name: 'Calvin Klein', logo: 'calvin-klein.svg', caption: 'হালকা রং, চেক আর প্রিন্ট।' },
];

function BrandCollection({ collections, products }: { collections: Collection[]; products: Product[] }) {
  return <section id="collections" className={`${section} scroll-mt-24`}>
    <div>
      <div className="mb-7 grid items-end gap-3 sm:grid-cols-[1fr_auto] sm:gap-5 lg:mb-10">
        <div>
          <h2 lang="bn" className={title}>ব্র্যান্ডগুলো দেখুন</h2>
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
              <p lang="bn" className="row-start-2 text-xs text-neutral-700 sm:text-sm">{caption}</p>
            </div>
          </Link>;
        })}
      </div>
    </div>
  </section>;
}

function FeaturedProducts({ products }: { products: Product[] }) {
  return <section className="scroll-mt-20 border-y border-neutral-200 bg-neutral-50" aria-labelledby="featured-title">
    <div className={section}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 lg:mb-9">
        <h2 lang="bn" id="featured-title" className={title}>পছন্দের কালেকশন</h2>
        <Link className={`${underlinedLink} gap-2 text-sm font-semibold`} to="/shop">Shop all products <ArrowRight size={16} /></Link>
      </div>
      <ProductGrid products={products.slice(0, 6)} />
    </div>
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
  return <section className={`${contentWidth} py-7 md:py-10`} aria-labelledby="store-categories">
    <div className="mb-4 flex items-center gap-4 before:h-px before:flex-1 before:bg-neutral-200 after:h-px after:flex-1 after:bg-neutral-200 md:mb-6">
      <h2 lang="bn" id="store-categories" className="text-center text-lg font-bold md:text-2xl">ক্যাটাগরি</h2>
    </div>
    <div className="grid auto-cols-[calc(50%-0.375rem)] grid-flow-col snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid-flow-row md:grid-cols-3 lg:grid-cols-4">
      {[...categories.values()].map(({ category, product }) => {
        const label = category.name === 'Men’s Trunks' ? 'পুরুষদের ট্রাঙ্কস' : category.name;
        return <Link key={category.slug}
          to={`/shop?category=${encodeURIComponent(category.slug)}`}
          className="group relative isolate aspect-square min-w-0 snap-start overflow-hidden rounded-md border border-neutral-200 bg-neutral-100 no-underline outline-offset-[-4px]">
          <CatalogImage image={imageAt(product, 0)} className="size-full object-contain mix-blend-multiply" sizes="(max-width: 767px) 48vw, (max-width: 1023px) 32vw, 24vw" />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-black px-2.5 py-2 text-xs font-semibold text-white sm:px-4 sm:py-3 sm:text-sm">
            <span lang={contentLanguage(label)} className="min-w-0 wrap-anywhere">{label}</span><ArrowRight size={15} className="shrink-0" aria-hidden="true" />
          </div>
        </Link>;
      })}
    </div>
  </section>;
}

const shoppingLinks = [
  { title: 'Delivery and returns', text: 'পার্সেল কবে পাবেন, ভুল পণ্য এলে কী করবেন—জেনে নিন।', to: '/help', Icon: Truck },
  { title: 'Wholesale orders', text: 'পাইকারি অ্যাকাউন্ট খুলুন বা দাম জানতে যোগাযোগ করুন।', to: '/wholesale', Icon: Boxes },
];

const questions = [
  { question: 'সঠিক সাইজ কীভাবে বেছে নেব?', answer: 'কোমরের মাপ নিন। তারপর পণ্যের পাতায় সাইজ চার্ট দেখে মিলিয়ে নিন।', path: '/size-guide', link: 'Open the size guide' },
  { question: 'এক প্যাকে কয়টা থাকে?', answer: 'কোন প্যাকে কয়টা আছে, পণ্যের পাতায় দেখবেন। বক্স নেওয়ার সময় প্রতিটির রং আলাদা করে বেছে নিতে পারেন।', path: '/shop', link: 'Browse products' },
  { question: 'আমার অর্ডার এখন কোথায়?', answer: 'অর্ডার নম্বর আর যে মোবাইল নম্বর দিয়ে অর্ডার করেছেন, সেটি দিন। আগের অর্ডার দেখতে অ্যাকাউন্টে ঢুকুন।', path: '/track', link: 'Track an order' },
];

function ShoppingGuide() {
  return <>
    <section className="scroll-mt-20 bg-[#191919] text-[#f2f2f2]" aria-labelledby="fit-title">
      <div className="grid w-full md:grid-cols-2">
        <div className="relative order-2 min-h-[15rem] overflow-hidden bg-[#272727] md:order-1 md:min-h-[25rem]">
          <img className="absolute inset-0 size-full object-cover" src="/catalog/comfort-skin-waist-guide.webp" alt="A man holding a measuring tape level around his waist" loading="lazy" />
        </div>
        <div className="order-1 grid content-center justify-items-start px-[clamp(1.25rem,6vw,6rem)] py-[clamp(3rem,6vw,6rem)] md:order-2">
          <Ruler size={28} strokeWidth={1.5} className="mb-5" aria-hidden="true" />
          <h2 lang="bn" id="fit-title" className={title}>সঠিক সাইজ বেছে নিন</h2>
          <p lang="bn" className="mt-4 max-w-[38ch] leading-relaxed text-[#dbdbdb]">কোমরের মাপ নিন, তারপর সাইজ চার্টে মিলিয়ে দেখুন।</p>
          <Link className={`${lightLink} mt-6`} to="/size-guide">View the size guide <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
    <section className={`${section} border-t border-[#dbdbdb]`} aria-labelledby="help-heading">
      <div className="grid items-start gap-x-10 gap-y-5 lg:grid-cols-2">
        <h2 lang="bn" id="help-heading" className={`${title} lg:col-span-2`}>কেনাকাটার আগে জেনে নিন</h2>
        <ul className="min-w-0 divide-y divide-[#d3d3d3] border-y border-[#d3d3d3]">
          {shoppingLinks.map(({ title, text, to, Icon }) => <li key={to}>
            <Link to={to} className="group grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-md px-0 py-3 no-underline motion-safe:transition-colors hover:bg-[#f0f0f0] sm:px-2">
              <Icon size={21} strokeWidth={1.75} className="mt-0.5" aria-hidden="true" />
              <span><strong className="block font-semibold">{title}</strong><span lang="bn" className="block text-sm text-[#505050]">{text}</span></span>
              <ArrowRight size={16} className={`${arrow} mt-1`} aria-hidden="true" />
            </Link>
          </li>)}
        </ul>
        <div className="min-w-0 border-y border-[#d3d3d3]">
          {questions.map(({ question, answer, path, link }) => <details key={question} className="group border-b border-[#d3d3d3] last:border-b-0">
            <summary lang="bn" className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 font-semibold [&::-webkit-details-marker]:hidden">{question}<ChevronDown className="shrink-0 motion-safe:transition-transform group-open:rotate-180" size={18} aria-hidden="true" /></summary>
            <p lang="bn" className="max-w-[59ch] text-[#505050]">{answer}</p>
            <Link className={`${underlinedLink} mb-2 gap-1.5 text-sm font-semibold`} to={path}>{link}<ArrowRight size={14} aria-hidden="true" /></Link>
          </details>)}
        </div>
      </div>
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
  const legacyArtwork = leadImage === '/catalog/jockey-classic-colours.webp';
  const lead = wholesaleLead && {
    ...wholesaleLead,
    ...((legacyArtwork || !bannerArtwork(wholesaleLead)) && {
      desktopImage: exportBanner.desktopImage, mobileImage: undefined, mobileImageUrl: undefined,
      alt: exportBanner.alt, altText: undefined,
    }),
  };
  const extraCampaigns = configured.filter((banner) => banner !== wholesaleLead);
  const slides = [accessoriesBanner, lead ?? exportBanner, ...[...extraCampaigns, retailBanner, boxBanner].slice(0, 2)];
  return <div className="bg-white text-black">
    <h1 className="sr-only">Comfort Skin fashion for retail and wholesale in Bangladesh</h1>
    <BannerCarousel slides={slides} label="Homepage campaigns" featured renderSlide={banner => <HomeHero banner={banner} />} />
    {catalog.error && <section className={`${contentWidth} py-6`} aria-label="Catalog status"><Failure message={catalog.error} retry={catalog.retry} /></section>}
    {!catalog.data && !catalog.error && <Preloader label="Loading the collection…" />}
    <ShopCategories products={products} />
    {products.length > 0 && <FeaturedProducts products={featured.length > 2 ? featured : products} />}
    <BrandCollection collections={collections.data ?? []} products={products} />
    <ShoppingGuide />
  </div>;
}
