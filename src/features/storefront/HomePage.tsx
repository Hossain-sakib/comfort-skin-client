import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Boxes, ChevronDown, Droplets, Ruler, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Failure } from '../../components/Page';
import { inCollection } from '../catalog/collections';
import { ProductCard } from '../catalog/ProductGrid';
import { BannerImage, bannerArtwork } from './CampaignBanner';
import { BannerCarousel, fitBanner, packBanner } from './BannerCarousel';
import { Reveal } from './Reveal';
import { bannerLink, useResource, type Banner, type Collection, type Product } from './model';
import { contentWidth, underlinedLink } from './styles';

const title = 'font-display text-[clamp(2.35rem,5.5vw,5rem)] leading-[.98] tracking-[-.037em] text-balance';
const section = `${contentWidth} snap-start scroll-mt-20 py-[clamp(3.5rem,8vw,7.5rem)]`;
const actionLink = 'group inline-flex min-h-12 w-fit items-center justify-center gap-3 rounded-md border border-transparent px-5 py-3 text-sm font-semibold no-underline motion-safe:transition-colors';
const darkLink = `${actionLink} bg-[#171717] text-white hover:bg-[#363330]`;
const lightLink = `${actionLink} bg-[#fcfaf7] text-[#171717] hover:bg-white`;
const arrow = 'shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5';
const slideButton = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-md border border-current hover:bg-black/6 motion-safe:transition-colors';

function HomeHero({ banner }: { banner: Banner }) {
  const cta = banner.cta || banner.ctaLabel || banner.ctaText;
  return <div className="grid w-full overflow-hidden bg-[#eee7db] md:min-h-[calc(100svh-6.9rem)] md:grid-cols-2">
    <div className="grid min-w-0 content-center justify-items-start px-[clamp(1rem,5vw,6rem)] py-[clamp(2.8rem,7vw,7rem)] md:pb-[max(5.25rem,7vw)]">
      {banner.id === 'export-quality' && <p className="mb-3 text-xs font-semibold tracking-[.14em] text-[#685847] uppercase">Export quality</p>}
      <h1 className="max-w-[12ch] font-display text-[clamp(3.25rem,11vw,6rem)] leading-[.93] tracking-[-.035em] text-balance wrap-anywhere motion-safe:transition-[opacity,translate] motion-safe:duration-700 motion-safe:starting:translate-y-4 motion-safe:starting:opacity-0 md:text-[clamp(4rem,7.55vw,9rem)]">
        {banner.headline}
      </h1>
      {banner.body && <p className="mt-5 max-w-[35ch] text-base leading-relaxed wrap-anywhere text-[#52483d] motion-safe:transition-[opacity,translate] motion-safe:delay-150 motion-safe:duration-500 motion-safe:starting:translate-y-4 motion-safe:starting:opacity-0 lg:text-lg">
        {banner.body}
      </p>}
      <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 motion-safe:transition-[opacity,translate] motion-safe:delay-200 motion-safe:duration-500 motion-safe:starting:translate-y-3 motion-safe:starting:opacity-0">
        <Link className={darkLink} to={bannerLink(banner.destination, '/shop')}>{cta || 'Shop trunks'} <ArrowUpRight size={17} aria-hidden="true" /></Link>
        {banner.destination !== '/size-guide' && <Link className={`${underlinedLink} gap-1.5 text-sm font-semibold`} to="/size-guide">Size guide <ArrowRight size={14} aria-hidden="true" /></Link>}
      </div>
    </div>
    <div className="relative min-h-[min(76vw,24rem)] overflow-hidden bg-[#d5cbbb] md:min-h-0">
      {bannerArtwork(banner) ? <BannerImage banner={banner} hero /> : <picture>
        <source media="(max-width: 767px)" srcSet="/brand/comfort-skin-ribbon-mobile.webp" />
        <img className="absolute inset-0 size-full object-cover object-[83%_center] motion-safe:transition-[scale] motion-safe:duration-1000 motion-safe:starting:scale-[1.06]" src="/brand/comfort-skin-ribbon.webp" alt="" fetchPriority="high" />
      </picture>}
    </div>
  </div>;
}

