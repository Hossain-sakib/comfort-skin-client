const sizes = [
  { size: 'S', inches: '28–30', cm: '71–76' },
  { size: 'M', inches: '32–34', cm: '81–86' },
  { size: 'L', inches: '36–38', cm: '91–97' },
  { size: 'XL', inches: '40–42', cm: '102–107' },
  { size: 'XXL', inches: '44–46', cm: '112–117' },
];

export function WaistSizeChart() {
  return <div className="grid gap-2 text-sm">
    <p className="font-semibold">General waist guide</p>
    <table className="w-full border-collapse text-left tabular-nums [&_tr]:border-b [&_tr]:border-neutral-200 [&_:is(td,th)]:py-1.5">
      <caption className="sr-only">Approximate waist measurements</caption>
      <thead><tr><th scope="col">Size</th><th scope="col">Waist (in)</th><th scope="col">Waist (cm)</th></tr></thead>
      <tbody>{sizes.map(({ size, inches, cm }) => <tr key={size}><th scope="row">{size}</th><td>{inches}</td><td>{cm}</td></tr>)}</tbody>
    </table>
    <p className="text-xs text-neutral-600">Measure where the waistband sits. Fit can vary by brand.</p>
  </div>;
}
