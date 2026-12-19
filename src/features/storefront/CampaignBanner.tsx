import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { bannerLink, contentLanguage, responsiveMedia, type Banner } from './model';
import fashionWeekend from './artwork/fashion-weekend.webp';
import { buttonWhite, campaignActions } from './styles';

export function bannerArtwork(banner?: Banner) {
  const mobile = banner?.mobileImage || banner?.mobileImageUrl;
  const desktop = banner?.desktopImage || banner?.desktopImageUrl || mobile;
  return desktop ? { desktop, mobile } : undefined;
}

export function BannerImage({ banner, hero = false }: { banner?: Banner; hero?: boolean }) {
  const artwork = bannerArtwork(banner);
  if (!artwork) return null;
  const isLegacyModelPhoto = (url: string) => /\/(?:campaign-model-[^/?#]+|comfort-skin-model-campaign)\.webp(?:[?#]|$)/i.test(url);
  const replaced = isLegacyModelPhoto(artwork.desktop);
  const desktop = replaced ? fashionWeekend : artwork.desktop;
  const mobile = artwork.mobile && !isLegacyModelPhoto(artwork.mobile) ? artwork.mobile : undefined;
  const alt = replaced ? 'Linen overshirt, cap and wristwatch on warm limestone' : banner?.altText ?? banner?.alt ?? '';
  return <CampaignPicture key={JSON.stringify([desktop, mobile])} desktop={desktop} mobile={mobile} alt={alt} hero={hero} />;
}

function CampaignPicture({ desktop, mobile, alt, hero }: { desktop: string; mobile?: string; alt: string; hero: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const sizes = '(max-width: 767px) 100vw, 50vw';
  const fallback = attempt > 1;
  const retry = Boolean(mobile || responsiveMedia(desktop));
  return <picture key={attempt} className="absolute inset-0 block">
    {attempt === 0 && mobile && <source media="(max-width: 767px)" srcSet={responsiveMedia(mobile) ?? mobile} sizes={sizes} />}
    <img
      className="block h-full w-full object-cover"
      src={fallback ? fashionWeekend : desktop}
      srcSet={attempt === 0 ? responsiveMedia(desktop) : undefined}
      sizes={sizes}
      fetchPriority={hero ? 'high' : undefined}
      loading={hero ? undefined : 'lazy'}
      alt={fallback ? 'Linen overshirt, cap and wristwatch on warm limestone' : alt}
      onError={() => { if (!fallback && desktop !== fashionWeekend) setAttempt(attempt === 0 && retry ? 1 : 2); else if (attempt === 0 && retry) setAttempt(1); }}
    />
  </picture>;
}

export const secondaryBannerButton = 'inline-flex min-h-12 min-w-0 items-center justify-center rounded-md border border-neutral-500 bg-neutral-800 px-2 py-2 text-center text-sm font-semibold whitespace-nowrap text-white no-underline hover:bg-neutral-700 motion-safe:transition-colors';

export function BannerFrame({ artwork, children, actions, featured = false, mobileOverlay = false }: {
  artwork: ReactNode;
  children: ReactNode;
  actions: ReactNode;
  featured?: boolean;
  mobileOverlay?: boolean;
}) {
  return <div className="@container w-full min-w-0 max-w-full"><section className={`relative grid w-full min-w-0 max-w-full overflow-hidden rounded-md bg-neutral-950 text-white md:grid-cols-2 ${featured ? 'md:min-h-[max(540px,33.334cqw)] lg:min-h-[max(620px,33.334cqw)]' : 'border border-neutral-800 md:min-h-[max(23rem,33.334cqw)]'}`}>
    <div className={`relative aspect-[1.35] min-w-0 overflow-hidden bg-neutral-800 md:order-2 md:aspect-auto ${mobileOverlay ? 'max-md:absolute max-md:inset-0 max-md:aspect-auto max-md:[&_img]:object-[60%_center]' : ''}`}>
      {artwork}
      {mobileOverlay && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-black via-black/75 to-transparent md:hidden" />}
    </div>
    <div data-banner-copy className={`relative flex min-w-0 flex-col justify-center gap-4 px-5 py-6 md:gap-5 sm:px-6 md:px-[clamp(1.5rem,4.5vw,5.5rem)] md:py-10 ${mobileOverlay ? 'max-md:min-h-[25rem] max-md:justify-end max-md:pt-32' : ''}`}>
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
      <div className={campaignActions} aria-label="Banner actions" role="group">{actions}</div>
    </div>
  </section></div>;
}

export function BannerActions({ banner }: { banner: Banner }) {
  const destination = bannerLink(banner.destination, '/shop');
  const alreadyShop = destination.split(/[?#]/)[0] === '/shop';
  const secondary = alreadyShop ? { to: '/wholesale', label: 'Shop wholesale' } : { to: '/shop', label: 'Shop retail' };
  const label = banner.cta || banner.ctaLabel || banner.ctaText;
  const primary = label === 'Apply for a trade account' ? 'Apply for trade' : label || (alreadyShop ? 'Shop trunks' : 'Learn more');
  return <>
    <Link className={buttonWhite} to={destination} title={primary}><span className="min-w-0 truncate">{primary}</span></Link>
    <Link className={secondaryBannerButton} to={secondary.to}>{secondary.label}</Link>
  </>;
}

export function CampaignBanner({ banner }: { banner: Banner }) {
  const artwork = bannerArtwork(banner) ? banner : { ...banner, desktopImage: fashionWeekend, alt: '' };
  return <BannerFrame artwork={<BannerImage banner={artwork} />} actions={<BannerActions banner={banner} />}>
    <h2 lang={contentLanguage(banner.headline)} className="font-display text-[clamp(1.5rem,3.45vw,3rem)] leading-[1.12] font-bold tracking-[-.055em] text-balance wrap-anywhere">{banner.headline}</h2>
    {banner.body && <p lang={contentLanguage(banner.body)} className="max-w-[40ch] leading-relaxed wrap-anywhere text-neutral-300">{banner.body}</p>}
  </BannerFrame>;
}