const exportBanner: Banner = {
  id: 'export-quality', placement: 'hero', headline: 'Men’s trunks',
  body: 'Jockey, Tommy Hilfiger and Calvin Klein. Single pairs and boxes of three.',
  cta: 'Shop the collection', destination: '/shop',
};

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
          <h2 className={title}>Shop by brand</h2>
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
            <span className="absolute bottom-4 left-5 grid size-10 place-items-center rounded-md border border-black/20 bg-white/25 group-hover:bg-white/70 motion-safe:transition-colors lg:left-6" aria-hidden="true"><ArrowUpRight size={17} /></span>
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

  return <section className="snap-start scroll-mt-20 bg-[#f3f0eb]" aria-labelledby="featured-title">
    <Reveal className={section}>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3 lg:mb-9">
        <h2 id="featured-title" className={title}>Find your everyday pair</h2>
        {(controls.previous || controls.next) && <div className="flex gap-2">
          <button className={slideButton} type="button" aria-label="Previous products" aria-controls="featured-products" disabled={!controls.previous} onClick={() => move(-1)}><ArrowLeft size={18} /></button>
          <button className={slideButton} type="button" aria-label="Next products" aria-controls="featured-products" disabled={!controls.next} onClick={() => move(1)}><ArrowRight size={18} /></button>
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
    <section className="snap-start scroll-mt-20 bg-[#1a1918] text-[#f6f2ec]" aria-labelledby="fit-title">
      <div className="grid w-full md:grid-cols-2">
        <div className="relative order-2 min-h-[15rem] overflow-hidden bg-[#292723] md:order-1 md:min-h-[25rem]">
          <img className="absolute inset-0 size-full object-cover" src="/brand/comfort-skin-fabric.webp" srcSet="/brand/comfort-skin-fabric-small.webp 640w, /brand/comfort-skin-fabric.webp 1440w" sizes="(max-width: 767px) 100vw, 50vw" alt="" loading="lazy" />
        </div>
        <Reveal className="order-1 grid content-center justify-items-start px-[clamp(1.25rem,6vw,6rem)] py-[clamp(3rem,6vw,6rem)] md:order-2">
          <Ruler size={28} strokeWidth={1.5} className="mb-5" aria-hidden="true" />
          <h2 id="fit-title" className={title}>Find your fit</h2>
          <p className="mt-4 max-w-[38ch] leading-relaxed text-[#e0dad0]">Start with your waist measurement. Then compare it with the size guidance on the style you’re shopping for.</p>
          <Link className={`${lightLink} mt-6`} to="/size-guide">View the size guide <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </Reveal>
      </div>
    </section>
    <section className={`${section} grid gap-6 md:grid-cols-[.82fr_1.18fr] md:items-start`} aria-labelledby="care-title">
      <Reveal>
        <Droplets className="mb-4" size={26} strokeWidth={1.5} aria-hidden="true" />
        <h2 id="care-title" className={title}>Make each pair last</h2>
      </Reveal>
      <Reveal className="grid gap-3 text-[#554f48]">
        <p>Follow the care label for the style you buy. Wash dark and light colours separately, and avoid high heat where the label calls for a gentler setting.</p>
        <p>Keep the box and order reference if an item arrives damaged or incorrect.</p>
        <Link className={`${underlinedLink} w-fit gap-2 text-sm font-semibold`} to="/help">Delivery and returns <ArrowRight size={15} aria-hidden="true" /></Link>
      </Reveal>
    </section>
    <section className={`${section} border-t border-[#e1dacd]`} aria-labelledby="help-heading">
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
  const hero = [...banners.filter((banner) => ['hero', 'home'].includes(banner.placement)), exportBanner, packBanner, fitBanner];
  return <div className="bg-[#fcfaf7] text-[#171717]">
    <BannerCarousel slides={hero} label="Shop campaigns" featured renderSlide={(slide) => <HomeHero banner={slide} />} />
    {catalog.error && <section className={`${contentWidth} py-6`} aria-label="Catalog status"><Failure message={catalog.error} retry={catalog.retry} /></section>}
    <BrandCollection collections={collections.data ?? []} products={products} />
    {products.length > 0 && <FeaturedProducts products={featured.length > 2 ? featured : products} />}
    <PackOptions />
    <ShoppingGuide />
  </div>;
}
