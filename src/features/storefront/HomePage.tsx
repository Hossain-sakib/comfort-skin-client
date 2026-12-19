import { ArrowRight, ArrowUpRight, Boxes, ChevronDown, Ruler, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Failure } from '../../components/Page';
import { inCollection } from '../catalog/collections';
import { CatalogImage, ProductGrid } from '../catalog/ProductGrid';
import accessoriesStudio from './artwork/accessories-studio.webp';
import accessoriesEditorial from './artwork/accessories-editorial-680.webp';
import fashionDetails from './artwork/fashion-details.webp';
import fashionDetailsMobile from './artwork/fashion-details-680.webp';
import fashionStudio from './artwork/fashion-studio.webp';
import fashionStudioMobile from './artwork/fashion-studio-680.webp';
import fashionWeekend from './artwork/fashion-weekend.webp';
import fashionWeekendMobile from './artwork/fashion-weekend-680.webp';
import { BannerCarousel } from './BannerCarousel';
import { BannerActions, BannerFrame, BannerImage, bannerArtwork } from './CampaignBanner';
import { Preloader } from '../../components/Preloader';
import { contentLanguage, imageAt, productPacks, useResource, type Banner, type Collection, type Product } from './model';
import { contentWidth, underlinedLink } from './styles';

const title = 'font-display text-[clamp(1.45rem,3vw,2.75rem)] leading-[1.12] font-[720] tracking-[-.045em] text-balance';
const section = `${contentWidth} scroll-mt-20 py-[clamp(2.25rem,5.5vw,5rem)]`;
const actionLink = 'group inline-flex min-h-12 w-fit items-center justify-center gap-3 rounded-md border px-5 py-3 text-sm font-semibold no-underline motion-safe:transition-colors';
const lightLink = `${actionLink} border-transparent bg-[#fafafa] text-[#171717] hover:bg-white`;
const arrow = 'shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5';
function HomeHero({ banner }: { banner: Banner }) {
  const source = bannerArtwork(banner) ? banner : exportBanner;
  return <BannerFrame featured mobileOverlay artwork={<BannerImage banner={source} hero />} actions={<BannerActions banner={banner} />}>
    <h2 lang={contentLanguage(banner.headline)} className="max-w-[16ch] font-display text-[clamp(1.75rem,4vw,3.75rem)] leading-[1.04] font-[750] tracking-[-.052em] text-balance wrap-anywhere">{banner.headline}</h2>
    {banner.body && <p lang={contentLanguage(banner.body)} className="max-w-[40ch] text-sm leading-relaxed text-neutral-300 sm:text-base">{banner.body}</p>}
  </BannerFrame>;
}

const exportBanner: Banner = {
  id: 'export-quality', placement: 'hero', headline: 'পাইকারি কেনাকাটা',
  body: 'দোকানের জন্য ট্রাঙ্কস লাগবে? দাম জানতে যোগাযোগ করুন।',
  cta: 'Request a quote', destination: '/wholesale?contact=1',
  desktopImage: fashionStudio, mobileImage: fashionStudioMobile,
  alt: 'Folded cotton basics and a kraft box on a studio table',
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
  alt: 'Sunglasses, leather belt and folded denim on slate',
};

const accessoriesBanner: Banner = {
  id: 'accessories-preview', placement: 'hero', headline: 'নতুন কিছু আসছে',
  body: 'শিগগিরই পাবেন ঘড়ি, সানগ্লাস, বেল্ট আর ক্যাপ।',
  cta: 'Shop the collection', destination: '/shop',
  desktopImage: accessoriesStudio, mobileImage: accessoriesEditorial,
  alt: 'Studio arrangement of fashion accessories',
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
        <h2 lang="bn" id="featured-title" className={title}>এক নজরে কিছু পণ্য</h2>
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
  return <section className={section} aria-labelledby="store-categories">
    <h2 lang="bn" id="store-categories" className={`${title} mb-5`}>পণ্যের ধরন</h2>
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

function ShoppingChoices({ products }: { products: Product[] }) {
  const sizes = new Set(products.filter(product => !product.preview)
    .flatMap(product => productPacks(product).map(option => option.pack)));
  const boxSizes = [...sizes].filter(size => size > 1).sort((a, b) => a - b);
  const choices = [
    ...(sizes.has(1) ? [{
      title: 'একটি দিয়ে শুরু করুন',
      detail: 'নতুন কোনো ডিজাইন পছন্দ হলে আগে এক পিস নিয়ে দেখতে পারেন।',
      links: [{ to: '/shop?pack=1', label: 'Shop single items' }],
    }] : []),
    ...(boxSizes.length ? [{
      title: 'এক বক্সে কয়েকটি',
      detail: 'একসঙ্গে কয়েকটি নিতে চাইলে কত পিসের বক্স চান, বেছে নিন।',
      links: boxSizes.map(size => ({ to: `/shop?pack=${size}`, label: `${size}-piece boxes` })),
    }] : []),
    {
      title: 'দোকানের জন্য লাগবে?',
      detail: 'কোন পণ্য কত পিস লাগবে জানালে পাইকারি দাম বলে দেব।',
      links: [{ to: '/wholesale', label: 'Shop wholesale' }],
    },
  ];

  return <section className={section} aria-labelledby="shopping-choices-heading">
    <h2 lang="bn" id="shopping-choices-heading" className={`${title} mb-5`}>যেভাবে কিনতে চান</h2>
    <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4">
      {choices.map(choice => <li key={choice.title} className="flex min-w-0 flex-col items-start gap-3 rounded-md border border-neutral-200 bg-neutral-50 p-4 sm:p-5">
        <div lang="bn" className="grid gap-1">
          <h3 className="text-lg leading-snug font-bold">{choice.title}</h3>
          <p className="text-sm leading-relaxed text-neutral-700">{choice.detail}</p>
        </div>
        <div className="mt-auto flex flex-wrap gap-2">
          {choice.links.map(link => <Link key={link.to} className={`${actionLink} min-h-11 gap-2 border-neutral-300 bg-white px-3 py-2 hover:border-neutral-950`} to={link.to}>
            {link.label}<ArrowRight className={arrow} size={15} aria-hidden="true" />
          </Link>)}
        </div>
      </li>)}
    </ul>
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
  return <div className="bg-white text-[#171717]">
    <h1 className="sr-only">Comfort Skin fashion for retail and wholesale in Bangladesh</h1>
    <div className={`${contentWidth} pt-3 sm:pt-5`}>
      <BannerCarousel slides={slides} label="Homepage campaigns" featured renderSlide={banner => <HomeHero banner={banner} />} />
    </div>
    {catalog.error && <section className={`${contentWidth} py-6`} aria-label="Catalog status"><Failure message={catalog.error} retry={catalog.retry} /></section>}
    {!catalog.data && !catalog.error && <Preloader label="Loading the collection…" />}
    {catalog.data && <ShoppingChoices products={products} />}
    <ShopCategories products={products} />
    <BrandCollection collections={collections.data ?? []} products={products} />
    {products.length > 0 && <FeaturedProducts products={featured.length > 2 ? featured : products} />}
    <ShoppingGuide />
  </div>;
}
