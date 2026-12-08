import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { CampaignBanner } from './CampaignBanner';
import type { Banner } from './model';

const control = 'grid min-h-10 w-8 shrink-0 place-items-center rounded-sm text-[#211f1b] hover:bg-[#ebe3d8] focus-visible:outline-offset-[-3px] motion-safe:transition-colors';

export function BannerCarousel({ slides, label, featured = false, renderSlide }: {
  slides: Banner[]; label: string; featured?: boolean; renderSlide?: (slide: Banner) => ReactNode;
}) {
  const [position, setPosition] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const region = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const id = useId();
  const count = slides.length;
  const index = position % Math.max(count, 1);
  const slide = slides[index];
  const rotating = featured && count > 1 && motionAllowed && !paused && !hovered && !focused && visible;

  useEffect(() => {
    if (!featured || !region.current) return;
    const media = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const change = () => setMotionAllowed(media.matches);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(region.current);
    media.addEventListener('change', change);
    change();
    return () => { observer.disconnect(); media.removeEventListener('change', change); };
  }, [featured]);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setPosition((value) => (value + 1) % count);
    }, 8500);
    return () => window.clearInterval(timer);
  }, [count, rotating]);

  if (!slide) return null;

  function move(change: number) {
    setPosition((value) => (value + count + change) % count);
  }

  return <section ref={region} aria-label={label} aria-roledescription="carousel" className={`relative min-w-0 snap-start ${featured ? 'scroll-mt-30' : 'scroll-mt-20'}`}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => {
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
    {count > 1 && <div role="group" aria-label="Banner navigation" className="absolute right-3 bottom-3 z-10 flex max-w-[calc(100%-1.5rem)] items-center overflow-x-auto rounded-md border border-white/65 bg-[#fffdf8]/95 shadow-sm backdrop-blur-sm">
      {slides.map((item, itemIndex) => <button key={item.id} className={control} type="button" aria-label={`Show banner ${itemIndex + 1}`} aria-current={index === itemIndex ? 'true' : undefined} aria-controls={id} onClick={() => setPosition(itemIndex)}>
        <span className={`size-2 rounded-full border border-[#302a23] motion-safe:transition-colors ${index === itemIndex ? 'bg-[#302a23]' : 'bg-transparent'}`} aria-hidden="true" />
      </button>)}
      {featured && motionAllowed && <button className={`${control} w-10 border-s border-[#e0d8cc]`} type="button" aria-label={paused ? 'Play banners' : 'Pause banners'} aria-controls={id} onClick={() => setPaused(!paused)}>{paused ? <Play size={14} /> : <Pause size={14} />}</button>}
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
  destination: '/size-guide', desktopImage: '/brand/comfort-skin-ribbon.webp', mobileImage: '/brand/comfort-skin-ribbon-mobile.webp',
};

export const wholesaleBanner: Banner = {
  id: 'bulk-trunks', placement: 'wholesale', headline: 'Buy for your business',
  body: 'Apply for trade pricing and request quotes for orders by size and SKU.', cta: 'Apply for a trade account',
  destination: '/wholesale/portal', desktopImage: '/brand/comfort-skin-fabric.webp', mobileImage: '/brand/comfort-skin-fabric-small.webp',
};

export const shopBanners = [packBanner, fitBanner, wholesaleBanner];
