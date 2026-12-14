export type GalleryVariant = { colour: string; sku: string };

function normalize(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\bgray\b/g, 'grey').trim();
}

export function matchGalleryColour(filename: string, variants: readonly GalleryVariant[]) {
  const description = normalize(filename);
  if (!description) return undefined;
  const text = ' ' + description + ' ';
  const matches = (value: string) => {
    const normalized = normalize(value);
    return normalized.length >= 2 && text.includes(' ' + normalized + ' ');
  };
  const skuMatches = new Set(variants.filter(variant => matches(variant.sku)).map(variant => variant.colour));
  if (skuMatches.size) return skuMatches.size === 1 ? [...skuMatches][0] : undefined;

  let longest = 0;
  let colours = new Set<string>();
  for (const { colour } of variants) {
    for (const label of [colour, colour.split(/\s+with\s+/i)[0]]) {
      if (!matches(label)) continue;
      const length = normalize(label).length;
      if (length > longest) {
        longest = length;
        colours = new Set();
      }
      if (length === longest) colours.add(colour);
    }
  }
  return colours.size === 1 ? [...colours][0] : undefined;
}

const swatches = [
  ['Black', 28, 28, 28], ['Charcoal', 65, 65, 65], ['Grey', 134, 134, 134],
  ['Navy', 29, 43, 76], ['Blue', 48, 97, 170], ['Brown', 96, 65, 52],
  ['Beige', 181, 151, 117], ['Red', 170, 38, 47], ['Burgundy', 102, 40, 55],
  ['Green', 70, 106, 70], ['Olive', 94, 98, 54], ['Purple', 107, 70, 133],
] as const;

const pickerSwatches = [
  ...swatches,
  ['White', 255, 255, 255], ['Cream', 250, 241, 216], ['Light grey', 204, 207, 209],
  ['Pink', 234, 151, 184], ['Coral', 240, 114, 104], ['Plum', 111, 47, 92],
  ['Lilac', 186, 151, 212], ['Orange', 245, 134, 42], ['Yellow', 249, 216, 56],
  ['Red', 245, 28, 35], ['Sky blue', 127, 190, 230], ['Blue', 30, 66, 224],
  ['Teal', 24, 133, 135], ['Mint', 145, 216, 177], ['Green', 34, 166, 61],
  ['Lime', 146, 210, 52], ['Sand', 219, 192, 148],
] as const;

function closestSwatch(r: number, g: number, b: number, palette: readonly (readonly [string, number, number, number])[]) {
  return palette.reduce((best, [name, red, green, blue]) => {
    const distance = (r - red) ** 2 + (g - green) ** 2 + (b - blue) ** 2;
    return distance < best.distance ? { name, distance } : best;
  }, { name: '', distance: Infinity }).name;
}

export function pickedColourName(value: string) {
  if (!/^#[0-9a-f]{6}$/i.test(value)) return '';
  const rgb = Number.parseInt(value.slice(1), 16);
  return closestSwatch(rgb >> 16, (rgb >> 8) & 255, rgb & 255, pickerSwatches);
}

export async function estimatePhotoColour(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 24;
    const context = canvas.getContext('2d');
    if (!context) { bitmap.close(); return undefined; }
    context.drawImage(bitmap, 0, 0, 24, 24);
    bitmap.close();
    const pixels = context.getImageData(5, 6, 14, 14).data;
    const votes = new Map<string, number>();
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b, alpha] = pixels.subarray(i, i + 4);
      if (alpha < 200 || Math.min(r, g, b) > 215) continue;
      const closest = closestSwatch(r, g, b, swatches);
      votes.set(closest, (votes.get(closest) ?? 0) + 1);
      count++;
    }
    const winner = [...votes].sort((a, b) => b[1] - a[1])[0];
    return winner && count >= 24 && winner[1] / count >= 0.6 ? winner[0] : undefined;
  } catch {
    return undefined;
  }
}

export function galleryColour(filename: string, variants: readonly GalleryVariant[], estimate?: string) {
  const exact = matchGalleryColour(filename, variants);
  if (exact) return exact;
  if (variants.length) return estimate ? matchGalleryColour(estimate, variants) : undefined;
  const names = [...swatches.map(swatch => swatch[0]), 'White', 'Cream', 'Pink', 'Orange', 'Yellow'];
  return matchGalleryColour(filename, names.map(colour => ({ colour, sku: '' }))) ?? estimate;
}
