import type { ComponentPropsWithoutRef } from 'react';
import { ChevronDown } from 'lucide-react';

const picker = [
  'supports-[appearance:base-select]:[appearance:base-select]',
  'supports-[appearance:base-select]:[&::picker-icon]:hidden',
  '[&::picker(select)]:[appearance:base-select]',
  '[&::picker(select)]:my-1.5 [&::picker(select)]:max-h-72',
  '[&::picker(select)]:max-w-[calc(100vw-2rem)] [&::picker(select)]:overflow-auto',
  '[&::picker(select)]:rounded-lg [&::picker(select)]:border [&::picker(select)]:border-neutral-200',
  '[&::picker(select)]:bg-white [&::picker(select)]:p-1.5 [&::picker(select)]:text-neutral-950 [&::picker(select)]:shadow-xl',
  '[&_option]:min-h-12 [&_option]:whitespace-normal [&_option]:rounded-sm [&_option]:px-3 [&_option]:py-2',
  '[&_option:not(:checked):hover]:bg-neutral-100 [&_option:not(:checked):focus-visible]:bg-neutral-100 [&_option:checked]:bg-neutral-950 [&_option:checked]:text-white',
  '[&_option:disabled]:opacity-45',
].join(' ');

export function SelectControl({ className = '', ...props }: ComponentPropsWithoutRef<'select'>) {
  return <span className="group relative block min-w-0">
    <select {...props} className={`${className} ${picker} block h-12 w-full min-w-0 cursor-pointer appearance-none overflow-hidden pr-10 text-ellipsis whitespace-nowrap focus:border-neutral-950 focus:outline-none focus-visible:[outline:2px_solid_#171717]! focus-visible:[outline-offset:-2px]! disabled:cursor-default disabled:opacity-65`} />
    <span className="pointer-events-none absolute top-0 right-0 grid h-12 w-10 place-items-center text-neutral-700" aria-hidden="true">
      <ChevronDown className="motion-safe:transition-transform group-has-[select:open]:rotate-180" size={14} strokeWidth={1.7} />
    </span>
  </span>;
}
