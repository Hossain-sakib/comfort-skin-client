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
