import { galleryColour, type GalleryVariant } from './galleryColours';
import { useEffect, useId, useState } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { AssetUpload, MediaPicker } from './media';
import { SwatchPicker } from './SwatchPicker';
import { SelectControl } from '../../components/SelectControl';
import { api } from '../../lib/api';
import { resources, titleCase, type Field } from './config';
import { asRows, dataRows, init, labelFor, rowId, string, type Row } from './model';
import { AdminButton, controlClass, fieldLabelClass, formGridClass } from './ui';

const alignedField = `${fieldLabelClass} row-span-2 grid-rows-subgrid`;

export function FieldInput({ item, value, onValue, variants, onImage }: {
  item: Field; value: unknown; onValue: (v: unknown) => void;
  variants?: readonly GalleryVariant[];
  onImage?: (src: string, filename: string, estimate?: string) => void;
}) {
  const id = useId();
  const [options, setOptions] = useState<Row[]>([]);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    const definition = item.resource ? resources[item.resource] : item.kind === 'image' ? resources.media : undefined;
    if (!definition) return;
    const abort = new AbortController();
    api<unknown>(definition.path, { signal: abort.signal }).then(result => setOptions(dataRows(result))).catch(error => {
      if (!abort.signal.aborted && (item.kind !== 'image' || error.status !== 403)) setLookupError(error.message);
    });
    return () => abort.abort();
  }, [item.kind, item.resource]);

  if (item.kind === 'check') {
    return <label className="row-span-2 flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
      <input className="size-5 shrink-0 accent-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2" type="checkbox" checked={Boolean(value)} onChange={event => onValue(event.target.checked)} />
      {item.label}
    </label>;
  }
  if (item.kind === 'array') {
    const rows = asRows(value);
    const fields = item.fields ?? [];
    return <fieldset className="col-span-full row-span-2 min-w-0 rounded-md border border-neutral-200 p-3">
      <legend className="px-1.5 font-semibold">{item.label}</legend>
      {rows.map((row, index) => {
        const setPhoto = (src: string, filename: string, estimate?: string) => {
          const colour = row.kind === 'packaging' ? undefined : galleryColour(filename, variants ?? [], estimate);
          onValue(rows.map((current, i) => i === index ? {
            ...current, src, ...(colour && !string(current.color) && !(Array.isArray(current.colors) && current.colors.some(Boolean)) ? { color: colour } : {}),
          } : current));
        };
        const render = (child: Field) => <FieldInput key={child.key} item={child} value={row[child.key]}
          variants={variants} onImage={item.key === 'images' && child.key === 'src' ? setPhoto : undefined}
          onValue={next => onValue(rows.map((current, i) => i === index ? { ...current, [child.key]: next } : current))} />;
        const matching = fields.filter(child => child.key === 'color' || child.key === 'colors');
        return <div className={`mb-3 ${formGridClass}`} key={index}>
        {fields.filter(child => item.key !== 'images' || !matching.includes(child)).map(render)}
        {item.key === 'images' && <details className="col-span-full row-span-2 rounded-md border border-neutral-200 p-3">
          <summary className="cursor-pointer text-sm font-semibold">Match photo to colours{string(row.color) && <span className="ml-2 font-normal text-neutral-600">{string(row.color)}</span>}</summary>
          <div className={`mt-3 ${formGridClass}`}>{matching.map(render)}</div>
        </details>}
        <AdminButton className="row-span-2" size="icon" aria-label={`Remove entry ${index + 1}`} onClick={() => onValue(rows.filter((_, i) => i !== index))}><Trash2 size={17} aria-hidden="true" /></AdminButton>
      </div>})}
      <AdminButton onClick={() => onValue([...rows, init(fields)])}><Plus size={15} aria-hidden="true" /> {item.key === 'images' ? 'Add gallery photo' : 'Add entry'}</AdminButton>
    </fieldset>;
  }
  const allowedValues = (Array.isArray(value) ? value : []).map(String);
  if (item.kind === 'textList') return <fieldset className="col-span-full row-span-2 grid min-w-0 gap-2">
    <legend className="mb-2 text-sm font-semibold">{item.label}</legend>
    {allowedValues.map((entry, index) => <div className="flex items-center gap-2" key={index}>
      <input className={controlClass} aria-label={`${item.label} ${index + 1}`} value={entry} maxLength={160}
        onChange={(event) => onValue(allowedValues.map((current, i) => i === index ? event.target.value : current))} />
      <AdminButton size="icon" aria-label={`Remove colour ${index + 1}`} onClick={() => onValue(allowedValues.filter((_, i) => i !== index))}><Trash2 size={16} /></AdminButton>
    </div>)}
    <AdminButton className="justify-self-start" onClick={() => onValue([...allowedValues, ''])}><Plus size={15} aria-hidden="true" /> Add colour</AdminButton>
  </fieldset>;
  if (item.kind === 'many') return <div className={`min-w-0 ${alignedField}`}>
    <span id={id}>{item.label}</span>
    <div><details className="group relative rounded-md border border-[#afafaf] bg-white" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }} onKeyDown={event => {
      if (event.key !== 'Escape' || !event.currentTarget.open) return;
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary')?.focus();
    }}>
      <summary className="flex h-[46px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium select-none [&::-webkit-details-marker]:hidden" aria-describedby={id}>
        {allowedValues.length ? `${allowedValues.length} selected` : 'Choose options'}<ChevronDown className="shrink-0 motion-safe:transition-transform group-open:rotate-180" size={16} aria-hidden="true" />
      </summary>
      <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-52 overflow-y-auto rounded-md border border-neutral-300 bg-white p-1 shadow-lg" aria-labelledby={id}>
        {options.map((option) => {
          const key = rowId(option);
          const checked = allowedValues.includes(key);
          return <li key={key}><label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-sm font-normal hover:bg-[#eeeeee]">
            <input type="checkbox" className="size-4 shrink-0 accent-neutral-900" checked={checked} onChange={() => onValue((checked ? allowedValues.filter((id) => id !== key) : [...allowedValues, key]).map(Number))} />
            <span className="wrap-anywhere">{labelFor(option)}</span>
          </label></li>;
        })}
        {options.length === 0 && <li className="px-2 py-3 text-sm font-normal text-neutral-600">No options available</li>}
      </ul>
    </details>
    {lookupError && <small className="font-normal text-neutral-700" role="alert">{lookupError}</small>}</div>
  </div>;
  const basic = { id, required: item.required, value: string(value) };
  const onChange = (event: { target: { value: string } }) => onValue(event.target.value);
  if (item.kind === 'color') return <div className={alignedField}>
    <label htmlFor={id}>{item.label}</label>
    <SwatchPicker id={id} label={item.label} value={basic.value} onChange={onValue} resettable={item.nullable ?? false} />
  </div>;
  const inputType = item.kind === 'time' ? 'datetime-local' : item.kind === 'number' || item.kind === 'amount' ? 'number' : item.kind === 'password' || item.kind === 'email' || item.kind === 'url' ? item.kind : 'text';

  return <div className={`min-w-0 ${alignedField} ${item.kind === 'area' ? 'col-span-full' : ''}`}>
    {item.kind === 'image' ? <span>{item.label}</span> : <label htmlFor={id}>{item.label}</label>}
    <div className="min-w-0">{item.kind === 'area' ? <textarea className={controlClass} {...basic} onChange={onChange} rows={3} />
      : item.kind === 'select' ? <SelectControl className={controlClass} {...basic} onChange={onChange}><option value="">Select an option</option>{item.options?.map(option => <option value={option} key={option}>{titleCase(option)}</option>)}</SelectControl>
      : item.kind === 'lookup' ? <SelectControl className={controlClass} {...basic} onChange={onChange}><option value="">Select an option</option>{options.map(option => <option value={rowId(option)} key={rowId(option)}>{labelFor(option)}</option>)}</SelectControl>
      : item.key === 'color' && variants?.length ? <SelectControl className={controlClass} {...basic} onChange={onChange}>
        <option value="">Choose a variant colour</option>
        {[...new Set([...variants.map(variant => variant.colour), basic.value].filter(Boolean))].sort().map(colour =>
          <option value={colour} key={colour}>{colour}</option>)}
      </SelectControl>
      : item.kind === 'image' ? <div className="grid gap-2">
        {basic.value && <img className="max-h-40 w-full rounded-md bg-[#efefef] object-contain" src={basic.value} alt="" loading="lazy" />}
        <MediaPicker id={id} options={options} value={basic.value} onValue={onImage ?? onValue} />
        <AssetUpload onUpload={onImage ?? onValue} estimateColour={Boolean(onImage)} />
      </div> : <input className={controlClass} {...basic} type={inputType} autoComplete={item.kind === 'password' ? 'new-password' : undefined} minLength={item.key === 'password' ? 12 : undefined} aria-describedby={item.key === 'password' ? id + '-hint' : undefined} step={item.kind === 'amount' ? '.01' : undefined} onChange={onChange} />}
    {item.key === 'password' && <small id={id + '-hint'} className="mt-1 block font-normal text-neutral-600">Use at least 12 characters.</small>}
    {lookupError && <small className="font-normal text-neutral-700" role="alert">{lookupError}</small>}</div>
  </div>;
}
