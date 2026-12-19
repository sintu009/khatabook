import { useRef, useEffect, useState } from 'react';
import { fmt } from '@/lib/config';

const GROUP_STYLES: Record<string, string> = {
  sale: 'bg-emerald-700',
  calc: 'bg-emerald-600',
  bk: 'bg-blue-700',
  exp: 'bg-rose-800',
  lagat: 'bg-amber-700',
  income: 'bg-teal-800',
  vishal: 'bg-blue-700',
  ssg: 'bg-teal-700',
  other: 'bg-rose-800',
  fish: 'bg-sky-700',
};

export function NumInput({
  value, onChange, className = '', placeholder = '0', disabled,
}: {
  value: number; onChange: (v: number) => void; className?: string; placeholder?: string; disabled?: boolean;
}) {
  const [local, setLocal] = useState<string>(value === 0 ? '' : String(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setLocal(value === 0 ? '' : String(value));
  }, [value]);

  return (
    <input
      type="number"
      inputMode="decimal"
      step="any"
      disabled={disabled}
      className={`w-full min-w-[56px] rounded-md border border-transparent bg-transparent px-1.5 py-1.5 text-right text-xs tabular-nums outline-none transition focus:border-blue-500 focus:bg-blue-50 disabled:opacity-50 sm:min-w-[64px] sm:px-2 sm:text-sm ${className}`}
      value={local}
      placeholder={placeholder}
      onFocus={(e) => { focusedRef.current = true; e.currentTarget.select(); }}
      onBlur={() => {
        focusedRef.current = false;
        const n = parseFloat(local);
        onChange(Number.isFinite(n) ? n : 0);
      }}
      onChange={(e) => {
        setLocal(e.target.value);
        const n = parseFloat(e.target.value);
        if (Number.isFinite(n)) onChange(n);
      }}
    />
  );
}

