import type { Business } from './supabase';

export type { Business };

export const MONTH_NAMES = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const BIZ_META: Record<
  Business,
  {
    label: string;
    shortLabel: string;
    icon: string;
    title: string;
    subtitle: string;
    theme: { bar: string; header: string; pill: string; ring: string };
  }
> = {
  hotel: {
    label: 'HOTEL MAI',
    shortLabel: 'Hotel Mai',
    icon: 'hotel',
    title: 'HOTEL MAI — Pakka Bill & Hotel Hisab App',
    subtitle: 'Serial Wise Bill (Sr. No, Card No, Naam, Payment & Kul Total) WhatsApp Par Bhejein',
    theme: {
      bar: 'bg-emerald-800',
      header: 'from-emerald-900 to-emerald-700',
      pill: 'bg-emerald-600 border-emerald-300 shadow-emerald-300/40',
      ring: 'text-emerald-600',
    },
  },
  fish: {
    label: 'ANIL FISH SHOP',
    shortLabel: 'Anil Fish',
    icon: 'fish',
    title: 'ANIL FISH SHOP — Pakka Bill & Hisab App',
    subtitle: 'Serial Wise Bill (Sr. No, Card No, Naam, Payment & Kul Total) WhatsApp Par Bhejein',
    theme: {
      bar: 'bg-sky-800',
      header: 'from-sky-900 to-sky-700',
      pill: 'bg-sky-600 border-sky-300 shadow-sky-300/40',
      ring: 'text-sky-600',
    },
  },
  canteen: {
    label: 'VISHAL CONTEEN',
    shortLabel: 'Canteen',
    icon: 'coffee',
    title: 'VISHAL CONTEEN — Pakka Bill & Canteen Hisab App',
    subtitle: 'Ph: +91 88378 52171 | SSG, Vishal & Other Bill (Bill No. 1 se Shuru)',
    theme: {
      bar: 'bg-amber-800',
      header: 'from-amber-900 to-amber-700',
      pill: 'bg-amber-600 border-amber-300 shadow-amber-300/40',
      ring: 'text-amber-600',
    },
  },
};

export const GROUP_LABELS: Record<string, string> = {
  vishal: 'Vishal Paper Mill',
  ssg: 'SSG Paper Mill',
  other: 'Other Banda',
  fish: 'Anil Fish Shop',
};

export interface DailyCol {
  key: string;
  label: string;
  group: 'sale' | 'calc' | 'bk' | 'exp' | 'lagat' | 'income';
}

