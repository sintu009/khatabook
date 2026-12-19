import { useMemo, useState, useEffect } from 'react';
import {
  Hotel, Fish, Coffee, ChevronLeft, ChevronRight, Download,
  Save, CloudUpload, CheckCircle2, AlertCircle, Loader2, Store, Menu, X,
} from 'lucide-react';
import type { Business } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';
import {
  MONTH_NAMES, BIZ_META, makeKey, fmt, daysInMonth, getDailyCols,
  DAILY_FORMULAS, type Business as B,
} from '@/lib/config';
import { useMonth } from '@/lib/useMonth';
import { Card, Btn } from '@/components/ui';
import { DailyTab } from '@/components/DailyTab';
import { KhataTab } from '@/components/KhataTab';
import { CBillTab } from '@/components/CBillTab';
import { AttTab } from '@/components/AttTab';
import { LalaTab } from '@/components/LalaTab';

type TabId = 'daily' | 'khata' | 'cbill' | 'att' | 'lala';

const TABS: { id: TabId; label: string; shortLabel: string }[] = [
  { id: 'daily', label: '1. DAILY (Sale & P/L)', shortLabel: 'Daily' },
  { id: 'khata', label: '2. KHATA & PAKKA BILL', shortLabel: 'Khata' },
  { id: 'cbill', label: '2B. C BILL (VCL / VPI)', shortLabel: 'C Bill' },
  { id: 'att', label: '3. ATT. (Staff Haziri)', shortLabel: 'Staff' },
  { id: 'lala', label: '4. LALA (Dena & Leni)', shortLabel: 'Lala' },
];

const BIZ_ICONS = { hotel: Hotel, fish: Fish, canteen: Coffee };

