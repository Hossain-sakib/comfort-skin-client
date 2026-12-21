import type { Product, ProductImage } from '../storefront/model';
import catalogImageWidths from './image-widths.json';

export function imageAt(product: Product, position: number): ProductImage | undefined {
  const image = product.images?.[position];
  const alt = `${product.name}, ${['front', 'back', 'fabric detail'][position] ?? 'product view'}`;
  if (typeof image === 'string') return image.trim() ? { url: image.trim(), alt } : undefined;
  const url = image?.url?.trim() || image?.src?.trim();
  return url ? { ...image, url, alt: image?.alt ?? alt } : undefined;
}

export function responsiveMedia(url: string): string | undefined {
  const file = url.startsWith('/catalog/') ? url.slice('/catalog/'.length) : '';
  const sizes = Object.hasOwn(catalogImageWidths, file) ? (catalogImageWidths as Record<string, number[]>)[file] : undefined;
  if (sizes) return sizes.map((width, index) =>
    `${index === sizes.length - 1 ? url : url.replace(/\.webp$/, `-${width}.webp`)} ${width}w`).join(', ');

  // These paths are used by the local demo seed and older published banners.
  const legacy = url.match(/^\/media\/(hero(?:-mobile)?|(?:essential|everyday)-(?:front|back|detail))\.webp$/)?.[1];
  if (!legacy) return undefined;

  const width = legacy === 'hero' ? 1920 : legacy === 'hero-mobile' ? 1080 : 724;
  return `${url.replace('.webp', '-480.webp')} 480w, ${url} ${width}w`;
}