export function getDailyCols(biz: Business): DailyCol[] {
  if (biz === 'fish') {
    return [
      { key: 'cash', label: 'CASH', group: 'sale' },
      { key: 'online', label: 'ONLINE', group: 'sale' },
      { key: 'credit', label: 'CREDIT', group: 'sale' },
      { key: 'totalSale', label: 'TOTAL', group: 'calc' },
      { key: 'bkDiya', label: 'BK DIYA', group: 'bk' },
      { key: 'bkLiya', label: 'BK LIYA', group: 'bk' },
      { key: 'fish', label: 'FISH', group: 'exp' },
      { key: 'meet', label: 'MEET', group: 'exp' },
      { key: 'mandi', label: 'MANDI', group: 'exp' },
      { key: 'rent', label: 'RENT', group: 'exp' },
      { key: 'khana', label: 'KHANA', group: 'exp' },
      { key: 'bijli', label: 'BIJLI', group: 'exp' },
      { key: 'staf', label: 'STAF', group: 'exp' },
      { key: 'totalLagat', label: 'TOTAL LAGAT', group: 'lagat' },
      { key: 'income', label: 'P/L', group: 'income' },
    ];
  }
  if (biz === 'canteen') {
    return [
      { key: 'cash', label: 'CASH SALE', group: 'sale' },
      { key: 'online', label: 'ONLINE SALE', group: 'sale' },
      { key: 'companyBill', label: 'COMPANY BILL', group: 'sale' },
      { key: 'credit', label: 'CREDIT', group: 'sale' },
      { key: 'samanBacha', label: 'SAMAN BACHA / STOK', group: 'sale' },
      { key: 'anilDiya', label: 'ANIL KO DIYA', group: 'sale' },
      { key: 'hotelDiya', label: 'HOTEL KO DIYA', group: 'sale' },
      { key: 'totalSale', label: 'TOTAL SALE', group: 'calc' },
      { key: 'bkDiya', label: 'BK DIYA', group: 'bk' },
      { key: 'bkLiya', label: 'BK LIYA', group: 'bk' },
      { key: 'rashan', label: 'RASHAN', group: 'exp' },
      { key: 'hotelAyaa', label: 'HOTEL SE AYAA', group: 'exp' },
      { key: 'doodhChai', label: 'DOODH / CHAI', group: 'exp' },
      { key: 'mandi', label: 'MANDI/MARKIT', group: 'exp' },
      { key: 'staf', label: 'STAF', group: 'exp' },
      { key: 'creditDena', label: 'CREDIT DENA', group: 'exp' },
      { key: 'totalLagat', label: 'TOTAL LAGAT', group: 'lagat' },
      { key: 'income', label: 'INCOME (P/L)', group: 'income' },
    ];
  }
  return [
    { key: 'cash', label: 'CASH SALE', group: 'sale' },
    { key: 'online', label: 'ONLINE SALE', group: 'sale' },
    { key: 'credit', label: 'CREDIT', group: 'sale' },
    { key: 'samanBacha', label: 'SAMAN BACHA', group: 'sale' },
    { key: 'cantinDiya', label: 'CANTIN KO DIYA', group: 'sale' },
    { key: 'totalSale', label: 'TOTAL SALE', group: 'calc' },
    { key: 'bkDiya', label: 'BK DIYA', group: 'bk' },
    { key: 'bkLiya', label: 'BK LIYA', group: 'bk' },
    { key: 'rashan', label: 'RASHAN', group: 'exp' },
    { key: 'cantinAyaa', label: 'CANTIN SE AYAA', group: 'exp' },
    { key: 'mandi', label: 'MANDI/MARKIT', group: 'exp' },
    { key: 'staf', label: 'STAF', group: 'exp' },
    { key: 'creditDena', label: 'CREDIT DENA', group: 'exp' },
    { key: 'rent', label: 'RENT', group: 'exp' },
    { key: 'bijli', label: 'BIJLI', group: 'exp' },
    { key: 'totalLagat', label: 'TOTAL LAGAT', group: 'lagat' },
    { key: 'income', label: 'INCOME (P/L)', group: 'income' },
  ];
}

export const DAILY_FORMULAS: Record<Business, string> = {
  fish: 'Total Sale = Cash + Online + Credit + BK Diya | Total Lagat = BK Liya + Fish + Meet + Mandi + Rent + Khana + Bijli + Staf | P/L = Total Sale − Total Lagat',
  canteen: 'Total Sale = Cash + Online + Company Bill (VCL+VPI) + Credit + Saman Bacha + Anil Ko Diya + Hotel Ko Diya | Total Lagat = BK Liya + Rashan + Hotel Se Ayaa + Doodh/Chai + Mandi + Staf + Credit Dena | Income = Total Sale − Total Lagat',
  hotel: 'Total Sale = Cash + Online + Credit + Saman Bacha + Cantin Ko Diya + BK Diya | Total Lagat = BK Liya + Rashan + Cantin Se Ayaa + Mandi + Staf + Credit Dena + Rent + Bijli | Income = Total Sale − Total Lagat',
};

export interface DailyCalc { totalSale: number; totalLagat: number; income: number }

