import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { CampaignBanner } from './CampaignBanner';
import type { Banner } from './model';
import { contentWidth } from './styles';

const control = 'grid size-11 shrink-0 place-items-center rounded-md border border-[#d3c9bc] bg-[#fffdf8] text-[#211f1b] hover:bg-[#ebe3d8] motion-safe:transition-colors';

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
    {count > 1 && <div className={`${featured ? `${contentWidth} md:absolute md:bottom-3 md:left-0 md:z-10 md:w-1/2 md:px-[clamp(1rem,5vw,6rem)]` : ''} flex min-h-14 flex-wrap items-center justify-between gap-2 py-2 text-sm text-[#554b40]`}>
      <p className="tabular-nums">{index + 1} / {count}</p>
      <div className="flex items-center gap-2">
        {featured && motionAllowed && <button className={control} type="button" aria-label={paused ? 'Play banners' : 'Pause banners'} aria-controls={id} onClick={() => setPaused(!paused)}>{paused ? <Play size={17} /> : <Pause size={17} />}</button>}
        <button className={control} type="button" aria-label="Previous banner" aria-controls={id} onClick={() => move(-1)}><ArrowLeft size={19} /></button>
        <button className={control} type="button" aria-label="Next banner" aria-controls={id} onClick={() => move(1)}><ArrowRight size={19} /></button>
      </div>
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
