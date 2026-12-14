import { ArrowRight, ArrowUpRight, Boxes, ChevronDown, Droplets, Ruler, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Failure } from '../../components/Page';
import { inCollection } from '../catalog/collections';
import { ProductGrid } from '../catalog/ProductGrid';
import { BannerCarousel } from './BannerCarousel';
import { BannerImage, bannerArtwork } from './CampaignBanner';
import { Preloader } from '../../components/Preloader';
import { Reveal } from './Reveal';
import { bannerLink, useResource, type Banner, type Collection, type Product } from './model';
import { contentWidth, underlinedLink } from './styles';

const title = 'font-display text-[clamp(1.45rem,3vw,2.75rem)] leading-[1.12] font-[720] tracking-[-.045em] text-balance';
const section = `${contentWidth} scroll-mt-20 py-[clamp(2.25rem,5.5vw,5rem)]`;
const actionLink = 'group inline-flex min-h-12 w-fit items-center justify-center gap-3 rounded-md border px-5 py-3 text-sm font-semibold no-underline motion-safe:transition-colors';
const lightLink = `${actionLink} border-transparent bg-[#fafafa] text-[#171717] hover:bg-white`;
const arrow = 'shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5';
function HomeHero({ banner }: { banner: Banner }) {
  const cta = banner.cta || banner.ctaLabel || banner.ctaText;
  const artwork = bannerArtwork(banner) ? banner : exportBanner;
  return <section className="relative isolate grid overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950 text-white md:h-[540px] lg:h-[620px]">
    <div className={`relative aspect-[1.5] overflow-hidden bg-white md:absolute md:inset-y-0 md:right-0 md:left-1/2 md:-z-10 md:aspect-auto [&_img]:object-cover [&_img]:object-[center_72%]`}>
      <BannerImage banner={artwork} hero />
    </div>
    <div className="flex h-72 min-h-0 min-w-0 flex-col gap-3 overflow-y-auto px-5 py-5 sm:px-8 md:h-full md:max-w-1/2 md:gap-5 md:px-[clamp(2rem,5vw,5.5rem)] md:py-10">
      <h1 className="mt-auto shrink-0 max-w-[16ch] font-display text-[clamp(1.75rem,4vw,3.75rem)] leading-[1.04] font-[750] tracking-[-.052em] text-balance wrap-anywhere">{banner.headline}</h1>
      {banner.body && <p className="max-w-[40ch] text-sm leading-relaxed text-neutral-300 sm:text-base">{banner.body}</p>}
      <div className="mb-auto flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1">
        <Link className="group inline-flex min-h-12 w-fit items-center gap-3 rounded-md bg-white py-1 pr-1 pl-4 text-sm font-bold text-neutral-950 no-underline hover:bg-neutral-200 motion-safe:transition-colors" to={bannerLink(banner.destination, '/shop')}>
          {cta || 'Shop trunks'}<span className="grid size-9 shrink-0 place-items-center rounded-sm bg-neutral-950 text-white motion-safe:transition-transform motion-safe:group-hover:rotate-12"><ArrowUpRight size={17} aria-hidden="true" /></span>
        </Link>
        {banner.destination !== '/shop' && <Link className={`${actionLink} border-neutral-500 bg-neutral-800 text-white hover:bg-neutral-700`} to="/shop">Shop retail</Link>}
      </div>
    </div>
  </section>;
}

const exportBanner: Banner = {
  id: 'export-quality', placement: 'hero', headline: 'Men’s trunks for wholesale',
  body: 'Trade quotes for Jockey, Tommy Hilfiger and Calvin Klein trunks.',
  cta: 'Request a quote', destination: '/wholesale?contact=1',
  desktopImage: '/catalog/campaign-model-jockey-navy.webp',
  alt: 'Model wearing navy Jockey trunks with a tonal waistband',
};

