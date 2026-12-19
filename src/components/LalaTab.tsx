import { useState } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { useMonth } from '@/lib/useMonth';
import { fmt, parseNum } from '@/lib/config';
import { Th, Td, TableWrap, SectionHeader, Btn, EmptyState, NumInput } from './ui';

type Month = ReturnType<typeof useMonth>;

export function LalaTab({ month }: { month: Month }) {
  const data = month.data;
  const [promptKind, setPromptKind] = useState<'dena' | 'leni' | null>(null);
  const [newName, setNewName] = useState('');

  if (!data) return <EmptyState msg="Loading..." />;

  const dena = data.lala.filter((r) => r.kind === 'dena');
  const leni = data.lala.filter((r) => r.kind === 'leni');

  const sum = (rows: typeof dena, f: 'prev_bal' | 'added' | 'paid') =>
    rows.reduce((s, r) => s + (Number(r[f]) || 0), 0);
  const bal = (r: { prev_bal: number; added: number; paid: number }) =>
    (Number(r.prev_bal) || 0) + (Number(r.added) || 0) - (Number(r.paid) || 0);

  const renderRows = (kind: 'dena' | 'leni') => {
    const rows = kind === 'dena' ? dena : leni;
    return rows.map((r) => {
      const tot = (Number(r.prev_bal) || 0) + (Number(r.added) || 0);
      const b = bal(r);
      return (
        <tr key={r.id} className="hover:bg-slate-50">
          <Td sticky>
            <input
              className="w-36 rounded border border-transparent bg-transparent px-1.5 py-1 text-left text-sm font-bold outline-none focus:border-blue-500 focus:bg-blue-50"
              defaultValue={r.name}
              onBlur={(e) => {
                const v = e.target.value.trim().toUpperCase();
                if (v && v !== r.name) month.updateLala(kind, r.id, 'name', v);
              }}
            />
          </Td>
          <td className="border border-slate-200 px-1 py-0.5"><NumInput value={Number(r.prev_bal) || 0} onChange={(v) => month.updateLala(kind, r.id, 'prev_bal', v)} /></td>
          <td className="border border-slate-200 px-1 py-0.5"><NumInput value={Number(r.added) || 0} onChange={(v) => month.updateLala(kind, r.id, 'added', v)} /></td>
          <Td tone="amber">{fmt(tot)}</Td>
          <td className="border border-slate-200 px-1 py-0.5"><NumInput value={Number(r.paid) || 0} onChange={(v) => month.updateLala(kind, r.id, 'paid', v)} /></td>
          <Td tone={b > 0 ? (kind === 'dena' ? 'red' : 'green') : 'green'}>{fmt(b)}</Td>
          <td className="border border-slate-200 text-center">
            <button
              className="rounded p-1 text-red-500 hover:bg-red-50"
              onClick={() => { if (window.confirm(`"${r.name}" ko hatana hai?`)) month.removeLala(r.id); }}
            >
              <Trash2 size={14} />
            </button>
          </td>
        </tr>
      );
    });
  };

  const totalsRow = (rows: typeof dena, label: string) => (
    <tr className="sticky bottom-0 z-10">
      <td className="sticky left-0 z-20 border border-slate-600 bg-slate-900 px-3 py-2 text-left text-sm font-extrabold text-white">{label}</td>
      <td className="border border-slate-600 bg-slate-800 px-2 py-2 text-right text-sm font-extrabold tabular-nums text-white">{fmt(sum(rows, 'prev_bal'))}</td>
      <td className="border border-slate-600 bg-slate-800 px-2 py-2 text-right text-sm font-extrabold tabular-nums text-white">{fmt(sum(rows, 'added'))}</td>
      <td className="border border-slate-600 bg-slate-800 px-2 py-2 text-right text-sm font-extrabold tabular-nums text-white">{fmt(sum(rows, 'prev_bal') + sum(rows, 'added'))}</td>
      <td className="border border-slate-600 bg-slate-800 px-2 py-2 text-right text-sm font-extrabold tabular-nums text-white">{fmt(sum(rows, 'paid'))}</td>
      <td className="border border-slate-600 bg-slate-800 px-2 py-2 text-right text-sm font-extrabold tabular-nums text-white">{fmt(rows.reduce((s, r) => s + bal(r), 0))}</td>
      <td className="border border-slate-600 bg-slate-800" />
    </tr>
  );

  return (
    <div className="space-y-4">
      <SectionHeader
        title="LALA — Dena (Suppliers/Expenses) aur Market Se Leni"
        note="Jisko dena hai wo DENA mein, jo market se lena hai wo LENI mein likhein. Pichle mahine ka balance ek click mein aa jayega."
        actions={
          <>
            <Btn variant="green" onClick={() => { setPromptKind('dena'); setNewName(''); }}><Plus size={14} /> Naya Dena Party</Btn>
            <Btn variant="blue" onClick={() => { setPromptKind('leni'); setNewName(''); }}><Plus size={14} /> Naya Market Leni</Btn>
            <Btn variant="amber" onClick={() => { if (window.confirm('Pichle mahine ka baki balance is mahine ke Pichle Balance mein daal dein?')) month.syncLalaFromPrev(); }}>
              <RefreshCw size={14} /> Pichle Mahine Ka Balance Laayein
            </Btn>
          </>
        }
      />

      {promptKind && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5">
          <span className="text-xs font-extrabold text-blue-900">
            {promptKind === 'dena' ? 'Naya Dena Party ka naam:' : 'Market se Leni Party ka naam:'}
          </span>
          <input
            autoFocus
            className="w-52 rounded-lg border border-blue-300 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-blue-500"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { month.addLala(promptKind, newName); setPromptKind(null); }
              if (e.key === 'Escape') setPromptKind(null);
            }}
          />
          <Btn variant="green" onClick={() => { month.addLala(promptKind, newName); setPromptKind(null); }}>Jodein</Btn>
          <Btn onClick={() => setPromptKind(null)}>Cancel</Btn>
        </div>
      )}

      <TableWrap>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <Th sticky>PARTY NAAM (DENA)</Th>
              <Th>PICHLA BALANCE</Th>
              <Th>NAYA BILL / JODA</Th>
              <Th group="lagat">TOTAL DENA</Th>
              <Th group="sale">DIYA / PAID</Th>
              <Th group="income">BAKI BALANCE</Th>
              <Th>ACTION</Th>
            </tr>
          </thead>
          <tbody>
            {renderRows('dena')}
            {totalsRow(dena, 'TOTAL DENA')}
            <tr>
              <td colSpan={7} className="border border-slate-300 bg-slate-700 px-3 py-2 text-left text-sm font-extrabold text-white">
                MARKIT SE LENI (Lena Hai)
              </td>
            </tr>
            {renderRows('leni')}
            {totalsRow(leni, 'TOTAL MARKIT SE LENI')}
          </tbody>
        </table>
      </TableWrap>
    </div>
  );
}
