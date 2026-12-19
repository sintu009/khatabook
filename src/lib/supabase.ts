import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Business = 'hotel' | 'fish' | 'canteen';

export interface MonthRow {
  id: string;
  business: Business;
  month_key: string;
  entry_date: string;
  data: Record<string, number>;
}

export interface KhataPartyRow {
  id: string;
  business: Business;
  month_key: string;
  grp: 'vishal' | 'ssg' | 'other' | 'fish';
  name: string;
}

export interface KhataEntryRow {
  id: string;
  business: Business;
  month_key: string;
  grp: string;
  party_name: string;
  entry_date: string;
  amount: number;
}

export interface StaffRow {
  id: string;
  business: Business;
  month_key: string;
  name: string;
  monthly_salary: number;
}

export interface AttendanceRow {
  id: string;
  business: Business;
  month_key: string;
  staff_name: string;
  entry_date: string;
  present: number;
  advance: number;
}

export interface LalaRow {
  id: string;
  business: Business;
  month_key: string;
  kind: 'dena' | 'leni';
  name: string;
  prev_bal: number;
  added: number;
  paid: number;
}

export interface CBillRow {
  id: string;
  business: Business;
  month_key: string;
  entry_date: string;
  vcl: number;
  vpi: number;
}

export interface MonthSettingsRow {
  id: string;
  business: Business;
  month_key: string;
  wa_contacts: Record<string, string>;
  party_cards: Record<string, string>;
}
