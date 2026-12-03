import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import { api } from './api';
import { resources, titleCase, type Field } from './admin-config';
import { asRows, dataRows, encode, init, labelFor, rowId, string, type Row } from './admin-types';

const library = [
  '/media/hero.webp', '/media/hero-mobile.webp', '/media/editorial.webp',
  '/media/launch.webp', '/media/launch-mobile.webp', '/media/multipack.webp', '/media/multipack-mobile.webp',
  '/media/wholesale.webp', '/media/wholesale-mobile.webp',
  '/media/essential-front.webp', '/media/essential-back.webp', '/media/essential-detail.webp',
  '/media/everyday-front.webp', '/media/everyday-back.webp', '/media/everyday-detail.webp',
];

export function AssetUpload({ onUpload }: { onUpload: (src: string) => void }) {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  return <label className="cs-admin-upload"><ImagePlus size={16} /><span>{pending ? 'Uploading…' : 'Upload image'}</span>
    <input type="file" accept="image/png,image/jpeg,image/webp" disabled={pending} onChange={async event => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = '';
      if (!file) return;
      setPending(true);
      setMessage('');
      try {
        const uploaded = await api<Row>('/admin/media', { method: 'POST', body: file, headers: { 'Content-Type': file.type, 'X-Filename': encodeURIComponent(file.name) } });
        onUpload(string(uploaded.src ?? uploaded.url));
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Upload failed.');
      } finally {
        setPending(false);
      }
    }} />
    {message && <span role="alert">{message}</span>}
  </label>;
}

function FieldInput({ item, value, onValue }: { item: Field; value: unknown; onValue: (v: unknown) => void }) {
  const id = useId();
  const [options, setOptions] = useState<Row[]>([]);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    const definition = item.resource ? resources[item.resource] : undefined;
    if (!definition) return;
    const abort = new AbortController();
    api<unknown>(definition.path, { signal: abort.signal }).then(result => setOptions(dataRows(result))).catch(error => {
      if (!abort.signal.aborted) setLookupError(error.message);
    });
    return () => abort.abort();
  }, [item.resource]);

  if (item.kind === 'check') {
    return <label className="cs-admin-check"><input type="checkbox" checked={Boolean(value)} onChange={event => onValue(event.target.checked)} />{item.label}</label>;
  }
  if (item.kind === 'array') {
    const rows = asRows(value);
    const fields = item.fields ?? [];
    return <fieldset className="cs-admin-repeater"><legend>{item.label}</legend>
      {rows.map((row, index) => <div className="cs-admin-repeat-row" key={index}>
        {fields.map(child => <FieldInput key={child.key} item={child} value={row[child.key]} onValue={next => onValue(rows.map((current, i) => i === index ? { ...current, [child.key]: next } : current))} />)}
        <button type="button" className="cs-admin-button cs-admin-icon" aria-label={`Remove entry ${index + 1}`} onClick={() => onValue(rows.filter((_, i) => i !== index))}><Trash2 size={17} /></button>
      </div>)}
      <button type="button" className="cs-admin-button" onClick={() => onValue([...rows, init(fields)])}><Plus size={15} /> Add entry</button>
    </fieldset>;
  }
  const allowedValues = (Array.isArray(value) ? value : []).map(String);
  const basic = { id, required: item.required, value: string(value) };
  const onChange = (event: { target: { value: string } }) => onValue(event.target.value);
  const inputType = item.kind === 'time' ? 'datetime-local' : item.kind === 'number' || item.kind === 'amount' ? 'number' : item.kind === 'password' || item.kind === 'email' || item.kind === 'url' ? item.kind : 'text';

  return <div className={`cs-admin-field ${item.kind === 'area' ? 'cs-admin-wide' : ''}`}>
    <label htmlFor={id}>{item.label}</label>
    {item.kind === 'area' ? <textarea {...basic} onChange={onChange} rows={3} />
      : item.kind === 'select' ? <select {...basic} onChange={onChange}><option value="">Select</option>{item.options?.map(option => <option value={option} key={option}>{titleCase(option)}</option>)}</select>
      : item.kind === 'lookup' ? <select {...basic} onChange={onChange}><option value="">Select</option>{options.map(option => <option value={rowId(option)} key={rowId(option)}>{labelFor(option)}</option>)}</select>
      : item.kind === 'many' ? <select id={id} multiple value={allowedValues} onChange={event => onValue(Array.from(event.currentTarget.selectedOptions, option => Number(option.value)))}>{options.map(option => <option value={rowId(option)} key={rowId(option)}>{labelFor(option)}</option>)}</select>
      : item.kind === 'image' ? <>
        <input {...basic} onChange={onChange} list={id + '-library'} placeholder="/media/…" />
        <datalist id={id + '-library'}>{library.map(src => <option key={src} value={src} />)}</datalist>
        <AssetUpload onUpload={onValue} />
      </> : <input {...basic} type={inputType} step={item.kind === 'amount' ? '.01' : undefined} onChange={onChange} />}
    {lookupError && <small role="alert">{lookupError}</small>}
  </div>;
}

export function Editor({ title, fields, initial, onSave, onClose }: {
  title: string;
  fields: Field[];
  initial?: Row;
  onSave: (data: Row, key: string) => Promise<void>;
  onClose: () => void;
}) {
  const heading = useId();
  const [values, setValues] = useState<Row>(() => init(fields, initial));
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const attempt = useRef({ payload: '', key: '' });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFailure('');
    try {
      for (const item of fields) {
        if (item.kind === 'array' && item.required && !asRows(values[item.key]).length) {
          throw new Error(`Add at least one entry to ${item.label.toLowerCase()}.`);
        }
      }
      const data = encode(fields, values);
      const payload = JSON.stringify(data);
      if (attempt.current.payload !== payload) attempt.current = { payload, key: crypto.randomUUID() };
      setPending(true);
      await onSave(data, attempt.current.key);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'The update failed.');
    } finally {
      setPending(false);
    }
  }

  return <section className="cs-admin-panel cs-admin-editor" aria-labelledby={heading}>
    <div className="cs-admin-panel-title"><h2 id={heading}>{title}</h2><button type="button" className="cs-admin-button" onClick={onClose}>Close</button></div>
    <form onSubmit={submit}>
      <div className="cs-admin-form-grid">{fields.map(item =>
        <FieldInput key={item.key} item={item} value={values[item.key]} onValue={value => setValues(current => ({ ...current, [item.key]: value }))} />
      )}</div>
      {failure && <p className="cs-admin-error" role="alert">{failure}</p>}
      <button className="cs-admin-button cs-admin-primary" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button>
    </form>
  </section>;
}
