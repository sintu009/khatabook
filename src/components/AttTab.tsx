import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { useMonth } from '@/lib/useMonth';
import { fmt } from '@/lib/config';
import { Th, Td, TableWrap, SectionHeader, Btn, EmptyState } from './ui';

type Month = ReturnType<typeof useMonth>;

export function AttTab({ month }: { month: Month }) {
  const data = month.data;
  const [name, setName] = useState('');
  const [salary, setSalary] = useState('');

  const daysInMonth = data?.daily.length ?? 30;

  const staffStats = useMemo(() => {
    if (!data) return [];
    return data.staff.map((s) => {
      const perDay = (Number(s.monthly_salary) || 0) / daysInMonth;
      let totalDays = 0, totalEarned = 0, totalAdv = 0;
      for (const a of data.att.filter((a) => a.staff_name === s.name)) {
        totalDays += Number(a.present) || 0;
        totalEarned += (Number(a.present) || 0) * perDay;
        totalAdv += Number(a.advance) || 0;
      }
      return { staff: s, perDay, totalDays, totalEarned, totalAdv, balance: totalEarned - totalAdv };
    });
  }, [data, daysInMonth]);

  if (!data) return <EmptyState msg="Loading..." />;

  const runningBal: Record<string, number> = {};
  data.staff.forEach((s) => { runningBal[s.name] = 0; });

  return (
    <div className="space-y-4">
      <SectionHeader
        title="ATT. — Staff Haziri, Per Day Rate, Advance & Balance"
        note="Haziri daryft karein (0 = Absent, 0.5 = Half, 1 = Full). Advance likhein, balance apne aap banega. Staf kharcha Daily Hisab mein apne aap jata hai."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="w-36 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-blue-500"
              placeholder="Staff Naam"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              className="w-40 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-blue-500"
              placeholder="Monthly Salary (₹)"
              type="number"
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
            />
            <Btn variant="green" onClick={() => { month.addStaff(name, parseFloat(salary) || 15000); setName(''); setSalary(''); }}>
              <Plus size={14} /> Staff Jodein
            </Btn>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {staffStats.map((st) => (
          <div key={st.staff.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 shadow-sm">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-slate-900">{st.staff.name}</h4>
              <button
                className="rounded bg-red-100 px-2 py-0.5 text-[0.68rem] font-bold text-red-700 hover:bg-red-200"
                onClick={() => { if (window.confirm(`Staff "${st.staff.name}" ko hatana hai?`)) month.removeStaff(st.staff.id); }}
              >
                Remove
              </button>
            </div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[0.75rem] text-slate-600">
              Monthly: ₹
              <input
                type="number"
                className="w-24 rounded border border-slate-300 px-1.5 py-0.5 text-right text-[0.75rem] font-bold outline-none focus:border-blue-500"
                defaultValue={st.staff.monthly_salary}
                onBlur={(e) => month.updateStaffSalary(st.staff.id, parseFloat(e.target.value) || 0)}
              />
              | Per Day: <strong>₹{st.perDay.toFixed(2)}</strong>
            </div>
            <div className="text-[0.78rem] leading-relaxed text-slate-700">
              Haziri: <strong>{st.totalDays} din</strong> | Kamai: <strong>₹{fmt(st.totalEarned)}</strong> | Adv: <strong>₹{fmt(st.totalAdv)}</strong>
              <br />
              Net Balance: <strong className={st.balance >= 0 ? 'text-emerald-700' : 'text-red-700'}>₹ {fmt(st.balance)}</strong>
            </div>
          </div>
        ))}
      </div>

      <TableWrap>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <Th sticky>DATE</Th>
              {data.staff.map((s) => (
                <Th key={s.id} group="bk">{s.name}</Th>
              ))}
              <Th group="lagat">DAILY STAF EXP</Th>
            </tr>
          </thead>
          <tbody>
            {data.daily.map((d) => {
              let dailyExp = 0;
              return (
                <tr key={d.date} className="hover:bg-slate-50">
                  <Td sticky>{month.displayDate(d.date)}</Td>
                  {data.staff.map((s) => {
                    const rec = data.att.find((a) => a.staff_name === s.name && a.entry_date === d.date);
                    const present = Number(rec?.present) || 0;
                    const adv = Number(rec?.advance) || 0;
                    const perDay = (Number(s.monthly_salary) || 0) / daysInMonth;
                    const earned = present * perDay;
                    runningBal[s.name] = (runningBal[s.name] ?? 0) + earned - adv;
                    dailyExp += earned;
                    return (
                      <td key={s.id} className="border border-slate-200 px-1 py-1">
                        <div className="flex items-center justify-end gap-1">
                          <select
                            className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[0.72rem] font-bold outline-none focus:border-blue-500"
                            value={String(present)}
                            onChange={(e) => month.updateAtt(s.name, d.date, 'present', parseFloat(e.target.value) || 0)}
                          >
                            <option value="0">0</option>
                            <option value="1">1</option>
                            <option value="0.5">0.5</option>
                          </select>
                          <input
                            type="number"
                            inputMode="decimal"
                            className="w-14 rounded border border-transparent bg-transparent px-1 py-0.5 text-right text-[0.75rem] tabular-nums outline-none focus:border-blue-500 focus:bg-blue-50"
                            value={adv === 0 ? '' : adv}
                            placeholder="Adv"
                            onChange={(e) => {
                              const n = parseFloat(e.target.value);
                              month.updateAtt(s.name, d.date, 'advance', Number.isFinite(n) ? n : 0);
                            }}
                          />
                          <span className={`w-20 text-right text-[0.72rem] font-bold tabular-nums ${runningBal[s.name] >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                            {runningBal[s.name].toFixed(0)}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                  <Td tone="amber">{dailyExp.toFixed(2)}</Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableWrap>
    </div>
  );
}