const retailBanner: Banner = {
  id: 'home-retail', placement: 'hero', headline: 'Find your everyday pair',
  body: 'Explore single pairs and three-piece boxes in your preferred colours and sizes.',
  cta: 'Shop the collection', destination: '/shop',
  desktopImage: '/catalog/campaign-model-tommy-beige.webp',
  alt: 'Model wearing beige Tommy Hilfiger trunks with a navy waistband',
};

const boxBanner: Banner = {
  id: 'home-three-piece', placement: 'hero', headline: 'Three pairs. One box.',
  body: 'Choose three colours and your size to build a box for your everyday rotation.',
  cta: 'Browse trunks', destination: '/shop',
  desktopImage: '/catalog/campaign-model-jockey-burgundy.webp',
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
          <h2 className={title}>Shop by brand</h2>
        </div>
        <Link className={`${underlinedLink} gap-2 text-sm font-semibold`} to="/shop">View all underwear <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 lg:gap-4">
        {featuredBrands.map(({ name, key, logo, caption }) => {
          const collection = collections.find((entry) => (entry.slug === key || entry.slug === `brand-${key}`) && products.some((product) => inCollection(product, entry)));
          return <Link key={key} aria-label={`Shop ${name}`} to={collection ? `/collections/${encodeURIComponent(collection.slug)}` : `/shop?q=${encodeURIComponent(name)}`}
            className="group grid min-w-0 grid-cols-[minmax(5.5rem,30%)_minmax(0,1fr)] overflow-hidden rounded-md border border-neutral-200 bg-neutral-50 no-underline hover:border-neutral-950 motion-safe:transition-colors sm:grid-cols-1 sm:grid-rows-[auto_1fr]">
            <div className="relative min-h-24 overflow-hidden bg-neutral-100 sm:aspect-[1.45]">
              <img className="absolute inset-0 size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                src={`/catalog/brand-studio-${key}.webp`} alt="" loading="lazy" />
            </div>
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
        <h2 id="featured-title" className={title}>Shop the collection</h2>
        <Link className={`${underlinedLink} gap-2 text-sm font-semibold`} to="/shop">Shop all trunks <ArrowRight size={16} /></Link>
      </div>
      <ProductGrid products={products.slice(0, 6)} />
    </Reveal>
  </section>;
}

function PackOptions() {
  const options = [
    { pairs: 1, title: 'Single pairs', copy: 'Choose one pair in your preferred colour and size.', image: 'comfort-skin-home-studio.webp' },
    { pairs: 3, title: 'Boxes of three', copy: 'Choose the three colours you want in your box.', image: 'comfort-skin-fabric-campaign.webp' },
  ] as const;
  return <section className={section} aria-labelledby="pack-options-heading">
    <Reveal>
      <h2 id="pack-options-heading" className={`${title} mb-7 lg:mb-10`}>Choose your pack</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:gap-4">
        {options.map((option) => <Link to={`/shop?pack=${option.pairs}`} key={option.pairs}
          className="group grid min-w-0 grid-rows-[auto_1fr] overflow-hidden rounded-md border border-neutral-200 bg-neutral-50 no-underline hover:border-neutral-950 motion-safe:transition-colors">
          <div className="aspect-[2.3] overflow-hidden bg-neutral-200">
            <img className="size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105" src={`/catalog/${option.image}`} alt="" loading="lazy" />
          </div>
          <div className="grid min-h-40 content-start gap-2 p-5 sm:p-6">
            <h3 className="font-display text-[clamp(1.25rem,2.8vw,2.25rem)] leading-tight font-[750] tracking-[-.05em]">{option.title}</h3>
            <p className="text-sm leading-relaxed text-neutral-700 sm:text-base">{option.copy}</p>
            <span className="inline-flex items-center gap-2 pt-2 text-sm font-semibold">Browse styles <ArrowRight className={arrow} size={17} aria-hidden="true" /></span>
          </div>
        </Link>)}
      </div>
    </Reveal>
  </section>;
}

const shoppingLinks = [
  { title: 'Delivery and returns', text: 'Read about courier delivery in Bangladesh and how to request help.', to: '/help', Icon: Truck },
  { title: 'Wholesale orders', text: 'Request trade access and quotes for bulk orders.', to: '/wholesale', Icon: Boxes },
];

const questions = [
  { question: 'How do I choose my size?', answer: 'Measure your waist with a soft tape and compare it with the size guidance for the style you want.', path: '/size-guide', link: 'Open the size guide' },
  { question: 'What comes in each pack?', answer: 'A single contains one pair. A box of three contains three pairs. Check the pack details on each product page.', path: '/shop', link: 'Browse underwear' },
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
          <h2 id="fit-title" className={title}>Find your fit</h2>
          <p className="mt-4 max-w-[38ch] leading-relaxed text-[#dbdbdb]">Start with your waist measurement. Then compare it with the size guidance on the style you’re shopping for.</p>
          <Link className={`${lightLink} mt-6`} to="/size-guide">View the size guide <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </Reveal>
      </div>
    </section>
    <section className={`${section} grid gap-6 md:grid-cols-[.82fr_1.18fr] md:items-start`} aria-labelledby="care-title">
      <Reveal>
        <Droplets className="mb-4" size={26} strokeWidth={1.5} aria-hidden="true" />
        <h2 id="care-title" className={title}>Make each pair last</h2>
      </Reveal>
      <Reveal className="grid gap-3 text-[#505050]">
        <p>Follow the care label for the style you buy. Wash dark and light colours separately, and avoid high heat where the label calls for a gentler setting.</p>
        <p>Keep the box and order reference if an item arrives damaged or incorrect.</p>
        <Link className={`${underlinedLink} w-fit gap-2 text-sm font-semibold`} to="/help">Delivery and returns <ArrowRight size={15} aria-hidden="true" /></Link>
      </Reveal>
    </section>
    <section className={`${section} border-t border-[#dbdbdb]`} aria-labelledby="help-heading">
      <Reveal className="grid items-start gap-8 lg:grid-cols-[.87fr_1.13fr] lg:gap-16">
        <div>
          <h2 id="help-heading" className={title}>Good to know</h2>
          <ul className="mt-5 grid gap-2">
            {shoppingLinks.map(({ title, text, to, Icon }) => <li key={to}>
              <Link to={to} className="group grid min-h-16 grid-cols-[auto_1fr_auto] items-start gap-3 rounded-xl px-0 py-2 no-underline motion-safe:transition-colors hover:bg-[#f0f0f0] sm:px-2">
                <Icon size={21} strokeWidth={1.75} className="mt-0.5" aria-hidden="true" />
                <span><strong className="block font-semibold">{title}</strong><span className="block text-sm text-[#505050]">{text}</span></span>
                <ArrowRight size={16} className={`${arrow} mt-1`} aria-hidden="true" />
              </Link>
            </li>)}
          </ul>
        </div>
        <div className="border-y border-[#d3d3d3]">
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
  const legacyArtwork = leadImage === '/catalog/jockey-classic-colours.webp' || leadImage === '/catalog/comfort-skin-model-campaign.webp';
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
    <div className={`${contentWidth} pt-3 sm:pt-5`}>
      <BannerCarousel slides={slides} label="Homepage campaigns" featured renderSlide={banner => <HomeHero banner={banner} />} />
    </div>
    {catalog.error && <section className={`${contentWidth} py-6`} aria-label="Catalog status"><Failure message={catalog.error} retry={catalog.retry} /></section>}
    {!catalog.data && !catalog.error && <Preloader label="Loading the collection…" />}
    <BrandCollection collections={collections.data ?? []} products={products} />
    {products.length > 0 && <FeaturedProducts products={featured.length > 2 ? featured : products} />}
    <PackOptions />
    <ShoppingGuide />
  </div>;
}
