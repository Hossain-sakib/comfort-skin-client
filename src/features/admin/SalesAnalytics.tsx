import { Preloader } from '../../components/Preloader';
import { useId, useState } from 'react';
import { AdminButton, AdminNotice, AdminPanel } from './ui';
import { money } from '../../lib/api';
import { useResource } from '../storefront/model';

type Period = 7 | 30 | 90;
type SalesDay = {
  date: string;
  orders: number;
  bookedSales: number;
  collected: number;
  refunds: number;
  netCollected: number;
};
type SalesAnalyticsResponse = { days: number; rows: SalesDay[] };

const periods = [7, 30, 90] as const;
const metrics = [
  { key: 'bookedSales', label: 'Booked sales' },
  { key: 'collected', label: 'Collected' },
  { key: 'refunds', label: 'Refunds' },
  { key: 'netCollected', label: 'Net collected' },
] as const;
const chartSeries = [
  { label: 'Booked sales', color: '#171717', dash: undefined, amount: (day: SalesDay) => day.bookedSales },
  { label: 'Net collected', color: '#525252', dash: '7 4', amount: (day: SalesDay) => day.netCollected },
  { label: 'Refunds (outflow)', color: '#737373', dash: '2 4', amount: (day: SalesDay) => -day.refunds },
] as const;
const dateShort = new Intl.DateTimeFormat('en-BD', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const dateLong = new Intl.DateTimeFormat('en-BD', { dateStyle: 'medium', timeZone: 'UTC' });
const axisMoney = new Intl.NumberFormat('en-BD', {
  style: 'currency', currency: 'BDT', currencyDisplay: 'narrowSymbol', notation: 'compact', maximumFractionDigits: 2,
});

function dateLabel(date: string, formatter: Intl.DateTimeFormat) {
  return formatter.format(new Date(`${date}T00:00:00Z`));
}

function scaleTicks(values: number[]) {
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const target = (high - low) / 4 || 100;
  const power = 10 ** Math.floor(Math.log10(target));
  const multiplier = [1, 2, 5, 10].find((value) => value >= target / power) ?? 10;
  const step = Math.max(1, multiplier * power);
  const min = Math.floor(low / step) * step;
  const max = Math.max(min + step, Math.ceil(high / step) * step);
  return Array.from({ length: Math.round((max - min) / step) + 1 }, (_, index) => max - index * step);
}

function SalesChart({ rows }: { rows: SalesDay[] }) {
  const title = useId();
  const description = useId();
  const width = 600;
  const height = 180;
  const ticks = scaleTicks(rows.flatMap((day) => chartSeries.map((series) => series.amount(day))));
  const max = ticks[0];
  const min = ticks[ticks.length - 1];
  const x = (index: number) => rows.length === 1 ? width / 2 : index * width / (rows.length - 1);
  const y = (amount: number) => (max - amount) * height / (max - min);
  const labelIndices = [...new Set([0, Math.floor((rows.length - 1) / 2), rows.length - 1])];

  return <figure aria-labelledby={title} aria-describedby={description} className="grid min-w-0 gap-4">
    <figcaption id={title} className="text-sm font-semibold">Daily sales and payments</figcaption>
    <p id={description} className="sr-only">Line chart in Bangladesh taka. Refunds appear below zero. Exact values are available in the daily breakdown table.</p>
    <div className="grid grid-cols-[max-content_minmax(0,1fr)] items-stretch gap-x-2.5 gap-y-2 tabular-nums" aria-hidden="true">
      <div className="flex flex-col justify-between text-right text-xs leading-none whitespace-nowrap text-neutral-600">
        {ticks.map((tick) => <span key={tick}>{axisMoney.format(tick / 100)}</span>)}
      </div>
      <div className="h-40 min-w-0 py-1.5 sm:h-52">
        <svg className="block size-full overflow-visible" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" focusable="false">
          {ticks.map((tick) => <line key={tick} x1={0} x2={width} y1={y(tick)} y2={y(tick)}
            stroke={tick === 0 ? '#a3a3a3' : '#e5e5e5'} strokeWidth={1} vectorEffect="non-scaling-stroke" />)}
          {chartSeries.map((series) => rows.length === 1
            ? <circle key={series.label} cx={width / 2} cy={y(series.amount(rows[0]))} r={3} fill={series.color} />
            : <polyline key={series.label} points={rows.map((row, index) => `${x(index)},${y(series.amount(row))}`).join(' ')}
              fill="none" stroke={series.color} strokeWidth={2} strokeDasharray={series.dash} strokeLinejoin="round"
              strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
        </svg>
      </div>
      <div className="col-start-2 flex justify-between gap-1.5 text-xs whitespace-nowrap text-neutral-600">
        {labelIndices.map(index => <span key={rows[index].date}>{dateLabel(rows[index].date, dateShort)}</span>)}
      </div>
    </div>
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-neutral-700">
      {chartSeries.map(series => <li key={series.label} className="flex items-center gap-2">
        <svg width={22} height={8} viewBox="0 0 22 8" aria-hidden="true">
          <line x1={1} x2={21} y1={4} y2={4} stroke={series.color} strokeWidth={2} strokeDasharray={series.dash} strokeLinecap="round" />
        </svg>
        {series.label}
      </li>)}
    </ul>
  </figure>;
}

function SalesTable({ rows, open, onOpenChange }: { rows: SalesDay[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  return <details open={open} onToggle={event => onOpenChange(event.currentTarget.open)} className="min-w-0 border-t border-neutral-200 pt-4">
    <summary className="w-fit cursor-pointer py-2 text-sm font-semibold">Daily breakdown</summary>
    <div className="mt-2 max-h-96 overflow-auto rounded-md border border-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
      tabIndex={0} role="region" aria-label="Daily sales and payments table">
      <table className="w-full min-w-[42rem] border-separate border-spacing-0 text-right text-sm tabular-nums [&_td]:border-b [&_td]:border-neutral-100 [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-2.5">
        <caption className="sr-only">Daily sales and payments in Bangladesh taka, grouped by Dhaka date</caption>
        <thead className="sticky top-0 bg-neutral-100 text-neutral-700">
          <tr>
            <th scope="col" className="text-left">Date</th>
            <th scope="col">Orders</th>
            {metrics.map(metric => <th key={metric.key} scope="col">{metric.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {[...rows].reverse().map(row => <tr key={row.date} className="odd:bg-white even:bg-neutral-50">
            <th scope="row" className="border-b border-neutral-100 text-left font-medium whitespace-nowrap">{dateLabel(row.date, dateLong)}</th>
            <td>{row.orders}</td>
            {metrics.map(metric => <td key={metric.key} className="whitespace-nowrap">{money(row[metric.key])}</td>)}
          </tr>)}
        </tbody>
      </table>
    </div>
  </details>;
}

export default function SalesAnalytics() {
  const [period, setPeriod] = useState<Period>(30);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const heading = useId();
  const { data, error, retry } = useResource<SalesAnalyticsResponse>(`/admin/analytics/sales?days=${period}`);
  const hasActivity = data?.rows.some(day => day.orders || day.bookedSales || day.collected || day.refunds || day.netCollected);

  return <AdminPanel aria-labelledby={heading} className="mb-4 grid grid-cols-[minmax(0,1fr)] gap-5">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id={heading} className="font-display text-xl font-bold tracking-tight">Sales revenue</h2>
        <p className="mt-1 text-sm text-neutral-600">Bangladesh taka, grouped by day in Dhaka.</p>
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Sales date range">
        {periods.map(days => <AdminButton key={days} type="button" size="small"
          tone={period === days ? 'primary' : 'secondary'} aria-pressed={period === days} onClick={() => setPeriod(days)}>
          {days} days
        </AdminButton>)}
      </div>
    </header>
    {error ? <div>
      <AdminNotice error>{error}</AdminNotice>
      <AdminButton onClick={retry}>Try again</AdminButton>
    </div> : data ? <>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {metrics.map(metric => <div key={metric.key} className="min-w-0 rounded-md border border-neutral-200 bg-neutral-50 p-2.5 sm:p-3">
          <dt className="text-xs font-semibold text-neutral-600">{metric.label}</dt>
          <dd className="mt-1 font-display text-base leading-tight font-bold break-words tabular-nums sm:text-xl">
            {money(data.rows.reduce((sum, day) => sum + day[metric.key], 0))}
          </dd>
        </div>)}
      </dl>
      {hasActivity ? <SalesChart rows={data.rows} /> : <p className="rounded-md border border-neutral-200 bg-neutral-50 px-4 py-5 text-sm text-neutral-600">No sales or payment activity in this period.</p>}
      {data.rows.length > 0 && <SalesTable rows={data.rows} open={breakdownOpen} onOpenChange={setBreakdownOpen} />}
    </> : <Preloader label="Loading sales revenue…" />}
  </AdminPanel>;
}