export function TextInput({
  value, onChange, className = '', placeholder,
}: {
  value: string; onChange: (v: string) => void; className?: string; placeholder?: string;
}) {
  return (
    <input
      type="text"
      className={`w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:text-sm ${className}`}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function Card({ label, value, tone = 'primary', sub }: {
  label: string; value: string; tone?: 'primary' | 'profit' | 'loss' | 'muted' | 'danger' | 'success'; sub?: string;
}) {
  const tones = {
    primary: 'text-slate-900',
    profit: 'text-emerald-600',
    loss: 'text-red-700',
    muted: 'text-slate-700',
    danger: 'text-red-700',
    success: 'text-emerald-600',
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 shadow-sm sm:px-4 sm:py-3">
      <div className="text-[0.6rem] font-bold uppercase tracking-wide text-slate-500 sm:text-[0.68rem]">{label}</div>
      <div className={`mt-0.5 text-base font-extrabold tabular-nums sm:mt-1 sm:text-xl ${tones[tone]}`}>{value}</div>
      {sub && <div className="mt-0.5 text-[0.6rem] text-slate-500 sm:text-[0.7rem]">{sub}</div>}
    </div>
  );
}

export function Pill({ active, onClick, children, color = 'slate' }: {
  active?: boolean; onClick?: () => void; children: React.ReactNode; color?: string;
}) {
  const activeCls = active
    ? (color === 'slate' ? 'bg-slate-900 text-white border-slate-900' : `bg-${color}-600 text-white border-${color}-600`)
    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100 active:bg-slate-200';
  return (
    <button
      onClick={onClick}
      className={`whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[0.68rem] font-bold transition sm:px-3.5 sm:text-xs ${activeCls}`}
    >
      {children}
    </button>
  );
}

export function Btn({ onClick, children, variant = 'default', className = '', disabled }: {
  onClick?: () => void; children: React.ReactNode; variant?: 'default' | 'green' | 'wa' | 'blue' | 'red' | 'amber'; className?: string; disabled?: boolean;
}) {
  const variants = {
    default: 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100 active:bg-slate-200',
    green: 'bg-emerald-700 text-white border-emerald-700 hover:bg-emerald-800 active:bg-emerald-900',
    wa: 'bg-green-600 text-white border-green-600 hover:bg-green-700 active:bg-green-800',
    blue: 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700 active:bg-blue-800',
    red: 'bg-red-600 text-white border-red-600 hover:bg-red-700 active:bg-red-800',
    amber: 'bg-amber-600 text-white border-amber-600 hover:bg-amber-700 active:bg-amber-800',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-2 text-[0.68rem] font-bold transition active:scale-[0.97] disabled:opacity-50 sm:gap-1.5 sm:px-3.5 sm:text-xs ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function HScroll({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`-mx-2 overflow-x-auto px-2 pb-2 sm:-mx-4 sm:px-4 md:mx-0 md:px-0 ${className}`}>{children}</div>;
}

export function TableWrap({ children, maxHeight = '55vh' }: { children: React.ReactNode; maxHeight?: string }) {
  return (
    <div className="-mx-2 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm sm:mx-0" style={{ maxHeight }}>
      {children}
    </div>
  );
}

export function Th({ children, group, sticky, highlight, className = '' }: {
  children: React.ReactNode; group?: string; sticky?: boolean; highlight?: boolean; className?: string;
}) {
  const g = group ? GROUP_STYLES[group] ?? 'bg-slate-700' : 'bg-slate-800';
  return (
    <th
      className={`whitespace-nowrap border border-slate-300 px-2 py-1.5 text-center text-[0.6rem] font-bold uppercase tracking-wide text-white sm:px-3 sm:py-2 sm:text-[0.7rem] ${highlight ? 'bg-amber-500' : g} ${sticky ? 'sticky left-0 z-20' : 'sticky top-0 z-10'} ${className}`}
    >
      {children}
    </th>
  );
}

export function Td({ children, tone, sticky, className = '' }: {
  children: React.ReactNode; tone?: 'calc' | 'green' | 'red' | 'amber'; sticky?: boolean; className?: string;
}) {
  const tones = {
    calc: 'bg-slate-100 font-bold text-slate-800',
    green: 'bg-emerald-100 font-bold text-emerald-800',
    red: 'bg-red-100 font-bold text-red-800',
    amber: 'bg-amber-100 font-bold text-amber-900',
  };
  return (
    <td className={`whitespace-nowrap border border-slate-200 px-1.5 py-1 text-right text-xs tabular-nums sm:px-2 sm:text-sm ${tone ? tones[tone] : ''} ${sticky ? 'sticky left-0 z-10 bg-slate-50 text-left font-bold' : ''} ${className}`}>
      {children}
    </td>
  );
}

export function TotalRow({ children }: { children: React.ReactNode }) {
  return <tr className="sticky bottom-0 z-20">{children}</tr>;
}

export function TotalTd({ children, sticky }: { children: React.ReactNode; sticky?: boolean }) {
  return (
    <td className={`border border-slate-600 bg-slate-800 px-2 py-1.5 text-right text-xs font-extrabold tabular-nums text-white sm:px-3 sm:py-2 sm:text-sm ${sticky ? 'sticky left-0 z-30 bg-slate-900 text-left' : ''}`}>
      {children}
    </td>
  );
}

export function Money({ v, bold }: { v: number; bold?: boolean }) {
  return <span className={bold ? 'font-extrabold' : ''}>₹ {fmt(v)}</span>;
}

export function SectionHeader({ title, note, actions }: {
  title: string; note?: string; actions?: React.ReactNode;
}) {
  return (
    <div className="mb-3 space-y-2 sm:flex sm:flex-wrap sm:items-start sm:justify-between sm:gap-3 sm:space-y-0">
      <div className="min-w-0">
        <h2 className="text-sm font-extrabold text-slate-900 sm:text-base md:text-lg">{title}</h2>
        {note && <p className="mt-0.5 text-[0.65rem] leading-relaxed text-slate-500 sm:max-w-2xl sm:text-[0.72rem]">{note}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ msg }: { msg: string }) {
  return <div className="px-4 py-8 text-center text-xs text-slate-500 sm:text-sm">{msg}</div>;
}
