import { useMemo } from 'react';
import type { Business } from '@/lib/supabase';
import { getDailyCols, fmt, type Business as B } from '@/lib/config';
import type { useMonth } from '@/lib/useMonth';
import { Th, Td, TableWrap, TotalRow, TotalTd, SectionHeader, EmptyState } from './ui';

type Month = ReturnType<typeof useMonth>;

const GROUPS = ['sale', 'calc', 'bk', 'exp', 'lagat', 'income'] as const;

export function DailyTab({ month, biz, monthLabel }: { month: Month; biz: B; monthLabel: string }) {
  const cols = useMemo(() => getDailyCols(biz), [biz]);

  if (!month.data || !month.derived) return <EmptyState msg="Loading..." />;

  const totals: Record<string, number> = {};
  cols.forEach((c) => { totals[c.key] = 0; });

  return (
    <div>
      <SectionHeader
        title={`DAILY HISAB — Sale, Lagat & Income (${monthLabel})`}
        note="Har din ka sale aur kharcha yahan likhein. Credit aur Staf apne aap bhare jaate hain (Khata aur Attendance se)."
      />
      <TableWrap>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <Th sticky>DATE</Th>
              {cols.map((c) => (
                <Th key={c.key} group={GROUPS.includes(c.group as never) ? c.group : undefined}>{c.label}</Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {month.derived.dailyWithCalc.map((r) => (
              <tr key={r.date} className="hover:bg-slate-50">
                <Td sticky>{month.displayDate(r.date)}</Td>
                {cols.map((c) => {
                  if (c.key === 'totalSale') {
                    totals[c.key] += r.calc.totalSale;
                    return <Td key={c.key} tone="green">{fmt(r.calc.totalSale)}</Td>;
                  }
                  if (c.key === 'totalLagat') {
                    totals[c.key] += r.calc.totalLagat;
                    return <Td key={c.key} tone="amber">{fmt(r.calc.totalLagat)}</Td>;
                  }
                  if (c.key === 'income') {
                    totals[c.key] += r.calc.income;
                    return <Td key={c.key} tone={r.calc.income >= 0 ? 'green' : 'red'}>{fmt(r.calc.income)}</Td>;
                  }
                  const isCalcField = c.key === 'credit' || c.key === 'companyBill' || c.key === 'staf';
                  const val = Number(r.merged[c.key]) || 0;
                  totals[c.key] += val;
                  if (isCalcField) {
                    return <Td key={c.key} tone="calc">{val === 0 ? '' : fmt(val)}</Td>;
                  }
                  return (
                    <td key={c.key} className="border border-slate-200 px-1 py-0.5">
                      <NumCell
                        value={val}
                        onChange={(v) => month.updateDaily(r.date, c.key, v)}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
            <TotalRow>
              <TotalTd sticky>TOTAL</TotalTd>
              {cols.map((c) => (
                <TotalTd key={c.key}>{fmt(totals[c.key])}</TotalTd>
              ))}
            </TotalRow>
          </tbody>
        </table>
      </TableWrap>
      <p className="mt-2 text-[0.7rem] text-slate-500">
        Tip: Credit (Khata se), Company Bill (C Bill se) aur Staf (Attendance se) apne aap aate hain — unhe yahan seedha badlein nahi.
      </p>
    </div>
  );
}

function NumCell({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      step="any"
      className="w-full min-w-[70px] rounded border border-transparent bg-transparent px-1.5 py-1 text-right text-sm tabular-nums outline-none transition focus:border-blue-500 focus:bg-blue-50"
      value={value === 0 ? '' : value}
      placeholder="0"
      onChange={(e) => {
        const n = parseFloat(e.target.value);
        onChange(Number.isFinite(n) ? n : 0);
      }}
    />
  );
}
