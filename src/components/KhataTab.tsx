import { useMemo, useState, useEffect, useRef } from 'react';
import { Search, Printer, Copy, MessageCircle, Plus, X } from 'lucide-react';
import type { Business } from '@/lib/supabase';
import {
  GROUP_LABELS, fmt, type Business as B,
} from '@/lib/config';
import type { useMonth } from '@/lib/useMonth';
import { Th, Td, TableWrap, TotalRow, TotalTd, SectionHeader, Btn, Pill, TextInput, NumInput, Money } from './ui';

type Month = ReturnType<typeof useMonth>;

interface InvoiceRow { sr: number; date?: string; cardNo: string; name: string; amount: number; uid: string }

function getInvoiceData(
  month: Month, biz: B, monthLabel: string, billNo: string,
  scope: string, singleUid: string, hideZero: boolean,
): { rows: InvoiceRow[]; grand: number; title: string; isSingle: boolean } {
  const data = month.data!;
  const out: InvoiceRow[] = [];
  let grand = 0;
  let sr = 1;

  const sumParty = (grp: string, name: string) =>
    data.khata.filter((c) => c.grp === grp && c.party_name === name)
      .reduce((s, c) => s + (Number(c.amount) || 0), 0);

  if (biz === 'fish') {
    const parties = data.parties;
    if (scope === 'single_party') {
      const p = parties.find((x) => x.id === singleUid);
      if (p) {
        const cardNo = data.settings.party_cards[p.id] ?? cardFromName(p.name);
        const clean = cleanName(p.name, cardNo);
        for (const d of data.daily) {
          const v = data.khata.find((c) => c.grp === 'fish' && c.party_name === p.name && c.entry_date === d.date);
          const amt = Number(v?.amount) || 0;
          if (amt > 0) { grand += amt; out.push({ sr: sr++, date: month.displayDate(d.date), cardNo, name: clean, amount: amt, uid: p.id }); }
        }
        return { rows: out, grand, title: `${clean} (Card No: ${cardNo})`, isSingle: true };
      }
    }
    for (const p of parties) {
      const s = sumParty(p.grp, p.name);
      if (!hideZero || s > 0) {
        const cardNo = data.settings.party_cards[p.id] ?? cardFromName(p.name);
        grand += s;
        out.push({ sr: sr++, cardNo, name: cleanName(p.name, cardNo), amount: s, uid: p.id });
      }
    }
    return { rows: out, grand, title: 'Anil Fish Shop — Pure Mahine Ka Khata Bill', isSingle: false };
  }

  if (scope === 'single_party') {
    const p = data.parties.find((x) => x.id === singleUid);
    if (p) {
      const cardNo = data.settings.party_cards[p.id] ?? cardFromName(p.name);
      const clean = cleanName(p.name, cardNo);
      for (const d of data.daily) {
        const v = data.khata.find((c) => c.grp === p.grp && c.party_name === p.name && c.entry_date === d.date);
        const amt = Number(v?.amount) || 0;
        if (amt > 0) { grand += amt; out.push({ sr: sr++, date: month.displayDate(d.date), cardNo, name: clean, amount: amt, uid: p.id }); }
      }
      return { rows: out, grand, title: `${clean} | Card No: ${cardNo} (${GROUP_LABELS[p.grp]})`, isSingle: true };
    }
  }

  const grpKey = scope.replace(/^group_/, '') as 'vishal' | 'ssg' | 'other';
  for (const p of data.parties.filter((p) => p.grp === grpKey)) {
    const s = sumParty(p.grp, p.name);
    if (!hideZero || s > 0) {
      const cardNo = data.settings.party_cards[p.id] ?? cardFromName(p.name);
      grand += s;
      out.push({ sr: sr++, cardNo, name: cleanName(p.name, cardNo), amount: s, uid: p.id });
    }
  }
  return { rows: out, grand, title: GROUP_LABELS[grpKey] ?? grpKey, isSingle: false };
}