export default function App() {
  const [biz, setBiz] = useState<B>((() => {
    const saved = localStorage.getItem('pakka_bill_active_biz');
    return saved === 'fish' || saved === 'canteen' || saved === 'hotel' ? saved : 'hotel';
  })());
  const [tab, setTab] = useState<TabId>('daily');
  const [monthKey, setMonthKey] = useState(() => makeKey(new Date().getFullYear(), new Date().getMonth() + 1));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('pakka_bill_active_biz', biz);
  }, [biz]);

  const month = useMonth(biz, monthKey);
  const meta = BIZ_META[biz];
  const Icon = BIZ_ICONS[biz];

  const [y, m] = monthKey.split('-').map(Number);
  const monthLabel = `${MONTH_NAMES[m]} ${y}`;
  const shopName = meta.label;
  const bizPhone = biz === 'canteen' ? '+91 88378 52171' : '';
  const billNo = biz === 'canteen' ? '1' : `${biz === 'fish' ? 'AF' : 'HM'}-${y}${String(m).padStart(2, '0')}`;

  const stepMonth = (delta: number) => {
    let ny = y; let nm = m + delta;
    if (nm > 12) { nm = 1; ny += 1; }
    if (nm < 1) { nm = 12; ny -= 1; }
    setMonthKey(makeKey(ny, nm));
  };

  const exportCSV = () => {
    if (!month.data || !month.derived) return;
    const prefix = biz === 'fish' ? 'ANIL_FISH_SHOP' : biz === 'canteen' ? 'CANTEEN' : 'HOTEL_MAI';
    const cols = getDailyCols(biz);
    let csv = `${prefix} HISAB REPORT - ${monthKey}\n\n=== 1. DAILY HISAB ===\n`;
    csv += `DATE,${cols.map((c) => c.label).join(',')}\n`;
    for (const r of month.derived.dailyWithCalc) {
      const vals = cols.map((c) => {
        if (c.key === 'totalSale') return r.calc.totalSale;
        if (c.key === 'totalLagat') return r.calc.totalLagat;
        if (c.key === 'income') return r.calc.income;
        return Number(r.merged[c.key]) || 0;
      });
      csv += `${month.displayDate(r.date)},${vals.join(',')}\n`;
    }
    csv += `\n=== 2. KHATA TOTALS ===\nPARTY,GROUP,TOTAL\n`;
    for (const p of month.data.parties) {
      const s = month.data.khata.filter((k) => k.grp === p.grp && k.party_name === p.name)
        .reduce((sum, k) => sum + (Number(k.amount) || 0), 0);
      csv += `${p.name},${p.grp},${s}\n`;
    }
    csv += `\n=== 3. STAFF ===\nNAME,MONTHLY,DAYS,EARNED,ADVANCE,BALANCE\n`;
    for (const st of month.data.staff) {
      const perDay = (Number(st.monthly_salary) || 0) / daysInMonth(y, m);
      const recs = month.data.att.filter((a) => a.staff_name === st.name);
      const days = recs.reduce((s, a) => s + (Number(a.present) || 0), 0);
      const adv = recs.reduce((s, a) => s + (Number(a.advance) || 0), 0);
      csv += `${st.name},${st.monthly_salary},${days},${(days * perDay).toFixed(2)},${adv},${(days * perDay - adv).toFixed(2)}\n`;
    }
    csv += `\n=== 4. LALA ===\nKIND,NAME,PREV,ADDED,PAID,BALANCE\n`;
    for (const r of month.data.lala) {
      csv += `${r.kind},${r.name},${r.prev_bal},${r.added},${r.paid},${r.prev_bal + r.added - r.paid}\n`;
    }
    csv += `\n=== 5. C BILL ===\nDATE,VCL,VPI,TOTAL\n`;
    for (const c of month.data.cbill) {
      csv += `${month.displayDate(c.entry_date)},${c.vcl},${c.vpi},${c.vcl + c.vpi}\n`;
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${prefix}_${monthKey}.csv`;
    a.click();
  };

  const backupJSON = async () => {
    if (!month.data || !month.derived) return;
    
    const prefix = biz === 'fish' ? 'ANIL_FISH_SHOP' : biz === 'canteen' ? 'CANTEEN' : 'HOTEL_MAI';
    const cols = getDailyCols(biz);
    
    // Build comprehensive CSV backup
    let csv = '';
    
    // Header info
    csv += `${prefix} - COMPLETE MONTHLY BACKUP\n`;
    csv += `Business: ${meta.label}\n`;
    csv += `Month: ${monthLabel}\n`;
    csv += `Exported: ${new Date().toLocaleString('en-IN')}\n`;
    csv += `\n`;
    
    // ===== 1. DAILY HISAB =====
    csv += `========================================\n`;
    csv += `1. DAILY HISAB (Sale & Expense)\n`;
    csv += `========================================\n`;
    csv += `DATE,${cols.map((c) => c.label).join(',')}\n`;
    
    let grandTotalSale = 0, grandTotalLagat = 0;
    for (const r of month.derived.dailyWithCalc) {
      const vals = cols.map((c) => {
        if (c.key === 'totalSale') { grandTotalSale += r.calc.totalSale; return r.calc.totalSale; }
        if (c.key === 'totalLagat') { grandTotalLagat += r.calc.totalLagat; return r.calc.totalLagat; }
        if (c.key === 'income') return r.calc.income;
        return Number(r.merged[c.key]) || 0;
      });
      csv += `${month.displayDate(r.date)},${vals.join(',')}\n`;
    }
    csv += `TOTAL,${cols.map((c) => {
      if (c.key === 'totalSale') return grandTotalSale;
      if (c.key === 'totalLagat') return grandTotalLagat;
      if (c.key === 'income') return grandTotalSale - grandTotalLagat;
      return month.derived!.dailyWithCalc.reduce((s, r) => s + (Number(r.merged[c.key]) || 0), 0);
    }).join(',')}\n`;
    csv += `\n`;
    
    // ===== 2. KHATA (Credit) =====
    csv += `========================================\n`;
    csv += `2. KHATA (Party-wise Credit)\n`;
    csv += `========================================\n`;
    csv += `SR,PARTY NAME,GROUP,TOTAL AMOUNT\n`;
    let sr = 1;
    let khataGrandTotal = 0;
    for (const p of month.data.parties) {
      const total = month.data.khata
        .filter((k) => k.grp === p.grp && k.party_name === p.name)
        .reduce((sum, k) => sum + (Number(k.amount) || 0), 0);
      if (total > 0) {
        csv += `${sr++},"${p.name}",${p.grp},${total}\n`;
        khataGrandTotal += total;
      }
    }
    csv += `TOTAL,,,${khataGrandTotal}\n`;
    csv += `\n`;
    
    // ===== 3. STAFF ATTENDANCE =====
    csv += `========================================\n`;
    csv += `3. STAFF ATTENDANCE & SALARY\n`;
    csv += `========================================\n`;
    csv += `NAME,MONTHLY SALARY,DAYS PRESENT,EARNED,ADVANCE,BALANCE\n`;
    let totalStaffExpense = 0;
    for (const st of month.data.staff) {
      const perDay = (Number(st.monthly_salary) || 0) / daysInMonth(y, m);
      const recs = month.data.att.filter((a) => a.staff_name === st.name);
      const days = recs.reduce((s, a) => s + (Number(a.present) || 0), 0);
      const adv = recs.reduce((s, a) => s + (Number(a.advance) || 0), 0);
      const earned = days * perDay;
      totalStaffExpense += earned;
      csv += `"${st.name}",${st.monthly_salary},${days},${earned.toFixed(2)},${adv},${(earned - adv).toFixed(2)}\n`;
    }
    csv += `TOTAL,,,,${totalStaffExpense.toFixed(2)}\n`;
    csv += `\n`;
    
    // ===== 4. LALA (Dena & Leni) =====
    csv += `========================================\n`;
    csv += `4. LALA - DENA (Suppliers)\n`;
    csv += `========================================\n`;
    csv += `NAME,PREV BALANCE,ADDED,PAID,CURRENT BALANCE\n`;
    let totalDena = 0;
    for (const r of month.data.lala.filter(l => l.kind === 'dena')) {
      const bal = (Number(r.prev_bal) || 0) + (Number(r.added) || 0) - (Number(r.paid) || 0);
      totalDena += bal;
      csv += `"${r.name}",${r.prev_bal},${r.added},${r.paid},${bal}\n`;
    }
    csv += `TOTAL DENA,,,,${totalDena}\n`;
    csv += `\n`;
    
    csv += `========================================\n`;
    csv += `4B. LALA - LENI (Market Credit)\n`;
    csv += `========================================\n`;
    csv += `NAME,PREV BALANCE,ADDED,PAID,CURRENT BALANCE\n`;
    let totalLeni = 0;
    for (const r of month.data.lala.filter(l => l.kind === 'leni')) {
      const bal = (Number(r.prev_bal) || 0) + (Number(r.added) || 0) - (Number(r.paid) || 0);
      totalLeni += bal;
      csv += `"${r.name}",${r.prev_bal},${r.added},${r.paid},${bal}\n`;
    }
    csv += `TOTAL LENI,,,,${totalLeni}\n`;
    csv += `\n`;
    
    // ===== 5. C BILL =====
    csv += `========================================\n`;
    csv += `5. C BILL (VCL / VPI)\n`;
    csv += `========================================\n`;
    csv += `DATE,VCL,VPI,TOTAL\n`;
    let totalVcl = 0, totalVpi = 0;
    for (const c of month.data.cbill) {
      if ((Number(c.vcl) || 0) > 0 || (Number(c.vpi) || 0) > 0) {
        csv += `${month.displayDate(c.entry_date)},${c.vcl},${c.vpi},${(Number(c.vcl) || 0) + (Number(c.vpi) || 0)}\n`;
        totalVcl += Number(c.vcl) || 0;
        totalVpi += Number(c.vpi) || 0;
      }
    }
    csv += `TOTAL,${totalVcl},${totalVpi},${totalVcl + totalVpi}\n`;
    csv += `\n`;
    
    // ===== SUMMARY =====
    csv += `========================================\n`;
    csv += `MONTHLY SUMMARY\n`;
    csv += `========================================\n`;
    csv += `Total Sale,${grandTotalSale}\n`;
    csv += `Total Lagat,${grandTotalLagat}\n`;
    csv += `Net Profit/Loss,${grandTotalSale - grandTotalLagat}\n`;
    csv += `Total Khata (Credit),${khataGrandTotal}\n`;
    csv += `Total Staff Expense,${totalStaffExpense.toFixed(2)}\n`;
    csv += `Total Dena Balance,${totalDena}\n`;
    csv += `Total Leni Balance,${totalLeni}\n`;
    csv += `Total C Bill (VCL+VPI),${totalVcl + totalVpi}\n`;
    
    // Download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${prefix}_BACKUP_${monthKey}.csv`;
    a.click();
  };

  const summary = month.derived?.summary;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Business switcher - Desktop only (mobile uses bottom nav) */}
      <div className="hidden bg-slate-950 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[0.65rem] font-bold tracking-wide text-slate-400 md:text-[0.72rem]">
              DUKAAN:
            </span>
            {(['hotel', 'fish', 'canteen'] as Business[]).map((b, i) => {
              const bm = BIZ_META[b];
              const BI = BIZ_ICONS[b];
              const active = b === biz;
              return (
                <button
                  key={b}
                  onClick={() => setBiz(b)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-1.5 text-[0.65rem] font-extrabold transition active:scale-95 sm:gap-1.5 sm:px-3 sm:text-xs ${active
                    ? `${bm.theme.pill} text-white shadow-md`
                    : 'border-slate-600 bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                >
                  <BI size={12} className="sm:w-3.5 sm:h-3.5" />
                  <span className="hidden xs:inline">{i + 1}.</span>
                  <span className="max-w-[60px] truncate sm:max-w-none">{bm.shortLabel}</span>
                </button>
              );
            })}
          </div>
          <span className="flex items-center gap-1.5 text-[0.65rem] font-semibold text-sky-300 md:text-[0.72rem]">
            <Store size={12} /> {meta.shortLabel}
          </span>
        </div>
      </div>

      {/* Header - Mobile optimized */}
      <header className={`bg-gradient-to-r ${meta.theme.header} text-white shadow-lg`}>
        <div className="mx-auto max-w-7xl px-3 py-2.5 sm:px-4 sm:py-3">
          {/* Mobile header row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="rounded-lg bg-white/10 p-1.5 sm:rounded-xl sm:p-2">
                <Icon size={18} className="sm:w-[22px] sm:h-[22px]" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-extrabold tracking-wide sm:text-base md:text-lg">{meta.shortLabel}</h1>
                <p className="hidden text-[0.65rem] text-white/85 sm:block md:text-xs">{meta.subtitle}</p>
              </div>
            </div>
            
            {/* Mobile menu button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-lg bg-white/10 p-2 sm:hidden"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            {/* Desktop controls */}
            <div className="hidden items-center gap-2 sm:flex">
              <SaveStatus month={month} />
              <MonthSelector y={y} m={m} setMonthKey={setMonthKey} stepMonth={stepMonth} />
              <Btn onClick={exportCSV} className="!border-white/30 !bg-white/10 !text-white hover:!bg-white/20 !text-[0.7rem] !px-2 !py-1.5">
                <Download size={12} /> <span className="hidden md:inline">Excel</span>
              </Btn>
              <Btn onClick={backupJSON} className="!border-white/30 !bg-white/10 !text-white hover:!bg-white/20 !text-[0.7rem] !px-2 !py-1.5">
                <CloudUpload size={12} /> <span className="hidden md:inline">Backup</span>
              </Btn>
            </div>
          </div>

          {/* Mobile expanded menu */}
          {mobileMenuOpen && (
            <div className="mt-3 space-y-3 border-t border-white/20 pt-3 sm:hidden">
              <div className="flex items-center justify-between">
                <SaveStatus month={month} />
              </div>
              <MonthSelector y={y} m={m} setMonthKey={setMonthKey} stepMonth={stepMonth} mobile />
              <div className="flex gap-2">
                <Btn onClick={exportCSV} className="flex-1 !border-white/30 !bg-white/10 !text-white hover:!bg-white/20">
                  <Download size={14} /> Excel / CSV
                </Btn>
                <Btn onClick={backupJSON} className="flex-1 !border-white/30 !bg-white/10 !text-white hover:!bg-white/20">
                  <CloudUpload size={14} /> Backup
                </Btn>
              </div>
            </div>
          )}

          {/* Mobile month selector (always visible) */}
          <div className="mt-2 sm:hidden">
            <MonthSelector y={y} m={m} setMonthKey={setMonthKey} stepMonth={stepMonth} mobile compact />
          </div>
        </div>
      </header>

      {/* Tabs - Mobile optimized with horizontal scroll */}
      <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto max-w-7xl">
          <div className="flex gap-0.5 overflow-x-auto px-2 py-1.5 scrollbar-hide sm:gap-1 sm:px-4">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-[0.68rem] font-extrabold transition sm:px-3.5 sm:text-xs ${tab === t.id
                  ? `${meta.theme.bar} text-white shadow`
                  : 'text-slate-600 hover:bg-slate-100 active:bg-slate-200'}`}
              >
                <span className="sm:hidden">{t.shortLabel}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-2 py-3 sm:px-4 sm:py-4">
        {/* Summary cards - Mobile grid */}
        {summary && (
          <div className="mb-3 grid grid-cols-2 gap-2 sm:mb-4 sm:grid-cols-3 sm:gap-2.5 lg:grid-cols-6">
            <Card label={`Sale (${MONTH_NAMES[m].slice(0, 3)})`} value={`₹${fmt(summary.totalSale)}`} />
            <Card label="Lagat / Kharcha" value={`₹${fmt(summary.totalLagat)}`} />
            <Card
              label={summary.totalSale - summary.totalLagat >= 0 ? 'Profit' : 'Loss'}
              value={`₹${fmt(summary.totalSale - summary.totalLagat)}`}
              tone={summary.totalSale - summary.totalLagat >= 0 ? 'profit' : 'loss'}
            />
            <Card label="Cash / Online" value={`₹${fmt(summary.cash)} / ₹${fmt(summary.online)}`} tone="muted" />
            <Card label="Dena Bal." value={`₹${fmt(summary.dena)}`} tone="danger" />
            <Card label="Leni Bal." value={`₹${fmt(summary.leni)}`} tone="success" />
          </div>
        )}

        {month.error && (
          <div className="mb-3 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 sm:mb-4 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <span className="flex items-center gap-2 text-xs font-bold text-red-800 sm:text-sm">
              <AlertCircle size={16} /> {month.error}
            </span>
            <button className="self-end text-xs font-bold text-red-700 underline sm:self-auto" onClick={month.clearError}>Dismiss</button>
          </div>
        )}

        {month.loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-slate-500 sm:py-24">
            <Loader2 size={20} className="animate-spin" /> Data load ho raha hai...
          </div>
        ) : (
          <div className="pb-24 sm:pb-16">
            {tab === 'daily' && <DailyTab month={month} biz={biz} monthLabel={monthLabel} />}
            {tab === 'khata' && (
              <KhataTab month={month} biz={biz} monthLabel={monthLabel} shopName={shopName} phone={bizPhone} billNo={billNo} />
            )}
            {tab === 'cbill' && <CBillTab month={month} monthLabel={monthLabel} shopName={shopName} />}
            {tab === 'att' && <AttTab month={month} />}
            {tab === 'lala' && <LalaTab month={month} />}
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white shadow-lg sm:relative sm:border-t sm:shadow-none">
        {/* Mobile bottom navigation for business switching */}
        <div className="flex items-stretch sm:hidden">
          {(['hotel', 'fish', 'canteen'] as Business[]).map((b) => {
            const bm = BIZ_META[b];
            const BI = BIZ_ICONS[b];
            const active = b === biz;
            return (
              <button
                key={b}
                onClick={() => setBiz(b)}
                className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2.5 transition-colors ${
                  active 
                    ? `${bm.theme.bar} text-white` 
                    : 'bg-white text-slate-600 hover:bg-slate-50 active:bg-slate-100'
                }`}
              >
                <BI size={20} className={active ? 'text-white' : bm.theme.ring} />
                <span className="text-[0.65rem] font-bold">{bm.shortLabel}</span>
              </button>
            );
          })}
        </div>
        {/* Desktop footer text */}
        <div className="hidden py-4 text-center text-[0.7rem] text-slate-400 sm:block">
          {meta.shortLabel} — Auto-save to Supabase ☁️
        </div>
      </footer>
    </div>
  );
}

