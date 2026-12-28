import fashionStudio from './artwork/fashion-studio.webp';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CampaignBanner } from './CampaignBanner';
import type { Banner } from './model';

const desktopControls = '(min-width: 48rem)';

export function BannerCarousel({ slides, label, featured = false, renderSlide }: {
  slides: Banner[]; label: string; featured?: boolean; renderSlide?: (slide: Banner) => ReactNode;
}) {
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [showControls, setShowControls] = useState(() => window.matchMedia(desktopControls).matches);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const id = useId();
  const count = slides.length;
  const index = position % Math.max(count, 1);
  const slide = slides[index];
  const rotating = showControls && count > 1 && playing && !hovered && !focused;

  useEffect(() => {
    const media = window.matchMedia(desktopControls);
    const update = () => setShowControls(media.matches);
    media.addEventListener('change', update);
    update();
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setPosition((value) => (value + 1) % count);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [count, rotating]);

  if (!slide) return null;

  function move(change: number) {
    setPosition((value) => (value + count + change) % count);
  }

  return <section aria-label={label} aria-roledescription="carousel" className={`relative min-w-0 ${featured ? 'scroll-mt-30' : 'scroll-mt-20'} ${count > 1 ? (featured ? 'max-md:[&_[data-banner-copy]]:pb-10' : 'max-md:[&_[data-banner-copy]]:pb-12') : ''}`}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
    }}
    onKeyDown={(event) => {
      if (count < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }}>
    <div id={id} aria-live={rotating ? 'off' : 'polite'} className="min-w-0" onTouchStart={(event) => {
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
    {count > 1 && <div role="group" aria-label="Banner navigation" className="absolute bottom-2 left-5 z-10 flex w-fit max-w-[calc(100%-2.5rem)] items-center overflow-x-auto sm:left-6 md:right-3 md:bottom-3 md:left-auto md:max-w-[calc(50%-1.5rem)] md:gap-1 md:rounded-md md:border md:border-neutral-200 md:bg-neutral-50 md:px-1 md:shadow-sm">
      <button className="hidden size-11 shrink-0 place-items-center rounded-md hover:bg-neutral-200 md:grid" type="button" aria-label="Previous banner" aria-controls={id} onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
      {slides.map((item, itemIndex) => <button key={item.id} className="grid size-7 shrink-0 place-items-center rounded-md md:size-9 md:hover:bg-neutral-200" type="button" aria-label={`Show ${item.headline}`} aria-current={index === itemIndex ? 'true' : undefined} aria-controls={id} onClick={() => setPosition(itemIndex)}>
        <span className={`h-2 rounded-full border border-white/80 md:border-[#2b2b2b] motion-safe:transition-[width,background-color] ${index === itemIndex ? 'w-3.5 md:w-5' : 'w-2'} ${index === itemIndex ? 'bg-white md:bg-[#2b2b2b]' : 'bg-transparent'}`} aria-hidden="true" />
      </button>)}
      <button className="hidden size-11 shrink-0 place-items-center rounded-md hover:bg-neutral-200 md:grid" type="button" aria-label="Next banner" aria-controls={id} onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true" /></button>
      <button className="hidden size-11 shrink-0 place-items-center rounded-md hover:bg-neutral-200 md:grid" type="button" aria-label={playing ? 'Pause banner rotation' : 'Start banner rotation'} aria-controls={id} onClick={() => setPlaying((value) => !value)}>
        {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
      </button>
    </div>}
  </section>;
}

export const packBanner: Banner = {
  id: 'three-piece-boxes', placement: 'collection', headline: 'তিন পিসের বক্স',
  body: 'তিন পিস একসঙ্গে নিতে চাইলে এই বক্সগুলো দেখুন।', cta: 'Browse boxes of three',
  destination: '/products/boxer', desktopImage: fashionStudio,
  alt: 'Folded cotton basics and a kraft box on a studio table',
};

export const fitBanner: Banner = {
  id: 'find-your-size', placement: 'collection', headline: 'সঠিক সাইজ বেছে নিন',
  body: 'কোমরের মাপ নিয়ে পণ্যের সাইজ চার্টে মিলিয়ে নিন।', cta: 'Open the size guide',
  destination: '/size-guide', desktopImage: '/catalog/comfort-skin-waist-guide.webp', alt: 'A measuring tape held level around the waist',
};

export const wholesaleBanner: Banner = {
  id: 'bulk-trunks', placement: 'wholesale', headline: 'দোকানের জন্য পাইকারি অর্ডার',
  body: 'কোন পণ্য আর কোন সাইজ লাগবে জানালে আমরা দাম বলে দেব।', cta: 'Apply for a trade account',
  destination: '/wholesale/portal', desktopImage: '/catalog/comfort-skin-trade-studio.webp', alt: 'Retail packaging arranged in a studio',
};

export const shopBanners = [packBanner, fitBanner, wholesaleBanner];
