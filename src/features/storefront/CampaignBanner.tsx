import { Link } from 'react-router-dom';
import { bannerLink, responsiveMedia, type Banner } from './model';
import { buttonWhite } from './styles';

export function bannerArtwork(banner?: Banner) {
  const mobile = banner?.mobileImage || banner?.mobileImageUrl;
  const desktop = banner?.desktopImage || banner?.desktopImageUrl || mobile;
  return desktop ? { desktop, mobile } : undefined;
}

export function BannerImage({ banner, hero = false }: { banner?: Banner; hero?: boolean }) {
  const artwork = bannerArtwork(banner);
  if (!artwork) return null;
  const { desktop, mobile } = artwork;
  const sizes = hero ? '(max-width: 767px) 100vw, 58vw' : '100vw';
  return <picture className="absolute inset-0 block">
    {mobile && <source media="(max-width: 767px)" srcSet={responsiveMedia(mobile) ?? mobile} sizes={sizes} />}
    <img
      className="block h-full w-full object-cover"
      src={desktop}
      srcSet={responsiveMedia(desktop)}
      sizes={sizes}
      fetchPriority={hero ? 'high' : undefined}
      loading={hero ? undefined : 'lazy'}
      alt={banner?.altText ?? banner?.alt ?? ''}
    />
  </picture>;
}

export function CampaignBanner({ banner }: { banner: Banner }) {
  const label = banner.cta || banner.ctaLabel || banner.ctaText;
  const hasArtwork = !!bannerArtwork(banner);
  return <section className={`relative isolate mb-8 grid content-end overflow-hidden bg-[#151515] p-[clamp(1.35rem,5.3vw,4.75rem)] text-white ${hasArtwork ? 'min-h-[clamp(250px,34vw,480px)]' : ''}`}>
    {hasArtwork && <div className="absolute inset-0 -z-10 after:absolute after:inset-0 after:bg-linear-to-tr after:from-black/90 after:via-black/55 after:to-black/15">
      <BannerImage banner={banner} />
    </div>}
    <div className="max-w-[42rem]">
      <h2 className="font-display text-[clamp(2rem,4.8vw,4.25rem)] leading-[1.02] font-extrabold tracking-[-.06em] text-balance">{banner.headline}</h2>
      {banner.body && <p className="mt-3 max-w-[52ch] leading-[1.55] text-white/90">{banner.body}</p>}
      {label && <Link className={`${buttonWhite} mt-5`} to={bannerLink(banner.destination, '/shop')}>{label}</Link>}
    </div>
  </section>;
}