export function calcDailyRow(
  row: Record<string, number>,
  biz: Business,
): DailyCalc {
  const n = (k: string) => Number(row[k]) || 0;
  if (biz === 'fish') {
    const totalSale = n('cash') + n('online') + n('credit') + n('bkDiya');
    const totalLagat = n('bkLiya') + n('fish') + n('meet') + n('mandi') + n('rent') + n('khana') + n('bijli') + n('staf');
    return { totalSale, totalLagat, income: totalSale - totalLagat };
  }
  if (biz === 'canteen') {
    const totalSale = n('cash') + n('online') + n('companyBill') + n('credit') + n('samanBacha') + n('anilDiya') + n('hotelDiya');
    const totalLagat = n('bkLiya') + n('rashan') + n('hotelAyaa') + n('doodhChai') + n('mandi') + n('staf') + n('creditDena');
    return { totalSale, totalLagat, income: totalSale - totalLagat };
  }
  const totalSale = n('cash') + n('online') + n('credit') + n('samanBacha') + n('cantinDiya') + n('bkDiya');
  const totalLagat = n('bkLiya') + n('rashan') + n('cantinAyaa') + n('mandi') + n('staf') + n('creditDena') + n('rent') + n('bijli');
  return { totalSale, totalLagat, income: totalSale - totalLagat };
}

export const HOTEL_KHATA_GROUPS: Record<'vishal' | 'ssg' | 'other', string[]> = {
  vishal: [
    'BK CREDIT', 'SURJIT 76', 'BIPIN RAM 39', 'RITA 20', 'PRITPAL',
    'BALVER JI', 'LALA 07', 'SANJAY SV', 'AKHILESH', 'ANITA 03',
    'RANI BT', 'GULAB', 'KALA DRIVER', 'SUNIL 37', 'RAHUL JANDU',
    'LUCKY JI', 'SUBHAN', 'SUNITA G', 'RAVI 30',
  ],
  ssg: [
    'SAJIDA 53', 'SATYAM', 'SANNI SSG', 'SANGITA 41', 'DIMPAL',
    'SANNI SV', 'SONU DRIVER', 'VIKASH DRIVER', 'VICKY 25', 'SOEB 90',
    'ASHA 54', 'ARJUN DRIVER', 'RAVI 30', 'MD VAHID',
  ],
  other: [
    'RAJU', 'TINKA', 'CHOTO', 'MITTO', 'SARITA CANTIN',
    'SPINDER DJ', 'HARINDER GOPAL', 'BHOLA TENT', 'MANTU', 'GAYTRY',
    'GOKHUL', 'JONI', 'SUMESH R', 'GURDHYAN KARIGHA', 'BK CASH',
  ],
};

export const FISH_KHATA_PARTIES = [
  'BK OFFICE', 'BK PERSNL', 'SUBHAN', 'SURJIT 76', 'PINTU 30',
  'SUNIL 37', 'SUBOD', 'JONI', 'RAHUL SHEETAL', 'VIKSH DRIVER',
  'ARJUN DRIVER', 'GOLO 62', 'CANTEEN', 'RAM DHYAN', 'ARJUN 56',
];

export const HOTEL_STAFF = [
  { name: 'RAM SRN', monthly: 17500 },
  { name: 'SANJAY', monthly: 17500 },
  { name: 'GAYTRY', monthly: 12000 },
];

export const FISH_STAFF = [
  { name: 'MANTU JI', monthly: 15000 },
  { name: 'LALA CHOTU', monthly: 15000 },
  { name: 'GURDHIAN', monthly: 15000 },
];

export const CANTEEN_STAFF = [
  { name: 'SARITA CANTIN', monthly: 12000 },
  { name: 'HELPER', monthly: 10000 },
];

