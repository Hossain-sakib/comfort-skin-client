import { money } from '../../lib/api';
import { titleCase, type Field } from './config';

export type Row = Record<string, unknown>;
export const asRow = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {};
export const asRows = (value: unknown): Row[] => Array.isArray(value) ? value.map(asRow) : [];
export const dataRows = (value: unknown): Row[] => Array.isArray(value) ? asRows(value) : asRows(asRow(value).items ?? asRow(value).rows);
export const string = (value: unknown): string => typeof value === 'string' || typeof value === 'number' ? String(value) : '';
export const rowId = (row: Row): string => string(row.id ?? row.variantId ?? row.code);
export const labelFor = (row: Row) => string(row.sku ?? row.name ?? row.businessName ?? row.code ?? row.id);
const moneyFields = new Set([
  'price', 'unitPrice', 'unitCost', 'amount', 'total', 'subtotal', 'orderTotal',
  'shipping', 'shippingFee', 'discount', 'paid', 'balance', 'bookedSales', 'netCollected', 'receivables',
]);

const dateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short',
});

export function display(key: string, value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number' && moneyFields.has(key)) return money(value);
  if (typeof value === 'string' && /At$/.test(key) && Number.isFinite(Date.parse(value))) return dateTime.format(new Date(value));
  if (Array.isArray(value)) return `${value.length} ${value.length === 1 ? 'entry' : 'entries'}`;
  if (typeof value === 'object') return labelFor(asRow(value)) || 'View details';
  return /status|kind|role|channel/i.test(key) ? titleCase(String(value)) : String(value);
}

export function init(fields: Field[], initial: Row = {}): Row {
  return Object.fromEntries(fields.map(item => {
    let value = initial[item.key] ?? item.defaultValue;
    if (item.kind === 'textList' && typeof value === 'string') value = value.split(/\r?\n/);
    if (item.kind === 'amount' && typeof value === 'number') value /= 100;
    if (item.kind === 'time' && typeof value === 'string' && Number.isFinite(Date.parse(value))) {
      value = new Date(Date.parse(value) + 6 * 60 * 60 * 1000).toISOString().slice(0, 16);
    }
    if (item.kind === 'array') value = asRows(value).map(row => init(item.fields ?? [], row));
    return [item.key, value ?? (item.kind === 'check' ? false : ['many','array','textList'].includes(item.kind ?? '') ? [] : '')];
  }));
}

export function encode(fields: Field[], values: Row): Row {
  const result: Row = {};
  for (const item of fields) {
    const value = values[item.key];
    if (value === '' || value === undefined) {
      if (item.kind === 'image' && item.required) throw new Error('Choose or upload an image for every gallery entry.');
      if (item.nullable) result[item.key] = null;
      continue;
    }
    if (item.kind === 'textList') result[item.key] = [...new Set((Array.isArray(value) ? value : []).map(entry => String(entry).trim()).filter(Boolean))];
    else if (item.kind === 'amount') result[item.key] = Math.round(Number(value) * 100);
    else if (item.kind === 'number' || item.kind === 'lookup') result[item.key] = Number(value);
    else if (item.kind === 'time') result[item.key] = new Date(`${value}:00+06:00`).toISOString();
    else if (item.kind === 'array') result[item.key] = asRows(value).map(row => encode(item.fields ?? [], row));
    else result[item.key] = value;
  }
  return result;
}

export const label = (value: string) => ({
  sku: 'SKU', id: 'ID', storefrontStatus: 'Storefront', onHand: 'On hand', createdAt: 'Created in Dhaka', startsAt: 'Starts at', endsAt: 'Ends at',
}[value] ?? titleCase(value));