function MonthSelector({ y, m, setMonthKey, stepMonth, mobile, compact }: {
  y: number; m: number; setMonthKey: (k: string) => void; stepMonth: (d: number) => void; mobile?: boolean; compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="flex items-center justify-center gap-1 rounded-lg bg-white/10 px-2 py-1">
        <button onClick={() => stepMonth(-1)} className="rounded px-2 py-1 text-xs font-bold hover:bg-white/15 active:bg-white/25">
          <ChevronLeft size={16} />
        </button>
        <span className="min-w-[100px] text-center text-xs font-bold">
          {MONTH_NAMES[m].slice(0, 3)} {y}
        </span>
        <button onClick={() => stepMonth(1)} className="rounded px-2 py-1 text-xs font-bold hover:bg-white/15 active:bg-white/25">
          <ChevronRight size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 ${mobile ? 'w-full justify-center' : ''}`}>
      <button onClick={() => stepMonth(-1)} className="rounded px-1.5 py-1 text-[0.68rem] font-bold hover:bg-white/15 active:bg-white/25 sm:text-xs">
        <ChevronLeft size={14} />
      </button>
      <select
        value={m}
        onChange={(e) => setMonthKey(makeKey(y, Number(e.target.value)))}
        className="rounded bg-white/95 px-1.5 py-1 text-[0.68rem] font-bold text-slate-900 outline-none sm:text-xs"
      >
        {MONTH_NAMES.slice(1).map((nm, i) => (
          <option key={nm} value={i + 1}>{mobile ? nm.slice(0, 3) : nm}</option>
        ))}
      </select>
      <select
        value={y}
        onChange={(e) => setMonthKey(makeKey(Number(e.target.value), m))}
        className="rounded bg-white/95 px-1.5 py-1 text-[0.68rem] font-bold text-slate-900 outline-none sm:text-xs"
      >
        {Array.from({ length: 11 }, (_, i) => 2025 + i).map((yy) => (
          <option key={yy} value={yy}>{yy}</option>
        ))}
      </select>
      <button onClick={() => stepMonth(1)} className="rounded px-1.5 py-1 text-[0.68rem] font-bold hover:bg-white/15 active:bg-white/25 sm:text-xs">
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

function SaveStatus({ month }: { month: ReturnType<typeof useMonth> }) {
  if (month.loading) {
    return <span className="flex items-center gap-1 text-[0.65rem] font-bold text-white/80 sm:text-[0.72rem]"><Loader2 size={12} className="animate-spin" /> Loading</span>;
  }
  return (
    <span className="flex items-center gap-1 text-[0.65rem] font-bold text-emerald-300 sm:text-[0.72rem]">
      <CheckCircle2 size={12} /> Saved
    </span>
  );
}
