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
    {count > 1 && <div role="group" aria-label="Banner navigation" className="absolute right-3 bottom-3 z-10 flex max-w-[calc(100%-1.5rem)] items-center overflow-x-auto rounded-md border border-white/65 bg-[#fdfdfd]/95 shadow-sm backdrop-blur-sm">
      {slides.map((item, itemIndex) => <button key={item.id} className={control} type="button" aria-label={`Show banner ${itemIndex + 1}`} aria-current={index === itemIndex ? 'true' : undefined} aria-controls={id} onClick={() => setPosition(itemIndex)}>
        <span className={`size-2 rounded-full border border-[#2b2b2b] motion-safe:transition-colors ${index === itemIndex ? 'bg-[#2b2b2b]' : 'bg-transparent'}`} aria-hidden="true" />
      </button>)}

    </div>}
  </section>;
}

export const packBanner: Banner = {
  id: 'three-piece-boxes', placement: 'collection', headline: 'Three-piece boxes',
  body: 'Shop by pack size and find the styles you want to keep in rotation.', cta: 'Browse boxes of three',
  destination: '/shop?pack=3', desktopImage: '/brand/comfort-skin-fabric.webp', mobileImage: '/brand/comfort-skin-fabric-small.webp',
};

export const fitBanner: Banner = {
  id: 'find-your-size', placement: 'collection', headline: 'Find your size',
  body: 'Measure where the waistband sits and check each style’s size guide.', cta: 'Open the size guide',
  destination: '/size-guide',
};

export const wholesaleBanner: Banner = {
  id: 'bulk-trunks', placement: 'wholesale', headline: 'Buy for your business',
  body: 'Apply for trade pricing and request quotes for orders by size and SKU.', cta: 'Apply for a trade account',
  destination: '/wholesale/portal',
};

export const shopBanners = [packBanner, fitBanner, wholesaleBanner];
