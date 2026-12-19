import { useMemo, useState, useEffect } from 'react';
import { MessageCircle, Copy, RefreshCw } from 'lucide-react';
import type { useMonth } from '@/lib/useMonth';
import { fmt } from '@/lib/config';
import { Th, Td, TableWrap, TotalRow, TotalTd, SectionHeader, Btn, EmptyState } from './ui';

type Month = ReturnType<typeof useMonth>;

export function CBillTab({ month, monthLabel, shopName }: { month: Month; monthLabel: string; shopName: string }) {
  const data = month.data;
  const [waPhone, setWaPhone] = useState('');

  useEffect(() => {
    setWaPhone(data?.settings.wa_contacts['scope::cbill_vishal'] ?? '');
  }, [data?.settings.wa_contacts]);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.daily.map((d) => {
      const c = data.cbill.find((x) => x.entry_date === d.date);
      return { date: d.date, vcl: Number(c?.vcl) || 0, vpi: Number(c?.vpi) || 0 };
    });
  }, [data]);

  if (!data) return <EmptyState msg="Loading..." />;

  const sumVcl = rows.reduce((s, r) => s + r.vcl, 0);
  const sumVpi = rows.reduce((s, r) => s + r.vpi, 0);

  const billText = [
    `*VISHAL PAPER MILL & VISHAL COATERS PVT LTD BILL*`,
    `*Dukaan:* ${shopName}   |   *Mahina:* ${monthLabel}`,
    `====================================`,
    `*DATE | VCL | VPI | TOTAL*`,
    `------------------------------------`,
    ...(rows.filter((r) => r.vcl > 0 || r.vpi > 0).map((r) =>
      `${month.displayDate(r.date)} | VCL: *₹${fmt(r.vcl)}* | VPI: *₹${fmt(r.vpi)}* | Total: *₹${fmt(r.vcl + r.vpi)}*`)),
    ...(rows.every((r) => r.vcl === 0 && r.vpi === 0) ? [`(Is mahine VCL/VPI bill ki entry nahi hai)`] : []),
    `====================================`,
    `*KUL VCL TOTAL:* ₹${fmt(sumVcl)}`,
    `*KUL VPI TOTAL:* ₹${fmt(sumVpi)}`,
    `*GRAND TOTAL (VCL + VPI): ₹${fmt(sumVcl + sumVpi)}*`,
  ].join('\n');

  const sendWa = () => {
    let digits = waPhone.replace(/\D/g, '');
    if (digits.length === 10) digits = '91' + digits;
    const url = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(billText)}`
      : `https://wa.me/?text=${encodeURIComponent(billText)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="C BILL — VISHAL PAPER MILL & VISHAL COATERS PVT LTD BILL"
        note="Daily VCL & VPI Bill Amount — TOTAL = VCL + VPI. Neeche se WhatsApp par bhejein."
        actions={
          <Btn variant="blue" onClick={() => month.syncCBillFromKhata()}>
            <RefreshCw size={14} /> Khata (Vishal / SSG) Se Auto-Fill Karein
          </Btn>
        }
      />

      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-blue-900">C BILL (VCL / VPI) WHATSAPP</h3>
          <span className="text-[0.72rem] font-bold text-blue-700">Mahina: {monthLabel}</span>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input
            className="w-56 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-blue-500"
            placeholder="Party / Mill WhatsApp No. (e.g. 9876543210)"
            value={waPhone}
            onChange={(e) => setWaPhone(e.target.value)}
            onBlur={() => month.saveWaPhone('scope::cbill_vishal', waPhone.trim())}
          />
          <Btn variant="wa" onClick={() => { month.saveWaPhone('scope::cbill_vishal', waPhone.trim()); sendWa(); }}>
            <MessageCircle size={14} /> WhatsApp Par C Bill Bhejein
          </Btn>
          <Btn variant="blue" onClick={() => navigator.clipboard.writeText(billText)}>
            <Copy size={14} /> C Bill Copy Karein
          </Btn>
        </div>
        <textarea
          readOnly
          value={billText}
          className="h-44 w-full resize-y rounded-lg border border-blue-200 bg-white p-3 font-mono text-[0.78rem] leading-relaxed text-slate-800"
        />
      </div>

      <TableWrap>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <Th sticky>DATE</Th>
              <Th group="vishal">VCL (Vishal Coaters)</Th>
              <Th group="ssg">VPI (Vishal Paper)</Th>
              <Th group="calc">TOTAL (VCL + VPI)</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.date} className="hover:bg-slate-50">
                <Td sticky>{month.displayDate(r.date)}</Td>
                <td className="border border-slate-200 px-1 py-0.5">
                  <NumCell value={r.vcl} onChange={(v) => month.updateCBill(r.date, 'vcl', v)} />
                </td>
                <td className="border border-slate-200 px-1 py-0.5">
                  <NumCell value={r.vpi} onChange={(v) => month.updateCBill(r.date, 'vpi', v)} />
                </td>
                <Td tone="green">{fmt(r.vcl + r.vpi)}</Td>
              </tr>
            ))}
            <TotalRow>
              <TotalTd sticky>TOTAL</TotalTd>
              <TotalTd>{fmt(sumVcl)}</TotalTd>
              <TotalTd>{fmt(sumVpi)}</TotalTd>
              <TotalTd>{fmt(sumVcl + sumVpi)}</TotalTd>
            </TotalRow>
          </tbody>
        </table>
      </TableWrap>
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
