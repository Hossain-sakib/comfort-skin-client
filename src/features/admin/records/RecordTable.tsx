import { Fragment, type ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import { AdminButton, actionGroup } from '../ui';
import { asRow, dataRows, display, label, rowId, string, type Row } from '../model';

function TableValue({ name, row }: { name: string; row: Row }) {
  const value = display(name, row[name]);
  if (name === 'src' && row.mimeType) return <img className="h-16 w-20 rounded-md bg-neutral-100 object-contain" src={string(row.src)} alt={string(row.originalName)} loading="lazy" />;
  return /status/i.test(name) && row[name]
    ? <span className={`inline-block rounded-md border border-[#dbdbdb] px-2.5 py-1 text-xs font-semibold ${['Published', 'Preview'].includes(value) ? 'bg-[#e6e6e6]' : 'bg-white'}`}>{value}</span>
    : <>{value}</>;
}

export function RecordTable({ rows, columns, onOpen, onEdit, selection, expanded, renderValue }: { rows: Row[]; columns: string[]; expanded?: { id: string; content: ReactNode }; renderValue?: (name: string, row: Row) => ReactNode; selection?: { checked: string[]; toggle: (row: Row) => void; disabled: boolean }; onOpen?: (row: Row) => void; onEdit?: (row: Row) => void }) {
  const cellClass = 'border-t border-[#eaeaea] px-4 py-3 align-middle';
  const headingClass = `${cellClass} whitespace-nowrap text-xs font-semibold text-neutral-700`;
  const checkbox = (row: Row) => selection && <input type="checkbox" className="size-4 accent-black"
    aria-label={`Select ${string(row.name ?? row.sku) || rowId(row)}`} checked={selection.checked.includes(rowId(row))}
    disabled={selection.disabled} onChange={() => selection.toggle(row)} />;
  const headings = onOpen || onEdit ? [...columns, 'Actions'] : columns;
  const [title, ...details] = columns;
  const value = (name: string, row: Row) => renderValue?.(name, row) ?? <TableValue name={name} row={row} />;
  const actions = (row: Row) => <div className={actionGroup}>
    {onOpen && <AdminButton size="small" aria-expanded={expanded?.id === rowId(row)} onClick={() => onOpen(row)}>View</AdminButton>}
    {onEdit && <AdminButton size="small" aria-label={`Edit ${string(row.name) || rowId(row)}`} onClick={() => onEdit(row)}><Pencil size={14} aria-hidden="true" />Edit</AdminButton>}
  </div>;
  return <div className="@container min-w-0">
    <div className="hidden overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] @min-[44rem]:block" role="region" aria-label="Dashboard records" tabIndex={0}>
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-[#f3f3f3]"><tr>{selection && <th scope="col" className={headingClass}>Select</th>}{headings.map(key =>
          <th key={key} className={headingClass} scope="col">{label(key)}</th>,
        )}</tr></thead>
        <tbody>{rows.map((row, index) => <Fragment key={rowId(row) + ':' + index}><tr className="hover:bg-[#fbfbfb]">
          {selection && <td className={cellClass}>{checkbox(row)}</td>}
          {columns.map(key => <td className={`${cellClass} wrap-anywhere ${key === title ? 'min-w-[11rem] font-semibold' : ''}`} key={key}>{value(key, row)}</td>)}
          {(onOpen || onEdit) && <td className={`${cellClass} min-w-28`}>{actions(row)}</td>}
        </tr>
          {expanded?.id === rowId(row) && <tr><td className="bg-neutral-50 p-3" colSpan={headings.length + Number(Boolean(selection))}>{expanded.content}</td></tr>}
        </Fragment>)}</tbody>
      </table>
    </div>
    <ul className="divide-y divide-[#e3e3e3] border-t border-[#e3e3e3] @min-[44rem]:hidden">
      {rows.map((row, index) => <li className="grid gap-3 p-4 text-sm" key={rowId(row) + ':' + index}>
        <div className="flex items-center gap-2">{checkbox(row)}<p className="font-semibold wrap-anywhere">{value(title, row)}</p></div>
        {details.length > 0 && <dl className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-2">
          {details.map(key => <div className="min-w-0" key={key}>
            <dt className="text-xs text-neutral-600">{label(key)}</dt>
            <dd className="mt-1 wrap-anywhere">{value(key, row)}</dd>
          </div>)}
        </dl>}
        {(onOpen || onEdit) && actions(row)}
        {expanded?.id === rowId(row) && expanded.content}
      </li>)}
    </ul>
  </div>;
}

export function RecordDetails({ row }: { row: Row }) {
  const entries = Object.entries(row);
  return <>
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10.3125rem),1fr))] gap-3">
      {entries.filter(([, value]) => value === null || typeof value !== 'object').map(([key, value]) =>
        <div key={key}><dt className="text-sm text-neutral-600">{label(key)}</dt><dd className="mt-0.5 wrap-anywhere">{display(key, value)}</dd></div>,
      )}
    </dl>
    {entries.filter(([, value]) => value && typeof value === 'object').map(([key, value]) => {
      const nested = Array.isArray(value) ? dataRows(value) : [asRow(value)];
      return nested.length > 0 && Object.keys(nested[0]).length > 0 && <section key={key} className="my-3">
        <h3 className="mb-1.5 font-display font-bold tracking-tight">{label(key)}</h3>
        <RecordTable rows={nested} columns={Object.keys(nested[0])} />
      </section>;
    })}
  </>;
}
