import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, type Business } from './supabase';
import {
  daysInMonth, dateStr, makeKey,
  defaultKhataGroups, defaultStaff, defaultDena, defaultLeni,
  FISH_KHATA_PARTIES, calcDailyRow, getDailyCols,
} from './config';

export interface DayRecord { date: string; data: Record<string, number> }
export interface KhataParty { id: string; grp: 'vishal' | 'ssg' | 'other' | 'fish'; name: string }
export interface KhataCell { id: string; grp: string; party_name: string; entry_date: string; amount: number }
export interface Staff { id: string; name: string; monthly_salary: number }
export interface AttCell { id: string; staff_name: string; entry_date: string; present: number; advance: number }
export interface LalaItem { id: string; kind: 'dena' | 'leni'; name: string; prev_bal: number; added: number; paid: number }
export interface CBill { id: string; entry_date: string; vcl: number; vpi: number }
export interface Settings { wa_contacts: Record<string, string>; party_cards: Record<string, string> }

// DB row types (from Supabase tables)
interface DayRow { id: string; business: string; month_key: string; entry_date: string; data: Record<string, number> }
interface KhataPartyRow { id: string; business: string; month_key: string; grp: 'vishal' | 'ssg' | 'other' | 'fish'; name: string }

export interface MonthData {
  daily: DayRecord[];
  parties: KhataParty[];
  khata: KhataCell[];
  staff: Staff[];
  att: AttCell[];
  lala: LalaItem[];
  cbill: CBill[];
  settings: Settings;
}

