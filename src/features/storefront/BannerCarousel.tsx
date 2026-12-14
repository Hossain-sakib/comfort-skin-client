import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useId, useRef, useState, type ReactNode } from 'react';
import { CampaignBanner } from './CampaignBanner';
import type { Banner } from './model';

const control = 'grid min-h-10 w-8 shrink-0 place-items-center rounded-sm text-[#1f1f1f] hover:bg-[#e4e4e4] focus-visible:outline-offset-[-3px] motion-safe:transition-colors';

export function BannerCarousel({ slides, label, featured = false, renderSlide }: {
  slides: Banner[]; label: string; featured?: boolean; renderSlide?: (slide: Banner) => ReactNode;
}) {
  const [position, setPosition] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const id = useId();
  const count = slides.length;
  const index = position % Math.max(count, 1);
  const slide = slides[index];
  if (!slide) return null;

  function move(change: number) {
    setPosition((value) => (value + count + change) % count);
  }

  return <section aria-label={label} aria-roledescription="carousel" className={`relative min-w-0 ${featured ? 'scroll-mt-30' : 'scroll-mt-20'}`}
    onKeyDown={(event) => {
      if (count < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }}>
    <div id={id} aria-live="polite" className="min-w-0" onTouchStart={(event) => {
      const start = event.touches[0];
      touch.current = start ? { x: start.clientX, y: start.clientY } : null;
    }} onTouchEnd={(event) => {
      const start = touch.current;
      const end = event.changedTouches[0];
      touch.current = null;
      if (!start || !end || count < 2) return;
      const dx = end.clientX - start.x;
      if (Math.abs(dx) >= 52 && Math.abs(dx) > 1.25 * Math.abs(end.clientY - start.y)) move(dx > 0 ? -1 : 1);
    }}>
      <div key={slide.id} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${count}`} className="min-w-0 motion-safe:transition-opacity motion-safe:duration-500 motion-safe:starting:opacity-0">
        {renderSlide ? renderSlide(slide) : <CampaignBanner banner={slide} />}
      </div>
    </div>
    {count > 1 && <div role="group" aria-label="Banner navigation" className={`flex max-w-full items-center overflow-x-auto ${featured ? 'mx-auto mt-3 w-fit gap-1 rounded-md border border-neutral-200 bg-neutral-50 px-1 shadow-sm' : 'absolute right-3 bottom-3 z-10 rounded-md border border-black/10 bg-white/95 shadow-sm'}`}>
      {featured && <button className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-neutral-200" type="button" aria-label="Previous banner" aria-controls={id} onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>}
      {slides.map((item, itemIndex) => <button key={item.id} className={featured ? 'grid size-9 shrink-0 place-items-center rounded-md hover:bg-neutral-200' : control} type="button" aria-label={`Show ${item.headline}`} aria-current={index === itemIndex ? 'true' : undefined} aria-controls={id} onClick={() => setPosition(itemIndex)}>
        <span className={`h-2 rounded-full border border-[#2b2b2b] motion-safe:transition-[width,background-color] ${featured && index === itemIndex ? 'w-5' : 'w-2'} ${index === itemIndex ? 'bg-[#2b2b2b]' : 'bg-transparent'}`} aria-hidden="true" />
      </button>)}
      {featured && <button className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-neutral-200" type="button" aria-label="Next banner" aria-controls={id} onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true" /></button>}
    </div>}
  </section>;
}

export const packBanner: Banner = {
  id: 'three-piece-boxes', placement: 'collection', headline: 'Three-piece boxes',
  body: 'Shop by pack size and find the styles you want to keep in rotation.', cta: 'Browse boxes of three',
  destination: '/shop?pack=3', desktopImage: '/catalog/comfort-skin-wholesale-banner.webp', mobileImage: '/catalog/comfort-skin-wholesale-banner-mobile.webp',
};

export const fitBanner: Banner = {
  id: 'find-your-size', placement: 'collection', headline: 'Find your size',
  body: 'Measure where the waistband sits and check each style’s size guide.', cta: 'Open the size guide',
  destination: '/size-guide', desktopImage: '/catalog/comfort-skin-textile-editorial.webp', mobileImage: '/catalog/comfort-skin-textile-editorial-mobile.webp',
};

export const wholesaleBanner: Banner = {
  id: 'bulk-trunks', placement: 'wholesale', headline: 'Buy for your business',
  body: 'Apply for trade pricing and request quotes for orders by size and SKU.', cta: 'Apply for a trade account',
  destination: '/wholesale/portal', desktopImage: '/catalog/comfort-skin-studio-ribbon.webp', mobileImage: '/catalog/comfort-skin-studio-ribbon-mobile.webp',
};

export const shopBanners = [packBanner, fitBanner, wholesaleBanner];
