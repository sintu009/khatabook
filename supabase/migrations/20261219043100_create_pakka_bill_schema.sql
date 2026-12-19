/*
# Pakka Bill & Hisab App schema (Hotel Mai / Anil Fish Shop / Canteen)

1. Plain-English explanation
- This app keeps monthly account books for three businesses: hotel, fish shop, and canteen.
- Each business has independent monthly records: daily sale/expense rows, khata (credit)
  parties and their per-day credit entries, staff with attendance, "lala" rows
  (supplier dues "dena" and market credit "leni"), and daily VCL/VPI company bill entries.

2. New Tables
- `month_settings`: one row per business per month; stores saved WhatsApp numbers
  (`wa_contacts`) and saved card numbers (`party_cards`) as JSON.
- `daily_entries`: one row per day per business; `data` JSON holds the numeric fields
  (cash, online, credit, expenses...). Fields differ per business, so JSON is used.
- `khata_parties`: the party list for a month (group: vishal / ssg / other / fish).
- `khata_entries`: per-day credit amounts for each party (group + name + date).
- `staff_members`: staff list for a month with monthly salary.
- `attendance_records`: per-day attendance (present 0 / 0.5 / 1) and advance given.
- `lala_rows`: supplier/market ledger rows (kind: dena or leni) with prev balance,
  added amount and paid amount.
- `cbill_entries`: per-day VCL and VPI bill amounts.

3. Security changes
- Row Level Security enabled on every table.
- This is a single-tenant, no-sign-in app: the data is intentionally shared between the
  shop owners' devices, so policies allow `anon` + `authenticated` full CRUD on these
  app tables only (USING (true) / WITH CHECK (true) is intentional here).
- Explicit GRANTs for `anon` + `authenticated` (SELECT, INSERT, UPDATE, DELETE) so the
  browser can read and write through the Data API. No other schemas or tables touched.

4. Important notes
- Unique constraints exist on the natural keys (business + month + date/party/staff/kind)
  so the frontend can upsert safely.
- No destructive operations; no user_id columns because there is no sign-in.
*/

CREATE TABLE IF NOT EXISTS month_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business text NOT NULL CHECK (business IN ('hotel','fish','canteen')),
  month_key text NOT NULL,
  wa_contacts jsonb NOT NULL DEFAULT '{}'::jsonb,
  party_cards jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business, month_key)
);

CREATE TABLE IF NOT EXISTS daily_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business text NOT NULL CHECK (business IN ('hotel','fish','canteen')),
  month_key text NOT NULL,
  entry_date date NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business, month_key, entry_date)
);

CREATE TABLE IF NOT EXISTS khata_parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business text NOT NULL CHECK (business IN ('hotel','fish','canteen')),
  month_key text NOT NULL,
  grp text NOT NULL CHECK (grp IN ('vishal','ssg','other','fish')),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business, month_key, grp, name)
);

CREATE TABLE IF NOT EXISTS khata_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business text NOT NULL CHECK (business IN ('hotel','fish','canteen')),
  month_key text NOT NULL,
  grp text NOT NULL CHECK (grp IN ('vishal','ssg','other','fish')),
  party_name text NOT NULL,
  entry_date date NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business, month_key, grp, party_name, entry_date)
);

CREATE TABLE IF NOT EXISTS staff_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business text NOT NULL CHECK (business IN ('hotel','fish','canteen')),
  month_key text NOT NULL,
  name text NOT NULL,
  monthly_salary numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business, month_key, name)
);

CREATE TABLE IF NOT EXISTS attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business text NOT NULL CHECK (business IN ('hotel','fish','canteen')),
  month_key text NOT NULL,
  staff_name text NOT NULL,
  entry_date date NOT NULL,
  present numeric NOT NULL DEFAULT 0,
  advance numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business, month_key, staff_name, entry_date)
);

CREATE TABLE IF NOT EXISTS lala_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business text NOT NULL CHECK (business IN ('hotel','fish','canteen')),
  month_key text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('dena','leni')),
  name text NOT NULL,
  prev_bal numeric NOT NULL DEFAULT 0,
  added numeric NOT NULL DEFAULT 0,
  paid numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business, month_key, kind, name)
);

CREATE TABLE IF NOT EXISTS cbill_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business text NOT NULL CHECK (business IN ('hotel','fish','canteen')),
  month_key text NOT NULL,
  entry_date date NOT NULL,
  vcl numeric NOT NULL DEFAULT 0,
  vpi numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business, month_key, entry_date)
);

ALTER TABLE month_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE khata_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE khata_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE lala_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE cbill_entries ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON month_settings, daily_entries, khata_parties, khata_entries,
     staff_members, attendance_records, lala_rows, cbill_entries
  TO anon, authenticated;

-- Single-tenant, no-sign-in app: data is intentionally shared.
-- Full CRUD for anon + authenticated on the app tables only.
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'month_settings','daily_entries','khata_parties','khata_entries',
    'staff_members','attendance_records','lala_rows','cbill_entries'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Public read access" ON %I', t);
    EXECUTE format('CREATE POLICY "Public read access" ON %I FOR SELECT TO anon, authenticated USING (true)', t);
    EXECUTE format('DROP POLICY IF EXISTS "Public insert access" ON %I', t);
    EXECUTE format('CREATE POLICY "Public insert access" ON %I FOR INSERT TO anon, authenticated WITH CHECK (true)', t);
    EXECUTE format('DROP POLICY IF EXISTS "Public update access" ON %I', t);
    EXECUTE format('CREATE POLICY "Public update access" ON %I FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true)', t);
    EXECUTE format('DROP POLICY IF EXISTS "Public delete access" ON %I', t);
    EXECUTE format('CREATE POLICY "Public delete access" ON %I FOR DELETE TO anon, authenticated USING (true)', t);
  END LOOP;
END $$;