function monthDates(biz: Business, monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  const n = daysInMonth(y, m);
  const out: string[] = [];
  for (let d = 1; d <= n; d++) {
    out.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return out;
}

function isoToDisplay(iso: string) {
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y}`;
}

export function displayDate(iso: string) {
  return isoToDisplay(iso);
}

async function fetchAll<T>(table: string, biz: Business, monthKey: string): Promise<T[]> {
  const { data, error } = await supabase
    .from(table)
    .select('*')
    .eq('business', biz)
    .eq('month_key', monthKey);
  if (error) throw error;
  return (data ?? []) as T[];
}

export function useMonth(biz: Business, monthKey: string) {
  const [data, setData] = useState<MonthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const bizRef = useRef(biz);

  const markSaved = () => setSavedAt(new Date().toLocaleTimeString());

  const load = useCallback(async (b: Business, mk: string) => {
    setLoading(true);
    setError(null);
    try {
      const dates = monthDates(b, mk);
      const groups = defaultKhataGroups(b);

      // Seed missing rows
      const dailyRows = (await fetchAll<DayRow>('daily_entries', b, mk));
      const partyRows = await fetchAll<KhataPartyRow>('khata_parties', b, mk);
      const [khataRows, staffRows, attRows, lalaRows, cbillRows] = await Promise.all([
        fetchAll<KhataCell>('khata_entries', b, mk),
        fetchAll<Staff>('staff_members', b, mk),
        fetchAll<AttCell>('attendance_records', b, mk),
        fetchAll<LalaItem>('lala_rows', b, mk),
        fetchAll<CBill>('cbill_entries', b, mk),
      ]);

      const dailySeeds = dates
        .filter((d) => !dailyRows.some((r) => r.entry_date === d))
        .map((d) => ({ business: b, month_key: mk, entry_date: d, data: {} }));
      if (dailySeeds.length) {
        const { error: e } = await supabase.from('daily_entries').upsert(dailySeeds, { onConflict: 'business,month_key,entry_date', ignoreDuplicates: true });
        if (e) throw e;
      }

      let parties = partyRows as KhataParty[];
      if (parties.length === 0) {
        if (b === 'fish') {
          parties = FISH_KHATA_PARTIES.map((name, i) => ({ id: `seed-fish-${i}`, grp: 'fish' as const, name }));
        } else {
          parties = (['vishal', 'ssg', 'other'] as const).flatMap((grp) =>
            groups[grp].map((name, i) => ({ id: `seed-${grp}-${i}`, grp, name })),
          );
        }
        const unique = Array.from(new Set(parties.map((p) => `${p.grp}|${p.name}`)))
          .map((k) => {
            const [grp, name] = k.split('|');
            return { business: b, month_key: mk, grp, name };
          });
        const { data: inserted, error: e } = await supabase
          .from('khata_parties').upsert(unique, { onConflict: 'business,month_key,grp,name' }).select();
        if (e) throw e;
        parties = (inserted ?? []) as KhataParty[];
      }

      let staff = staffRows as Staff[];
      if (staff.length === 0) {
        const defs = defaultStaff(b);
        const { data: inserted, error: e } = await supabase
          .from('staff_members')
          .upsert(defs.map((s) => ({ business: b, month_key: mk, name: s.name, monthly_salary: s.monthly })), { onConflict: 'business,month_key,name' })
          .select();
        if (e) throw e;
        staff = (inserted ?? []) as Staff[];
      }

      let lala = lalaRows as LalaItem[];
      if (lala.length === 0) {
        const defs = [
          ...defaultDena(b).map((r) => ({ ...r, kind: 'dena' as const })),
          ...defaultLeni(b).map((r) => ({ ...r, kind: 'leni' as const })),
        ];
        const { data: inserted, error: e } = await supabase
          .from('lala_rows')
          .upsert(defs.map((r) => ({
            business: b, month_key: mk, kind: r.kind, name: r.name,
            prev_bal: r.prevBal, added: r.added, paid: r.paid,
          })), { onConflict: 'business,month_key,kind,name' })
          .select();
        if (e) throw e;
        lala = (inserted ?? []) as LalaItem[];
      }

      const cbillSeeds = dates
        .filter((d) => !cbillRows.some((r) => r.entry_date === d))
        .map((d) => ({ business: b, month_key: mk, entry_date: d }));
      if (cbillSeeds.length) {
        const { error: e } = await supabase.from('cbill_entries').upsert(cbillSeeds, { onConflict: 'business,month_key,entry_date', ignoreDuplicates: true });
        if (e) throw e;
      }

      const { data: settingsRow, error: sErr } = await supabase
        .from('month_settings')
        .select('*')
        .eq('business', b)
        .eq('month_key', mk)
        .maybeSingle();
      if (sErr) throw sErr;
      if (!settingsRow) {
        const { data: ins, error: e } = await supabase
          .from('month_settings')
          .upsert({ business: b, month_key: mk }, { onConflict: 'business,month_key' })
          .select()
          .maybeSingle();
        if (e) throw e;
        var settings = { wa_contacts: ins?.wa_contacts ?? {}, party_cards: ins?.party_cards ?? {} };
      } else {
        var settings = {
          wa_contacts: settingsRow.wa_contacts ?? {},
          party_cards: settingsRow.party_cards ?? {},
        };
      }

      const [daily2, cbill2] = await Promise.all([
        fetchAll<DayRow>('daily_entries', b, mk),
        fetchAll<CBill>('cbill_entries', b, mk),
      ]);

      setData({
        daily: daily2
          .sort((a, b2) => a.entry_date.localeCompare(b2.entry_date))
          .map((r) => ({ date: r.entry_date, data: r.data ?? {} })),
        parties,
        khata: (khataRows as KhataCell[]),
        staff,
        att: attRows as AttCell[],
        lala,
        cbill: cbill2.sort((a, b2) => a.entry_date.localeCompare(b2.entry_date)),
        settings,
      });
      bizRef.current = b;
      markSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(biz, monthKey);
  }, [biz, monthKey, load]);

  const upsert = useCallback(async (
    table: string, payload: Record<string, unknown>, conflict: string,
  ) => {
    const { error: e } = await supabase.from(table).upsert(payload, { onConflict: conflict });
    if (e) throw e;
    markSaved();
  }, []);

  const updateDaily = useCallback(async (date: string, key: string, value: number) => {
    if (!data) return;
    const rec = data.daily.find((r) => r.date === date);
    const merged = { ...(rec?.data ?? {}), [key]: value };
    setData((prev) => prev ? {
      ...prev,
      daily: prev.daily.map((r) => (r.date === date ? { ...r, data: { ...r.data, [key]: value } } : r)),
    } : prev);
    try {
      await upsert('daily_entries', { business: bizRef.current, month_key: monthKey, entry_date: date, data: merged }, 'business,month_key,entry_date');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    }
  }, [data, monthKey, upsert]);

  const updateKhataCell = useCallback(async (grp: string, party: string, date: string, amount: number) => {
    if (!data) return;
    setData((prev) => {
      if (!prev) return prev;
      const others = prev.khata.filter((c) => !(c.grp === grp && c.party_name === party && c.entry_date === date));
      return { ...prev, khata: [...others, { id: `local-${grp}-${party}-${date}`, grp, party_name: party, entry_date: date, amount }] };
    });
    try {
      await upsert('khata_entries', { business: bizRef.current, month_key: monthKey, grp, party_name: party, entry_date: date, amount }, 'business,month_key,grp,party_name,entry_date');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    }
  }, [data, monthKey, upsert]);

  const addParty = useCallback(async (grp: string, name: string) => {
    if (!data) return;
    const trimmed = name.trim().toUpperCase();
    if (!trimmed) return;
    try {
      const { data: ins, error: e } = await supabase
        .from('khata_parties')
        .upsert({ business: bizRef.current, month_key: monthKey, grp, name: trimmed }, { onConflict: 'business,month_key,grp,name' })
        .select()
        .maybeSingle();
      if (e) throw e;
      if (ins) {
        setData((prev) => prev ? { ...prev, parties: [...prev.parties, ins as KhataParty] } : prev);
        markSaved();
      }
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Save failed');
    }
  }, [data, monthKey]);

  const removeParty = useCallback(async (grp: string, name: string) => {
    try {
      const { error: e } = await supabase
        .from('khata_parties')
        .delete()
        .eq('business', bizRef.current)
        .eq('month_key', monthKey)
        .eq('grp', grp)
        .eq('name', name);
      if (e) throw e;
      setData((prev) => prev ? { ...prev, parties: prev.parties.filter((p) => !(p.grp === grp && p.name === name)) } : prev);
      markSaved();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Delete failed');
    }
  }, [monthKey]);

  const updateStaffSalary = useCallback(async (id: string, salary: number) => {
    if (!data) return;
    setData((prev) => prev ? { ...prev, staff: prev.staff.map((s) => (s.id === id ? { ...s, monthly_salary: salary } : s)) } : prev);
    try {
      const { error: e } = await supabase.from('staff_members').update({ monthly_salary: salary }).eq('id', id);
      if (e) throw e;
      markSaved();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Save failed');
    }
  }, [data]);

  const addStaff = useCallback(async (name: string, salary: number) => {
    const trimmed = name.trim().toUpperCase();
    if (!trimmed) return;
    try {
      const { data: ins, error: e } = await supabase
        .from('staff_members')
        .upsert({ business: bizRef.current, month_key: monthKey, name: trimmed, monthly_salary: salary }, { onConflict: 'business,month_key,name' })
        .select()
        .maybeSingle();
      if (e) throw e;
      if (ins) {
        setData((prev) => prev ? { ...prev, staff: [...prev.staff, ins as Staff] } : prev);
        markSaved();
      }
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Save failed');
    }
  }, [monthKey]);

  const removeStaff = useCallback(async (id: string) => {
    try {
      const { error: e } = await supabase.from('staff_members').delete().eq('id', id);
      if (e) throw e;
      setData((prev) => prev ? { ...prev, staff: prev.staff.filter((s) => s.id !== id) } : prev);
      markSaved();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Delete failed');
    }
  }, []);

  const updateAtt = useCallback(async (staffName: string, date: string, field: 'present' | 'advance', value: number) => {
    if (!data) return;
    const existing = data.att.find((a) => a.staff_name === staffName && a.entry_date === date);
    const present = field === 'present' ? value : existing?.present ?? 0;
    const advance = field === 'advance' ? value : existing?.advance ?? 0;
    setData((prev) => {
      if (!prev) return prev;
      const others = prev.att.filter((a) => !(a.staff_name === staffName && a.entry_date === date));
      return { ...prev, att: [...others, { id: existing?.id ?? `local-${staffName}-${date}`, staff_name: staffName, entry_date: date, present, advance }] };
    });
    try {
      await upsert('attendance_records', { business: bizRef.current, month_key: monthKey, staff_name: staffName, entry_date: date, present, advance }, 'business,month_key,staff_name,entry_date');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    }
  }, [data, monthKey, upsert]);

  const updateLala = useCallback(async (kind: 'dena' | 'leni', id: string, field: 'name' | 'prev_bal' | 'added' | 'paid', value: string | number) => {
    if (!data) return;
    const val = field === 'name' ? String(value).trim().toUpperCase() : Number(value) || 0;
    setData((prev) => prev ? {
      ...prev,
      lala: prev.lala.map((r) => (r.id === id ? { ...r, [field]: val } : r)),
    } : prev);
    try {
      const { error: e } = await supabase.from('lala_rows').update({ [field]: val }).eq('id', id);
      if (e) throw e;
      markSaved();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Save failed');
    }
  }, [data]);

  const addLala = useCallback(async (kind: 'dena' | 'leni', name: string) => {
    const trimmed = name.trim().toUpperCase();
    if (!trimmed) return;
    try {
      const { data: ins, error: e } = await supabase
        .from('lala_rows')
        .upsert({ business: bizRef.current, month_key: monthKey, kind, name: trimmed }, { onConflict: 'business,month_key,kind,name' })
        .select()
        .maybeSingle();
      if (e) throw e;
      if (ins) {
        setData((prev) => prev ? { ...prev, lala: [...prev.lala, ins as LalaItem] } : prev);
        markSaved();
      }
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Save failed');
    }
  }, [monthKey]);

  const removeLala = useCallback(async (id: string) => {
    try {
      const { error: e } = await supabase.from('lala_rows').delete().eq('id', id);
      if (e) throw e;
      setData((prev) => prev ? { ...prev, lala: prev.lala.filter((r) => r.id !== id) } : prev);
      markSaved();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Delete failed');
    }
  }, []);

  const syncLalaFromPrev = useCallback(async () => {
    const [y, m] = monthKey.split('-').map(Number);
    let py = y; let pm = m - 1;
    if (pm < 1) { pm = 12; py -= 1; }
    const pk = makeKey(py, pm);
    try {
      const { data: prevRows, error: e } = await supabase
        .from('lala_rows')
        .select('*')
        .eq('business', bizRef.current)
        .eq('month_key', pk);
      if (e) throw e;
      if (!prevRows || prevRows.length === 0) {
        setError('Pichle mahine ka koi record nahi mila!');
        return;
      }
      for (const r of prevRows as LalaItem[]) {
        const carry = Math.max(0, (Number(r.prev_bal) || 0) + (Number(r.added) || 0) - (Number(r.paid) || 0));
        const cur = data?.lala.find((x) => x.kind === r.kind && x.name === r.name);
        await upsert('lala_rows', {
          business: bizRef.current, month_key: monthKey, kind: r.kind, name: r.name,
          prev_bal: carry, added: cur?.added ?? 0, paid: cur?.paid ?? 0,
        }, 'business,month_key,kind,name');
        setData((prev) => {
          if (!prev) return prev;
          const exists = prev.lala.some((x) => x.kind === r.kind && x.name === r.name);
          const lala = exists
            ? prev.lala.map((x) => (x.kind === r.kind && x.name === r.name ? { ...x, prev_bal: carry } : x))
            : [...prev.lala, { id: `carry-${r.kind}-${r.name}`, kind: r.kind, name: r.name, prev_bal: carry, added: 0, paid: 0 }];
          return { ...prev, lala };
        });
      }
      markSaved();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Sync failed');
    }
  }, [monthKey, data, upsert]);

  const updateCBill = useCallback(async (date: string, field: 'vcl' | 'vpi', value: number) => {
    if (!data) return;
    const existing = data.cbill.find((c) => c.entry_date === date);
    const vcl = field === 'vcl' ? value : existing?.vcl ?? 0;
    const vpi = field === 'vpi' ? value : existing?.vpi ?? 0;
    setData((prev) => {
      if (!prev) return prev;
      const others = prev.cbill.filter((c) => c.entry_date !== date);
      return { ...prev, cbill: [...others, { id: existing?.id ?? `local-${date}`, entry_date: date, vcl, vpi }] };
    });
    try {
      await upsert('cbill_entries', { business: bizRef.current, month_key: monthKey, entry_date: date, vcl, vpi }, 'business,month_key,entry_date');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    }
  }, [data, monthKey, upsert]);

  const syncCBillFromKhata = useCallback(async () => {
    if (!data) return;
    try {
      for (const d of data.daily) {
        const dayKhata = data.khata.filter((c) => c.entry_date === d.date);
        const vcl = dayKhata.filter((c) => c.grp === 'vishal').reduce((s, c) => s + (Number(c.amount) || 0), 0);
        const vpi = dayKhata.filter((c) => c.grp === 'ssg').reduce((s, c) => s + (Number(c.amount) || 0), 0);
        if (vcl > 0 || vpi > 0) {
          await updateCBill(d.date, 'vcl', vcl);
          await updateCBill(d.date, 'vpi', vpi);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sync failed');
    }
  }, [data, updateCBill]);

  const saveWaPhone = useCallback(async (contactKey: string, phone: string) => {
    if (!data) return;
    const wa_contacts = { ...data.settings.wa_contacts, [contactKey]: phone };
    setData((prev) => prev ? { ...prev, settings: { ...prev.settings, wa_contacts } } : prev);
    try {
      const { error: e } = await supabase
        .from('month_settings')
        .update({ wa_contacts })
        .eq('business', bizRef.current)
        .eq('month_key', monthKey);
      if (e) throw e;
      markSaved();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Save failed');
    }
  }, [data, monthKey]);

  const saveCardNo = useCallback(async (uid: string, cardNo: string) => {
    if (!data) return;
    const party_cards = { ...data.settings.party_cards, [uid]: cardNo };
    setData((prev) => prev ? { ...prev, settings: { ...prev.settings, party_cards } } : prev);
    try {
      const { error: e } = await supabase
        .from('month_settings')
        .update({ party_cards })
        .eq('business', bizRef.current)
        .eq('month_key', monthKey);
      if (e) throw e;
      markSaved();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Save failed');
    }
  }, [data, monthKey]);

  // Derived values
  const derived = (() => {
    if (!data) return null;
    const [y, m] = monthKey.split('-').map(Number);
    const nDays = daysInMonth(y, m);

    const creditByDate: Record<string, number> = {};
    for (const c of data.khata) {
      creditByDate[c.entry_date] = (creditByDate[c.entry_date] ?? 0) + (Number(c.amount) || 0);
    }
    const companyBillByDate: Record<string, number> = {};
    for (const c of data.cbill) {
      companyBillByDate[c.entry_date] = (Number(c.vcl) || 0) + (Number(c.vpi) || 0);
    }
    const stafByDate: Record<string, number> = {};
    for (const a of data.att) {
      const st = data.staff.find((s) => s.name === a.staff_name);
      if (!st) continue;
      stafByDate[a.entry_date] = (stafByDate[a.entry_date] ?? 0) + (Number(a.present) || 0) * ((Number(st.monthly_salary) || 0) / nDays);
    }

    const dailyWithCalc = data.daily.map((r) => {
      const merged: Record<string, number> = {
        ...r.data,
        credit: creditByDate[r.date] ?? 0,
        companyBill: companyBillByDate[r.date] ?? 0,
        staf: Math.round(stafByDate[r.date] ?? 0) * 100 / 100,
      };
      const calc = calcDailyRow(merged, biz);
      return { ...r, merged, calc };
    });

    const summary = {
      totalSale: dailyWithCalc.reduce((s, r) => s + r.calc.totalSale, 0),
      totalLagat: dailyWithCalc.reduce((s, r) => s + r.calc.totalLagat, 0),
      cash: dailyWithCalc.reduce((s, r) => s + (Number(r.data.cash) || 0), 0),
      online: dailyWithCalc.reduce((s, r) => s + (Number(r.data.online) || 0), 0),
      credit: dailyWithCalc.reduce((s, r) => s + (creditByDate[r.date] ?? 0), 0),
      dena: data.lala.filter((r) => r.kind === 'dena').reduce((s, r) => s + (Number(r.prev_bal) || 0) + (Number(r.added) || 0) - (Number(r.paid) || 0), 0),
      leni: data.lala.filter((r) => r.kind === 'leni').reduce((s, r) => s + (Number(r.prev_bal) || 0) + (Number(r.added) || 0) - (Number(r.paid) || 0), 0),
    };
    summary.totalSale = Math.round(summary.totalSale * 100) / 100;

    return { dailyWithCalc, summary, nDays };
  })();

  return {
    data, derived, loading, error, savedAt, biz: bizRef.current,
    isoToDisplay, displayDate,
    clearError: () => setError(null),
    updateDaily, updateKhataCell, addParty, removeParty,
    updateStaffSalary, addStaff, removeStaff, updateAtt,
    updateLala, addLala, removeLala, syncLalaFromPrev,
    updateCBill, syncCBillFromKhata, saveWaPhone, saveCardNo,
  };
}