function cardFromName(name: string): string {
  const m = name.trim().match(/^(.*?)\s+(\d{1,4})$/);
  return m ? m[2] : '-';
}
function cleanName(name: string, cardNo: string): string {
  if (cardNo && cardNo !== '-') {
    const re = new RegExp(`\\s+${cardNo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
    const trimmed = name.replace(re, '').trim();
    if (trimmed) return trimmed;
  }
  return name.trim();
}

function buildBillText(shopName: string, phone: string, inv: { rows: InvoiceRow[]; grand: number; title: string; isSingle: boolean }, biz: B, billNo: string, monthLabel: string): string {
  const L: string[] = [];
  L.push(`*${shopName}*`);
  if (phone) L.push(`Ph : ${phone}`);
  L.push(`Sl. No.: *${billNo}*   |   *CASH BILL*   |   ${monthLabel}`);
  L.push(`To. M/s: *${inv.title}*`);
  L.push(`====================================`);
  if (inv.isSingle) {
    L.push(`*S.No. | Date | Particulars (Card) | Amount Rs.*`);
    L.push(`------------------------------------`);
    if (inv.rows.length === 0) L.push(`(Is mahine koi entry nahi hai)`);
    else inv.rows.forEach((r) => L.push(`${r.sr}. ${r.date} | ${r.name} (Card ${r.cardNo}) — *₹${fmt(r.amount)}*`));
  } else {
    L.push(`*S.No. | Card No. | Particulars | Amount Rs.*`);
    L.push(`------------------------------------`);
    if (inv.rows.length === 0) L.push(`(Is mahine koi entry nahi hai)`);
    else inv.rows.forEach((r) => L.push(`${r.sr}. Card ${r.cardNo} | *${r.name}* — *₹${fmt(r.amount)}*`));
  }
  L.push(`====================================`);
  L.push(`*TOTAL AMOUNT: ₹${fmt(inv.grand)}*`);
  L.push(`For *${shopName}*`);
  return L.join('\n');
}

function openWa(phoneRaw: string, text: string) {
  let digits = (phoneRaw || '').replace(/\D/g, '');
  if (digits.length === 10) digits = '91' + digits;
  const url = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank');
}

export function KhataTab({ month, biz, monthLabel, shopName, phone, billNo }: {
  month: Month; biz: B; monthLabel: string; shopName: string; phone: string; billNo: string;
}) {
  const data = month.data;
  const [activeGroup, setActiveGroup] = useState<'all' | 'vishal' | 'ssg' | 'other'>(biz === 'fish' ? 'all' : 'all');
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState(biz === 'fish' ? 'fish_all' : 'group_vishal');
  const [singleUid, setSingleUid] = useState('');
  const [hideZero, setHideZero] = useState(true);
  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyGrp, setNewPartyGrp] = useState('vishal');
  const [waPhone, setWaPhone] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const contactKey = scope === 'single_party' ? `party::${singleUid}` : `scope::${scope}`;

  useEffect(() => {
    setWaPhone(data?.settings.wa_contacts[contactKey] ?? '');
  }, [contactKey, data?.settings.wa_contacts]);

  useEffect(() => {
    if (biz === 'fish') setScope('fish_all');
    else setScope('group_vishal');
  }, [biz]);

  const q = search.trim().toUpperCase();
  const visibleParties = useMemo(() => {
    if (!data) return [];
    let list = data.parties;
    if (biz !== 'fish' && activeGroup !== 'all') list = list.filter((p) => p.grp === activeGroup);
    if (!q) return list;
    const filtered = list.filter((p) => {
      const card = data.settings.party_cards[p.id] ?? '';
      return p.name.toUpperCase().includes(q) || card.toUpperCase().includes(q) || GROUP_LABELS[p.grp].toUpperCase().includes(q);
    });
    return filtered.length > 0 ? filtered : list;
  }, [data, biz, activeGroup, q]);

  const groupTotals = useMemo(() => {
    if (!data) return { vishal: 0, ssg: 0, other: 0 };
    const t = { vishal: 0, ssg: 0, other: 0 };
    for (const c of data.khata) {
      if (c.grp in t) t[c.grp as 'vishal' | 'ssg' | 'other'] += Number(c.amount) || 0;
    }
    return t;
  }, [data]);

  if (!data) return null;

  const inv = getInvoiceData(month, biz, monthLabel, billNo, scope, singleUid, hideZero);
  const billText = buildBillText(shopName, phone, inv, biz, billNo, monthLabel);
  const isCanteen = biz === 'canteen';

  return (
    <div className="space-y-4">
      <SectionHeader
        title={`KHATA — ${biz === 'fish' ? 'Anil Fish Shop' : isCanteen ? 'Vishal Conteen' : 'Vishal Paper Mill, SSG Paper Mill & Other'} Udhari & Pakka Shop Bill`}
        note="Roz ki udhari (credit) yahan likhein. Neeche se pakka bill nikaal kar WhatsApp par bhejein."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {biz !== 'fish' && (
              <select
                value={newPartyGrp}
                onChange={(e) => setNewPartyGrp(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold"
              >
                <option value="vishal">Vishal Paper Mill</option>
                <option value="ssg">SSG Paper Mill</option>
                <option value="other">Other Banda</option>
              </select>
            )}
            <input
              className="w-44 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-blue-500"
              placeholder="Naya Naam + Card No (e.g. RAM 45)"
              value={newPartyName}
              onChange={(e) => setNewPartyName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  month.addParty(biz === 'fish' ? 'fish' : newPartyGrp, newPartyName);
                  setNewPartyName('');
                }
              }}
            />
            <Btn variant="green" onClick={() => { month.addParty(biz === 'fish' ? 'fish' : newPartyGrp, newPartyName); setNewPartyName(''); }}>
              <Plus size={14} /> Party Jodein
            </Btn>
          </div>
        }
      />

      {/* WhatsApp & Pakka Bill folder */}
      <div className={`rounded-xl border p-4 ${isCanteen ? 'border-blue-200 bg-blue-50' : 'border-emerald-200 bg-emerald-50'}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className={`text-sm font-extrabold ${isCanteen ? 'text-blue-900' : 'text-emerald-900'}`}>
            DUKAAN KA PAKKA BILL & WHATSAPP FOLDER
          </h3>
          <span className={`text-[0.72rem] font-bold ${isCanteen ? 'text-blue-700' : 'text-emerald-700'}`}>
            Dukaan: {shopName} | Mahina: {monthLabel}
          </span>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <select
            value={scope}
            onChange={(e) => { setScope(e.target.value); setSingleUid(''); }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
          >
            {biz === 'fish' ? (
              <>
                <option value="fish_all">1. Anil Fish Shop — Pure Mahine Ka Sabhi Khata Bill</option>
                <option value="single_party">2. Kisi Ek Banda / Party Ka Bill</option>
              </>
            ) : (
              <>
                <option value="group_vishal">1. Vishal Paper Mill Contractor Bill (Pure Mahine Ka)</option>
                <option value="group_ssg">2. SSG Paper Mill Contractor Bill (Pure Mahine Ka)</option>
                <option value="group_other">3. Other Banda Khata Bill (Pure Mahine Ka)</option>
                <option value="single_party">4. Kisi Ek Banda / Party Ka Bill</option>
              </>
            )}
          </select>
          {scope === 'single_party' && (
            <select
              value={singleUid}
              onChange={(e) => setSingleUid(e.target.value)}
              className="max-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
            >
              <option value="">— Party Chunein —</option>
              {data.parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}{biz !== 'fish' ? ` (${GROUP_LABELS[p.grp]})` : ''}
                </option>
              ))}
            </select>
          )}
          <input
            className="w-52 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-blue-500"
            placeholder="Contractor WhatsApp No. (e.g. 9876543210)"
            value={waPhone}
            onChange={(e) => setWaPhone(e.target.value)}
            onBlur={() => month.saveWaPhone(contactKey, waPhone.trim())}
          />
          <Btn variant="wa" onClick={() => { month.saveWaPhone(contactKey, waPhone.trim()); openWa(waPhone, billText); }}>
            <MessageCircle size={14} /> WhatsApp Par Bill Bhejein
          </Btn>
          <Btn variant="blue" onClick={() => { navigator.clipboard.writeText(billText); }}>
            <Copy size={14} /> Bill Copy Karein
          </Btn>
          <Btn variant="amber" onClick={() => window.print()}>
            <Printer size={14} /> Bill Print / PDF Save
          </Btn>
        </div>
        <label className="mb-3 flex flex-wrap items-center gap-2 text-[0.78rem] font-bold text-slate-700">
          <input type="checkbox" checked={hideZero} onChange={(e) => setHideZero(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
          Sirf Jinka Payment Baaki Hai Unhe Dikhayein (Zero ₹ Chhupayein)
        </label>
        <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
          <InvoiceVisual
            inv={inv}
            shopName={shopName}
            phone={phone}
            billNo={billNo}
            monthLabel={monthLabel}
            isCanteen={isCanteen}
            onCardChange={(uid, v) => month.saveCardNo(uid, v)}
          />
          <div>
            <div className={`mb-1 text-[0.72rem] font-extrabold ${isCanteen ? 'text-blue-900' : 'text-emerald-900'}`}>
              WhatsApp Par Jane Wala Pakka Bill:
            </div>
            <textarea
              readOnly
              value={billText}
              className="h-64 w-full resize-y rounded-lg border border-emerald-200 bg-white p-3 font-mono text-[0.78rem] leading-relaxed text-slate-800"
            />
          </div>
        </div>
        {biz !== 'fish' && (
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {(['vishal', 'ssg', 'other'] as const).map((g, i) => {
              const key = `scope::group_${g}`;
              const saved = data.settings.wa_contacts[key] ?? '';
              const total = groupTotals[g];
              return (
                <div key={g} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate text-[0.72rem] font-bold text-slate-700">{i + 1}. {GROUP_LABELS[g]} Contractor</div>
                    <div className="text-[0.72rem] font-extrabold text-emerald-700">Mahina Total: ₹{fmt(total)}</div>
                    {saved && <div className="text-[0.65rem] text-slate-500">No: {saved}</div>}
                  </div>
                  <Btn
                    variant="wa"
                    className="!px-2 !py-1 text-[0.7rem]"
                    onClick={() => {
                      const p = data.settings.wa_contacts[key] ?? '';
                      const sub = getInvoiceData(month, biz, monthLabel, billNo, `group_${g}`, '', hideZero);
                      openWa(p, buildBillText(shopName, phone, sub, biz, billNo, monthLabel));
                    }}
                  >
                    WhatsApp
                  </Btn>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Search */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5">
        <Search size={16} className="text-blue-700" />
        <input
          ref={searchRef}
          className="min-w-[180px] flex-1 rounded-lg border border-blue-300 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-blue-500"
          placeholder="Naam ya Card No likhein (jaise SURJIT, 76, BIPIN, VISHAL)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <Btn onClick={() => { setSearch(''); if (searchRef.current) searchRef.current.value = ''; }}>
            <X size={14} /> Clear
          </Btn>
        )}
        <span className="rounded-full bg-blue-100 px-3 py-1 text-[0.72rem] font-bold text-blue-900">
          {q ? `${visibleParties.length} Party Mili ("${q}")` : `Kul ${data.parties.length} Party`}
        </span>
      </div>

      {biz !== 'fish' && (
        <div className="flex flex-wrap gap-2">
          <Pill active={activeGroup === 'all'} onClick={() => setActiveGroup('all')}>Sab Ek Saath (All)</Pill>
          <Pill active={activeGroup === 'vishal'} onClick={() => setActiveGroup('vishal')} color="blue">Vishal Paper Mill</Pill>
          <Pill active={activeGroup === 'ssg'} onClick={() => setActiveGroup('ssg')} color="teal">SSG Paper Mill</Pill>
          <Pill active={activeGroup === 'other'} onClick={() => setActiveGroup('other')} color="rose">Other Banda</Pill>
        </div>
      )}

      {biz !== 'fish' && (
        <div className="grid gap-2 sm:grid-cols-3">
          {(['vishal', 'ssg', 'other'] as const).map((g) => (
            <div key={g} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2" style={{ borderLeft: `4px solid ${g === 'vishal' ? '#1d4ed8' : g === 'ssg' ? '#0f766e' : '#9f1239'}` }}>
              <div className="text-[0.7rem] font-extrabold uppercase text-slate-600">{GROUP_LABELS[g]} Total</div>
              <div className="text-lg font-extrabold tabular-nums text-slate-900">₹ {fmt(groupTotals[g])}</div>
            </div>
          ))}
        </div>
      )}

      <TableWrap>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <Th sticky>DATE</Th>
              {visibleParties.map((p) => {
                const isMatch = q && (p.name.toUpperCase().includes(q) || (data.settings.party_cards[p.id] ?? '').toUpperCase().includes(q));
                return (
                  <Th key={p.id} group={p.grp} highlight={!!isMatch}>
                    <span className="inline-flex items-center gap-1.5">
                      {p.name}
                      <button
                        className="text-red-200 hover:text-red-400"
                        onClick={() => { if (window.confirm(`"${p.name}" ko Khata se hatana hai?`)) month.removeParty(p.grp, p.name); }}
                        title="Remove"
                      >
                        ×
                      </button>
                    </span>
                  </Th>
                );
              })}
              <Th group="calc">DAILY TOTAL</Th>
            </tr>
          </thead>
          <tbody>
            {data.daily.map((d) => {
              const rowSum = visibleParties.reduce((s, p) => {
                const c = data.khata.find((k) => k.grp === p.grp && k.party_name === p.name && k.entry_date === d.date);
                return s + (Number(c?.amount) || 0);
              }, 0);
              return (
                <tr key={d.date} className="hover:bg-slate-50">
                  <Td sticky>{month.displayDate(d.date)}</Td>
                  {visibleParties.map((p) => {
                    const cell = data.khata.find((k) => k.grp === p.grp && k.party_name === p.name && k.entry_date === d.date);
                    const val = Number(cell?.amount) || 0;
                    return (
                      <td key={p.id} className="border border-slate-200 px-1 py-0.5">
                        <NumInput
                          value={val}
                          onChange={(v) => month.updateKhataCell(p.grp, p.name, d.date, v)}
                          className="!min-w-[72px]"
                        />
                      </td>
                    );
                  })}
                  <Td tone="amber">{fmt(rowSum)}</Td>
                </tr>
              );
            })}
            <TotalRow>
              <TotalTd sticky>PARTY TOTAL</TotalTd>
              {visibleParties.map((p) => {
                const s = data.khata.filter((k) => k.grp === p.grp && k.party_name === p.name).reduce((sum, k) => sum + (Number(k.amount) || 0), 0);
                return <TotalTd key={p.id}>{fmt(s)}</TotalTd>;
              })}
              <TotalTd>
                {fmt(data.khata.reduce((s, k) => s + (Number(k.amount) || 0), 0))}
              </TotalTd>
            </TotalRow>
          </tbody>
        </table>
      </TableWrap>
    </div>
  );
}

function InvoiceVisual({ inv, shopName, phone, billNo, monthLabel, isCanteen, onCardChange }: {
  inv: { rows: InvoiceRow[]; grand: number; title: string; isSingle: boolean };
  shopName: string; phone: string; billNo: string; monthLabel: string; isCanteen: boolean;
  onCardChange: (uid: string, v: string) => void;
}) {
  const today = new Date().toLocaleDateString('en-IN');
  return (
    <div className="rounded-xl border-2 border-slate-800 bg-white p-3 shadow-sm">
      <div className="border-b-2 border-dashed border-slate-400 pb-2 text-center">
        <h4 className="text-base font-extrabold uppercase tracking-wide text-slate-900 md:text-lg">{shopName}</h4>
        {phone && <div className="text-[0.78rem] font-extrabold text-slate-800">Ph : {phone}</div>}
        <div className="mt-1.5 flex flex-wrap justify-between gap-1 border-t border-slate-500 px-1 pt-1 text-[0.7rem] font-bold text-slate-700">
          <span>Sl. No.: {billNo}</span>
          <span className="tracking-widest">CASH BILL</span>
          <span>Date: {today} ({monthLabel})</span>
        </div>
        <div className="mt-1.5 border-b border-slate-400 pb-1 text-left text-[0.78rem] font-extrabold text-slate-900">
          To. M/s : {inv.title}
        </div>
      </div>
      <table className="mt-2 w-full border-collapse text-[0.78rem]">
        <thead>
          <tr>
            <th className="bg-slate-800 px-2 py-1.5 text-left text-white">S.No.</th>
            <th className="bg-slate-800 px-2 py-1.5 text-left text-white">{inv.isSingle ? 'Date' : 'Card No.'}</th>
            <th className="bg-slate-800 px-2 py-1.5 text-left text-white">Particulars</th>
            <th className="bg-slate-800 px-2 py-1.5 text-right text-white">Amount Rs.</th>
          </tr>
        </thead>
        <tbody>
          {inv.rows.length === 0 ? (
            <tr><td colSpan={4} className="px-3 py-4 text-center text-slate-500">Is mahine koi entry nahi hai</td></tr>
          ) : inv.isSingle ? inv.rows.map((r) => (
            <tr key={r.uid + r.sr} className="border-b border-slate-200">
              <td className="px-2 py-1.5 font-bold">{r.sr}</td>
              <td className="px-2 py-1.5">{r.date}</td>
              <td className="px-2 py-1.5 font-semibold">{r.name} (Card: {r.cardNo})</td>
              <td className="px-2 py-1.5 text-right font-extrabold">₹ {fmt(r.amount)}</td>
            </tr>
          )) : inv.rows.map((r) => (
            <tr key={r.uid} className="border-b border-slate-200">
              <td className="px-2 py-1.5 font-bold">{r.sr}</td>
              <td className="px-2 py-1.5">
                <input
                  className="w-16 rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-center text-[0.72rem] font-bold focus:border-blue-500 focus:outline-none"
                  defaultValue={r.cardNo === '-' ? '' : r.cardNo}
                  placeholder="Card No"
                  onBlur={(e) => onCardChange(r.uid, e.target.value.trim())}
                />
              </td>
              <td className="px-2 py-1.5 font-bold">{r.name}</td>
              <td className="px-2 py-1.5 text-right font-extrabold">₹ {fmt(r.amount)}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-emerald-600 bg-emerald-100">
            <td colSpan={3} className="px-2 py-2 font-extrabold text-emerald-900">TOTAL AMOUNT</td>
            <td className="px-2 py-2 text-right font-extrabold text-emerald-900">₹ {fmt(inv.grand)}</td>
          </tr>
        </tbody>
      </table>
      <div className="mt-2 border-t border-dashed border-slate-400 pt-1.5 text-right text-[0.78rem] font-extrabold text-slate-900">
        For {shopName}
      </div>
    </div>
  );
}