export const HOTEL_LALA_DENA = [
  { name: 'GOPAL', prevBal: 0, added: 0, paid: 0 },
  { name: 'GURMANDI', prevBal: 0, added: 0, paid: 0 },
  { name: 'BIJLI', prevBal: 0, added: 0, paid: 0 },
  { name: 'RENT', prevBal: 0, added: 0, paid: 0 },
  { name: 'RAM SHARAN', prevBal: 0, added: 0, paid: 0 },
  { name: 'SUBOD', prevBal: 0, added: 0, paid: 0 },
  { name: 'GAYTRY', prevBal: 0, added: 0, paid: 0 },
  { name: 'SANDEEP', prevBal: 0, added: 0, paid: 0 },
  { name: 'ANIL KA DENA', prevBal: 0, added: 0, paid: 0 },
  { name: 'CANTEEN KA DENA', prevBal: 0, added: 0, paid: 0 },
  { name: 'MITHAI WALA', prevBal: 0, added: 0, paid: 0 },
  { name: 'GAS WALA', prevBal: 0, added: 0, paid: 0 },
  { name: 'MASALA WALA', prevBal: 0, added: 0, paid: 0 },
];

export const HOTEL_LALA_LENI = [
  { name: 'BK VIHAL', prevBal: 0, added: 0, paid: 0 },
  { name: 'TINKA', prevBal: 0, added: 0, paid: 0 },
];

export const FISH_LALA_DENA = [
  { name: 'FISH SUPPLIER' }, { name: 'MEET SUPPLIER' }, { name: 'MANDI' },
  { name: 'RENT' }, { name: 'KHANA' }, { name: 'BIJLI' },
].map((r) => ({ ...r, prevBal: 0, added: 0, paid: 0 }));

export const FISH_LALA_LENI: { name: string; prevBal: number; added: number; paid: number }[] = [];

export const CANTEEN_KHATA_GROUPS: Record<'vishal' | 'ssg' | 'other', string[]> = {
  vishal: HOTEL_KHATA_GROUPS.vishal,
  ssg: HOTEL_KHATA_GROUPS.ssg,
  other: [
    'HOTEL MAI', 'ANIL FISH', 'RAJU', 'TINKA', 'CHOTO',
    'MANTU', 'GAYTRY', 'GOKHUL', 'JONI', 'BK CASH',
  ],
};

export const CANTEEN_LALA_DENA = [
  { name: 'HOTEL MAI DENA' }, { name: 'RASHAN / KIRANA' }, { name: 'DOODH / CHAI PATTI' }, { name: 'GAS WALA' },
].map((r) => ({ ...r, prevBal: 0, added: 0, paid: 0 }));

export const CANTEEN_LALA_LENI = [
  { name: 'HOTEL MAI LENI' }, { name: 'BK VISHAL' },
].map((r) => ({ ...r, prevBal: 0, added: 0, paid: 0 }));

export function defaultStaff(biz: Business) {
  if (biz === 'fish') return FISH_STAFF;
  if (biz === 'canteen') return CANTEEN_STAFF;
  return HOTEL_STAFF;
}

export function defaultKhataGroups(biz: Business) {
  if (biz === 'canteen') return CANTEEN_KHATA_GROUPS;
  return HOTEL_KHATA_GROUPS;
}

export function defaultDena(biz: Business) {
  if (biz === 'fish') return FISH_LALA_DENA;
  if (biz === 'canteen') return CANTEEN_LALA_DENA;
  return HOTEL_LALA_DENA;
}

export function defaultLeni(biz: Business) {
  if (biz === 'fish') return FISH_LALA_LENI;
  if (biz === 'canteen') return CANTEEN_LALA_LENI;
  return HOTEL_LALA_LENI;
}

export function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

export function dateStr(day: number, month: number, year: number) {
  return `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`;
}

export function makeKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function prevKey(year: number, month: number) {
  let py = year;
  let pm = month - 1;
  if (pm < 1) { pm = 12; py -= 1; }
  return makeKey(py, pm);
}

export function fmt(n: number | undefined | null) {
  const num = Number(n) || 0;
  return num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function parseNum(v: string | number | null | undefined) {
  const n = parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : 0;
}
