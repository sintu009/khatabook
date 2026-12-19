# Khatabook - Pakka Bill & Hisab App

A complete billing and accounting app for **Hotel Mai**, **Anil Fish Shop**, and **Canteen** businesses.

## Features

- 📊 **Daily Hisab** - Track daily sales, expenses, and profit/loss
- 📝 **Khata (Credit)** - Manage party-wise credit records with groups (Vishal, SSG, Other)
- 📋 **Pakka Bill** - Generate and send professional bills via WhatsApp
- 👥 **Staff Attendance** - Track staff presence, salary, and advances
- 💰 **Lala (Dues)** - Manage supplier dues (Dena) and market credit (Leni)
- 📄 **C Bill** - VCL/VPI company billing

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS + Figtree font
- **Backend**: Supabase (PostgreSQL)
- **Icons**: Lucide React

## Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env` file with your Supabase credentials:
   ```
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```
4. Run the migration SQL in your Supabase dashboard (see `supabase/migrations/`)
5. Start development server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run typecheck` - Run TypeScript type checking
- `npm run lint` - Run ESLint

## License

Private - All rights reserved
