import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Boxes, ChevronDown, Ruler, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Failure } from '../../components/Page';
import { inCollection } from '../catalog/collections';
import { ProductCard } from '../catalog/ProductGrid';
import { BannerImage, bannerArtwork } from './CampaignBanner';
import { Reveal } from './Reveal';
import { bannerLink, useResource, type Banner, type Collection, type Product } from './model';
import { contentWidth, underlinedLink } from './styles';

const title = 'font-display text-[clamp(2.35rem,5.5vw,5rem)] leading-[.98] font-[780] tracking-[-.071em] text-balance';
const section = `${contentWidth} py-[clamp(3.5rem,8vw,7.5rem)]`;
const pill = 'group inline-flex min-h-12 w-fit items-center justify-center gap-3 rounded-full border border-transparent px-5 py-3 text-sm font-semibold no-underline motion-safe:transition-colors';
const darkPill = `${pill} bg-[#171717] text-white hover:bg-[#363330]`;
const lightPill = `${pill} bg-[#fcfaf7] text-[#171717] hover:bg-white`;
const arrow = 'shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5';
const roundButton = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-current hover:bg-black/6 motion-safe:transition-colors';

function HomeHero({ banner, hasProducts }: { banner?: Banner; hasProducts: boolean }) {
  const cta = banner?.cta || banner?.ctaLabel || banner?.ctaText;
  const artwork = bannerArtwork(banner);
  const target = bannerLink(banner?.destination, hasProducts ? '/shop' : '/#collections');
  return <section className="relative isolate flex min-h-0 flex-col overflow-hidden bg-[#eee8dc] md:min-h-[min(61vw,44rem)] md:justify-center" aria-labelledby="comfort-skin-headline">
    <div className={`${contentWidth} relative z-10 flex flex-1 items-center py-[clamp(2.75rem,7vw,7rem)] md:py-[clamp(3rem,7vw,7rem)]`}>
      <div className="max-w-[27rem] md:max-w-[48%] lg:max-w-[50%]">
        <p className="mb-4 flex items-center gap-2.5 text-xs font-[720] tracking-[.13em] uppercase motion-safe:transition-[opacity,translate] motion-safe:duration-500 motion-safe:starting:translate-y-2 motion-safe:starting:opacity-0">
          <span className="inline-block h-px w-5 bg-current" aria-hidden="true" /> Men’s underwear
        </p>
        <h1 id="comfort-skin-headline" className="font-display text-[clamp(2.95rem,9.8vw,5.85rem)] leading-[.94] font-[790] tracking-[-.065em] text-balance wrap-anywhere motion-safe:transition-[opacity,translate] motion-safe:delay-75 motion-safe:duration-500 motion-safe:starting:translate-y-4 motion-safe:starting:opacity-0 md:text-[clamp(3.8rem,6.4vw,7.5rem)]">
          {banner?.headline || 'Comfort starts underneath.'}
        </h1>
        <p className="mt-5 max-w-[32ch] text-base leading-relaxed text-[#413c36] motion-safe:transition-[opacity,translate] motion-safe:delay-150 motion-safe:duration-500 motion-safe:starting:translate-y-4 motion-safe:starting:opacity-0 lg:text-lg">
          {banner?.body || 'Men’s trunks for the everyday rotation. Explore single pairs and boxes of three.'}
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 motion-safe:transition-[opacity,translate] motion-safe:delay-200 motion-safe:duration-500 motion-safe:starting:translate-y-3 motion-safe:starting:opacity-0">
          <Link className={darkPill} to={target}>{cta || (hasProducts ? 'Shop underwear' : 'Explore the collection')} <ArrowUpRight size={17} aria-hidden="true" /></Link>
          <Link className={`${underlinedLink} gap-1.5 text-sm font-semibold`} to="/size-guide">Find your fit <ArrowRight size={14} aria-hidden="true" /></Link>
        </div>
      </div>
    </div>
    <div className={`relative isolate aspect-[4/3] overflow-hidden md:absolute md:inset-y-0 md:right-0 md:aspect-auto ${artwork ? 'md:w-[56%]' : 'md:w-full'}`}>
      {artwork ? <BannerImage banner={banner} hero /> : <picture>
        <source media="(max-width: 767px)" srcSet="/brand/comfort-skin-ribbon-mobile.webp" />
        <img className="absolute inset-0 size-full object-cover object-[78%_center] md:object-center motion-safe:transition-[scale] motion-safe:duration-1000 motion-safe:starting:scale-[1.045]" src="/brand/comfort-skin-ribbon.webp" alt="" fetchPriority="high" />
      </picture>}
      {!artwork && <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-[#eee8dc] to-transparent to-24% md:bg-linear-to-r md:from-[#eee8dc]/85 md:to-46%" aria-hidden="true" />}
    </div>
    <Link className="group absolute right-[clamp(1rem,3.8vw,4.5rem)] bottom-6 z-10 hidden size-12 place-items-center rounded-full border border-white/65 bg-[#fcfaf7]/90 text-[#171717] shadow-sm backdrop-blur-sm hover:bg-white md:grid" to="/#collections" aria-label="Explore the collection">
      <ArrowDown size={20} className="motion-safe:transition-transform motion-safe:group-hover:translate-y-0.5" aria-hidden="true" />
    </Link>
  </section>;
}

const featuredBrands = [
  { key: 'jockey', name: 'Jockey', caption: 'Heather tones and statement waistbands.', color: 'bg-[#e8e0d5]', bands: ['bg-[#22304b]', 'bg-[#b9b9b7]', 'bg-[#6b6f4d]'] },
  { key: 'tommy-hilfiger', name: 'Tommy Hilfiger', caption: 'Contrast waistbands in red, navy and blue.', color: 'bg-[#e4e7ea]', bands: ['bg-[#182632]', 'bg-[#a72832]', 'bg-[#32498a]'] },
  { key: 'calvin-klein', name: 'Calvin Klein', caption: 'Soft neutrals, graphic checks and prints.', color: 'bg-[#eee8e3]', bands: ['bg-[#3f3332]', 'bg-[#be9f87]', 'bg-[#b9b0cf]'] },
];

function BrandCollection({ collections, products }: { collections: Collection[]; products: Product[] }) {
  return <section id="collections" className={`${section} scroll-mt-24`}>
    <Reveal>
      <div className="mb-7 grid items-end gap-3 sm:grid-cols-[1fr_auto] sm:gap-5 lg:mb-10">
        <div>
          <h2 className={title}>Explore the collection</h2>
          <p className="mt-3 max-w-[58ch] text-[#554f48]">Find your style in the Jockey, Tommy Hilfiger and Calvin Klein range.</p>
        </div>
        <Link className={`${underlinedLink} gap-2 text-sm font-semibold`} to="/shop">View all underwear <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 lg:gap-4">
        {featuredBrands.map(({ name, key, caption, color, bands }) => {
          const collection = collections.find((entry) => (entry.slug === key || entry.slug === `brand-${key}`) && products.some((product) => inCollection(product, entry)));
          return <Link key={key} to={collection ? `/collections/${encodeURIComponent(collection.slug)}` : `/shop?q=${encodeURIComponent(name)}`}
            className={`group relative isolate flex min-h-[11.5rem] overflow-hidden rounded-[1.2rem] p-5 no-underline md:min-h-[15rem] lg:p-6 ${color}`}>
            <div className="pointer-events-none absolute right-[-1.4rem] bottom-[-.5rem] grid w-[58%] rotate-[-24deg] gap-1.5 opacity-90 motion-safe:transition-[translate,rotate] motion-safe:duration-500 motion-safe:group-hover:-translate-y-2 motion-safe:group-hover:rotate-[-18deg]" aria-hidden="true">
              {bands.map((band) => <span key={band} className={`h-4 rounded-full shadow-sm sm:h-5 lg:h-6 ${band}`} />)}
            </div>
            <div className="relative self-start">
              <h3 className="font-display text-[clamp(1.34rem,2.55vw,2.35rem)] leading-tight font-[800] tracking-[-.06em]">{name}</h3>
              <p className="mt-1.5 max-w-[24ch] text-sm text-[#4a453e]">{caption}</p>
            </div>
            <span className="absolute bottom-4 left-5 grid size-10 place-items-center rounded-full border border-black/20 bg-white/25 group-hover:bg-white/70 motion-safe:transition-colors lg:left-6" aria-hidden="true"><ArrowUpRight size={17} /></span>
          </Link>;
        })}
      </div>
    </Reveal>
  </section>;
}

function FeaturedProducts({ products }: { products: Product[] }) {
  const slider = useRef<HTMLDivElement>(null);
  const [controls, setControls] = useState({ previous: false, next: false });

  useEffect(() => {
    const track = slider.current;
    if (!track) return;
    function measure() {
      if (!track) return;
      const previous = track.scrollLeft > 2;
      const next = track.scrollLeft + track.clientWidth < track.scrollWidth - 2;
      setControls((current) => current.previous === previous && current.next === next ? current : { previous, next });
    }
    const resize = new ResizeObserver(measure);
    resize.observe(track);
    track.addEventListener('scroll', measure, { passive: true });
    measure();
    return () => {
      resize.disconnect();
      track.removeEventListener('scroll', measure);
    };
  }, [products.length]);

  function move(direction: number) {
    const track = slider.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.75,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return <section className="bg-[#f3f0eb]" aria-labelledby="featured-title">
    <Reveal className={section}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3 lg:mb-9">
        <h2 id="featured-title" className={title}>Find your everyday pair</h2>
        {(controls.previous || controls.next) && <div className="flex gap-2">
          <button className={roundButton} type="button" aria-label="Previous products" aria-controls="featured-products" disabled={!controls.previous} onClick={() => move(-1)}><ArrowLeft size={18} /></button>
          <button className={roundButton} type="button" aria-label="Next products" aria-controls="featured-products" disabled={!controls.next} onClick={() => move(1)}><ArrowRight size={18} /></button>
        </div>}
      </header>
      <div id="featured-products" ref={slider} className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 sm:gap-4 lg:gap-5" aria-label="Featured products" tabIndex={0}>
        {products.slice(0, 12).map((product) => <div key={product.id} className="min-w-0 shrink-0 basis-[66%] snap-start min-[500px]:basis-[47%] md:basis-[31%] xl:basis-[23.5%]">
          <ProductCard product={product} />
        </div>)}
      </div>
    </Reveal>
  </section>;
}

function PackArtwork({ pairs }: { pairs: 1 | 3 }) {
  return <div className="pointer-events-none absolute right-[-.5rem] bottom-2 w-1/2 min-w-[100px] max-w-[250px] rotate-[-18deg] sm:right-3 lg:right-8" aria-hidden="true">
    {Array.from({ length: pairs }, (_, index) => <div key={index} className="relative -mt-[.3rem] h-[clamp(1.6rem,4vw,3rem)] overflow-hidden rounded-lg border border-white/25 bg-[#2c2926] shadow-lg motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:-translate-y-1">
      <img src="/brand/comfort-skin-fabric-small.webp" alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-[center_70%]" />
    </div>)}
  </div>;
}

function PackOptions() {
  const options = [
    { pairs: 1, title: 'Single pairs', copy: 'Choose one pair in your preferred colour and size.', className: 'bg-[#eee9e1]' },
    { pairs: 3, title: 'Boxes of three', copy: 'Stock up with three pairs per box.', className: 'bg-[#e4e3de]' },
  ] as const;
  return <section className={section} aria-labelledby="pack-options-heading">
    <Reveal>
      <h2 id="pack-options-heading" className={`${title} mb-7 lg:mb-10`}>Choose your pack</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:gap-4">
        {options.map((option) => <Link to={`/shop?pack=${option.pairs}`} key={option.pairs}
          className={`group relative isolate flex min-h-[12rem] overflow-hidden rounded-[1.2rem] p-5 no-underline sm:p-7 lg:min-h-[15rem] lg:p-8 ${option.className}`}>
          <PackArtwork pairs={option.pairs} />
          <div className="relative flex max-w-[65%] flex-col items-start">
            <h3 className="font-display text-[clamp(1.5rem,3.6vw,2.8rem)] leading-tight font-[790] tracking-[-.06em]">{option.title}</h3>
            <p className="mt-1.5 max-w-[24ch] text-sm leading-relaxed text-[#4a453e] sm:text-base">{option.copy}</p>
            <span className="mt-auto flex min-h-10 items-end gap-2 pt-3 text-sm font-semibold">Browse styles <ArrowRight className={arrow} size={17} aria-hidden="true" /></span>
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
    <section className="bg-[#1a1918] text-[#f6f2ec]" aria-labelledby="fit-title">
      <div className="mx-auto grid max-w-[1640px] md:grid-cols-[1fr_1fr]">
        <div className="relative order-2 min-h-[15rem] overflow-hidden bg-[#292723] md:order-1 md:min-h-[25rem]">
          <img className="absolute inset-0 size-full object-cover" src="/brand/comfort-skin-fabric.webp" srcSet="/brand/comfort-skin-fabric-small.webp 640w, /brand/comfort-skin-fabric.webp 1440w" sizes="(max-width: 767px) 100vw, 50vw" alt="" loading="lazy" />
        </div>
        <Reveal className="order-1 grid content-center justify-items-start px-[clamp(1.25rem,6vw,6rem)] py-[clamp(3rem,6vw,6rem)] md:order-2">
          <Ruler size={28} strokeWidth={1.5} className="mb-5" aria-hidden="true" />
          <h2 id="fit-title" className={title}>Find your fit</h2>
          <p className="mt-4 max-w-[38ch] leading-relaxed text-[#e0dad0]">Start with your waist measurement. Then compare it with the size guidance on the style you’re shopping for.</p>
          <Link className={`${lightPill} mt-6`} to="/size-guide">View the size guide <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </Reveal>
      </div>
    </section>
    <section className={section} aria-labelledby="help-heading">
      <Reveal className="grid items-start gap-8 lg:grid-cols-[.87fr_1.13fr] lg:gap-16">
        <div>
          <h2 id="help-heading" className={title}>Good to know</h2>
          <ul className="mt-5 grid gap-2">
            {shoppingLinks.map(({ title, text, to, Icon }) => <li key={to}>
              <Link to={to} className="group grid min-h-16 grid-cols-[auto_1fr_auto] items-start gap-3 rounded-xl px-0 py-2 no-underline motion-safe:transition-colors hover:bg-[#f3f0eb] sm:px-2">
                <Icon size={21} strokeWidth={1.75} className="mt-0.5" aria-hidden="true" />
                <span><strong className="block font-semibold">{title}</strong><span className="block text-sm text-[#554f48]">{text}</span></span>
                <ArrowRight size={16} className={`${arrow} mt-1`} aria-hidden="true" />
              </Link>
            </li>)}
          </ul>
        </div>
        <div className="border-y border-[#d8d3ca]">
          {questions.map(({ question, answer, path, link }) => <details key={question} className="group border-b border-[#d8d3ca] last:border-b-0">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 font-semibold [&::-webkit-details-marker]:hidden">{question}<ChevronDown className="shrink-0 motion-safe:transition-transform group-open:rotate-180" size={18} aria-hidden="true" /></summary>
            <p className="max-w-[59ch] text-[#554f48]">{answer}</p>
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
  const hero = banners.find((banner) => ['hero', 'home'].includes(banner.placement));
  return <div className="bg-[#fcfaf7] text-[#171717]">
    <HomeHero banner={hero} hasProducts={products.length > 0} />
    {catalog.error && <section className={`${contentWidth} py-6`} aria-label="Catalog status"><Failure message={catalog.error} retry={catalog.retry} /></section>}
    <BrandCollection collections={collections.data ?? []} products={products} />
    {products.length > 0 && <FeaturedProducts products={featured.length > 2 ? featured : products} />}
    <PackOptions />
    <ShoppingGuide />
  </div>;
}
