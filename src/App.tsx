/**
 * Salaba Treasury & Payments Tracker
 * Single-file React 19 + TypeScript + Tailwind CSS v4 + Supabase + Lucide application.
 *
 * Environment variables (Vite):
 *   VITE_SUPABASE_URL
 *   VITE_SUPABASE_ANON_KEY
 *
 * Security note: all access control is ultimately enforced by Supabase RLS.
 * The role checks in this file only shape the UI (hide / disable write actions).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { createClient } from '@supabase/supabase-js';
import type { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  Banknote,
  Building2,
  Calculator,
  CalendarClock,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  ChevronDown,
  CircleDollarSign,
  Filter,
  Landmark,
  Lightbulb,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  Shield,
  Sparkles,
  Tags,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Supabase client                                                     */
/* ------------------------------------------------------------------ */

const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env;
const SUPABASE_URL = env.VITE_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY ?? '';
const IS_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// Placeholder values keep createClient from throwing when env vars are missing;
// the app shows a configuration screen in that case and never calls the API.
const supabase = createClient(
  SUPABASE_URL || 'http://localhost:54321',
  SUPABASE_ANON_KEY || 'missing-anon-key',
);

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type Role = 'Admin' | 'Finance' | 'Viewer';
type PayableStatus = 'Unpaid' | 'Partial' | 'Paid';
type RecurringInterval = 'Monthly' | 'Quarterly' | 'Yearly';
type Currency = 'SAR' | 'USD' | 'EUR' | 'AED';
type Row = Record<string, unknown>;

interface Company {
  id: string;
  name: string;
  code: string;
}

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  company_id: string | null;
}

interface NamedItem {
  id: string;
  company_id: string;
  name: string;
}

interface Payable {
  id: string;
  company_id: string;
  payee_id: string | null;
  category_id: string | null;
  due_date: string;
  total_amount: number;
  paid_amount: number;
  currency: Currency;
  description: string;
  status: PayableStatus;
  is_recurring: boolean;
  recurring_interval: RecurringInterval | null;
  created_by: string | null;
  drawdown_id: string | null;
  is_bank_repayment: boolean;
}

interface Facility {
  id: string;
  company_id: string;
  lender_name: string;
  total_limit: number;
  admin_fee_rate: number;
  currency: Currency;
}

interface Drawdown {
  id: string;
  company_id: string;
  facility_id: string;
  grant_date: string;
  principal_amount: number;
  repayment_date: string;
  repayment_amount: number;
  is_repaid: boolean;
  repaid_amount: number;
  profit_rate: number | null;
  duration_days: number | null;
  notes: string;
  created_by: string | null;
}

type Notify = (message: string, kind?: 'success' | 'error') => void;

/* ------------------------------------------------------------------ */
/* Constants & helpers                                                 */
/* ------------------------------------------------------------------ */

const ROLES: Role[] = ['Admin', 'Finance', 'Viewer'];
const CURRENCIES: Currency[] = ['SAR', 'USD', 'EUR', 'AED'];
const INTERVALS: RecurringInterval[] = ['Monthly', 'Quarterly', 'Yearly'];
const INTERVAL_MONTHS: Record<RecurringInterval, number> = { Monthly: 1, Quarterly: 3, Yearly: 12 };

/**
 * Conversion rates to SAR used ONLY for the consolidated KPI bar.
 * USD and AED are pegged; EUR is an indicative rate — adjust as needed.
 */
const FX_TO_SAR: Record<Currency, number> = { SAR: 1, USD: 3.75, AED: 1.0211, EUR: 4.1 };

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const strOrNull = (v: unknown): string | null => (v === null || v === undefined || v === '' ? null : String(v));
const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const asCurrency = (v: unknown): Currency => {
  const c = str(v).toUpperCase();
  return (CURRENCIES as string[]).includes(c) ? (c as Currency) : 'SAR';
};
const asRole = (v: unknown): Role => {
  const r = str(v);
  return (ROLES as string[]).includes(r) ? (r as Role) : 'Viewer';
};
const asInterval = (v: unknown): RecurringInterval | null => {
  const i = str(v);
  return (INTERVALS as string[]).includes(i) ? (i as RecurringInterval) : null;
};
const asStatus = (v: unknown): PayableStatus => {
  const s = str(v);
  return s === 'Paid' || s === 'Partial' ? s : 'Unpaid';
};

const toSAR = (amount: number, currency: Currency): number => amount * (FX_TO_SAR[currency] ?? 1);

const moneyFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtMoney = (amount: number, currency?: string): string =>
  `${moneyFmt.format(amount)}${currency ? ` ${currency}` : ''}`;

const round2 = (n: number): number => Math.round(n * 100) / 100;

const pad2 = (n: number): string => String(n).padStart(2, '0');
const toISODate = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const todayISO = (): string => toISODate(new Date());
const parseISODate = (s: string): Date => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y || 1970, (m || 1) - 1, d || 1);
};
const daysBetween = (from: string, to: string): number =>
  Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000);
const addDays = (iso: string, days: number): string => {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
};
const addMonths = (iso: string, months: number): string => {
  const d = parseISODate(iso);
  const day = d.getDate();
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return toISODate(target);
};
const fmtDate = (iso: string): string => {
  if (!iso) return '—';
  return parseISODate(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const computeStatus = (total: number, paid: number): PayableStatus => {
  if (paid >= total - 0.005) return 'Paid';
  if (paid > 0) return 'Partial';
  return 'Unpaid';
};

const errorMessage = (e: unknown): string => {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message);
  return String(e);
};

/* Row mappers (normalise ids to strings and numerics to numbers) */
const mapCompany = (r: Row): Company => ({ id: str(r.id), name: str(r.name), code: str(r.code) });
const mapProfile = (r: Row): Profile => ({
  id: str(r.id),
  email: str(r.email),
  full_name: str(r.full_name),
  role: asRole(r.role),
  company_id: strOrNull(r.company_id),
});
const mapNamed = (r: Row): NamedItem => ({ id: str(r.id), company_id: str(r.company_id), name: str(r.name) });
const mapPayable = (r: Row): Payable => ({
  id: str(r.id),
  company_id: str(r.company_id),
  payee_id: strOrNull(r.payee_id),
  category_id: strOrNull(r.category_id),
  due_date: str(r.due_date).slice(0, 10),
  total_amount: num(r.total_amount),
  paid_amount: num(r.paid_amount),
  currency: asCurrency(r.currency),
  description: str(r.description),
  status: asStatus(r.status),
  is_recurring: Boolean(r.is_recurring),
  recurring_interval: asInterval(r.recurring_interval),
  created_by: strOrNull(r.created_by),
  drawdown_id: strOrNull(r.drawdown_id),
  is_bank_repayment: Boolean(r.is_bank_repayment) || r.drawdown_id != null,
});
const mapFacility = (r: Row): Facility => ({
  id: str(r.id),
  company_id: str(r.company_id),
  lender_name: str(r.lender_name),
  total_limit: num(r.total_limit),
  admin_fee_rate: num(r.admin_fee_rate),
  currency: asCurrency(r.currency),
});
const mapDrawdown = (r: Row): Drawdown => ({
  id: str(r.id),
  company_id: str(r.company_id),
  facility_id: str(r.facility_id),
  grant_date: str(r.grant_date).slice(0, 10),
  principal_amount: num(r.principal_amount),
  repayment_date: str(r.repayment_date).slice(0, 10),
  repayment_amount: num(r.repayment_amount),
  is_repaid: Boolean(r.is_repaid),
  repaid_amount: num(r.repaid_amount),
  profit_rate: r.profit_rate === null || r.profit_rate === undefined || r.profit_rate === '' ? null : num(r.profit_rate),
  duration_days: r.duration_days === null || r.duration_days === undefined || r.duration_days === '' ? null : num(r.duration_days),
  notes: str(r.notes),
  created_by: strOrNull(r.created_by),
});

/* ------------------------------------------------------------------ */
/* Treasury domain helpers                                             */
/* ------------------------------------------------------------------ */

/** Outstanding balance of a drawdown (repayment value minus deductions so far). */
const drawdownRemaining = (d: Drawdown): number =>
  d.is_repaid ? 0 : round2(Math.max(0, d.repayment_amount - d.repaid_amount));

/**
 * Principal still utilized by a drawdown. Principal is released proportionally
 * as repaid_amount grows: utilized = principal × (1 − repaid / repayment).
 */
const drawdownUtilized = (d: Drawdown): number => {
  if (d.is_repaid) return 0;
  if (d.repayment_amount <= 0) return d.principal_amount;
  const ratio = Math.min(1, Math.max(0, d.repaid_amount / d.repayment_amount));
  return round2(d.principal_amount * (1 - ratio));
};

/** Effective annualised profit rate (360-day basis) implied by a drawdown. */
const impliedRate = (principal: number, repayment: number, days: number): number | null =>
  principal > 0 && days > 0 ? Math.round(((repayment - principal) / principal) * (360 / days) * 100 * 10000) / 10000 : null;

/** Returns the id of a payee with this name in the company, creating it if needed. */
async function ensurePayeeId(companyId: string, name: string, known: NamedItem[]): Promise<string> {
  const trimmed = name.trim() || 'Bank';
  const local = known.find((p) => p.name.trim().toLowerCase() === trimmed.toLowerCase());
  if (local) return local.id;
  const { data: found, error: findErr } = await supabase
    .from('payees')
    .select('id')
    .eq('company_id', companyId)
    .ilike('name', trimmed)
    .limit(1);
  if (findErr) throw findErr;
  if (found && found.length > 0) return str((found[0] as Row).id);
  const { data, error } = await supabase.from('payees').insert({ company_id: companyId, name: trimmed }).select('id').single();
  if (error) throw error;
  return str((data as Row).id);
}

/** Inserts the unified-schedule payable that mirrors a facility drawdown's repayment. */
async function insertBankRepaymentPayable(
  d: Drawdown,
  facility: Facility,
  payees: NamedItem[],
  userId: string,
): Promise<void> {
  const payeeId = await ensurePayeeId(d.company_id, facility.lender_name, payees);
  const paid = round2(Math.min(d.repayment_amount, d.is_repaid ? d.repayment_amount : d.repaid_amount));
  const { error } = await supabase.from('payables').insert({
    company_id: d.company_id,
    payee_id: payeeId,
    category_id: null,
    due_date: d.repayment_date,
    total_amount: d.repayment_amount,
    paid_amount: paid,
    currency: facility.currency,
    description: `Facility repayment — ${facility.lender_name} (drawdown of ${fmtDate(d.grant_date)}, principal ${fmtMoney(
      d.principal_amount,
      facility.currency,
    )})`,
    status: computeStatus(d.repayment_amount, paid),
    is_recurring: false,
    recurring_interval: null,
    created_by: userId,
    drawdown_id: d.id,
    is_bank_repayment: true,
  });
  if (error) throw error;
}

/* ------------------------------------------------------------------ */
/* Shared UI primitives                                                */
/* ------------------------------------------------------------------ */

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 shadow-sm sm:py-2 sm:text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:bg-slate-100';
const labelCls = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:py-2 disabled:cursor-not-allowed disabled:opacity-50';
const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm sm:py-2 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';
const btnDangerGhost =
  'inline-flex items-center justify-center rounded-md p-2 text-slate-400 transition hover:bg-red-50 sm:p-1.5 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40';

function Modal({
  title,
  icon,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 backdrop-blur-sm sm:p-4"
      onMouseDown={onClose}
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col ${wide ? 'max-w-4xl' : 'max-w-md'} rounded-2xl bg-white shadow-2xl`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-4">
          <h3 className="flex min-w-0 items-center gap-2 text-base font-semibold text-slate-800">
            {icon}
            {title}
          </h3>
          <button type="button" onClick={onClose} className="shrink-0 rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 sm:p-1" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">{children}</div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: PayableStatus }) {
  const styles: Record<PayableStatus, string> = {
    Paid: 'bg-emerald-100 text-emerald-700 ring-emerald-600/20',
    Partial: 'bg-sky-100 text-sky-700 ring-sky-600/20',
    Unpaid: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}>
      {status}
    </span>
  );
}

function CountdownBadge({ dueDate, status }: { dueDate: string; status: PayableStatus }) {
  if (status === 'Paid') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">
        <Check className="h-3 w-3" /> Settled
      </span>
    );
  }
  const days = daysBetween(todayISO(), dueDate);
  let cls = 'bg-emerald-100 text-emerald-700 ring-emerald-600/20';
  let text = `${days} days left`;
  if (days < 0) {
    cls = 'bg-red-100 text-red-700 ring-red-600/20';
    text = `Overdue ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`;
  } else if (days === 0) {
    cls = 'bg-orange-100 text-orange-700 ring-orange-600/20';
    text = 'Due Today';
  } else if (days <= 7) {
    cls = 'bg-amber-100 text-amber-700 ring-amber-600/20';
    text = `${days} day${days === 1 ? '' : 's'} left`;
  }
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}>
      {days < 0 ? <AlertTriangle className="h-3 w-3" /> : <CalendarClock className="h-3 w-3" />}
      {text}
    </span>
  );
}

function TypeBadge({ bank }: { bank: boolean }) {
  return bank ? (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
      <Landmark className="h-3 w-3" /> Bank Financing
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-500/20">
      <Wallet className="h-3 w-3" /> Operational Payable
    </span>
  );
}

function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-sm text-slate-400">
        {text}
      </td>
    </tr>
  );
}

function Footer() {
  return (
    <footer className="mt-10 border-t border-slate-200 py-6 text-center text-xs text-slate-500">
      Salaba Treasury &amp; Payments Tracker · Developed by Ahmed Khalifa
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Root component                                                      */
/* ------------------------------------------------------------------ */

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (!IS_CONFIGURED) {
      setAuthReady(true);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (!IS_CONFIGURED) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow">
          <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-red-500" />
          <h1 className="mb-2 text-lg font-semibold text-slate-800">Configuration missing</h1>
          <p className="text-sm text-slate-600">
            Set <code className="rounded bg-slate-100 px-1">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-slate-100 px-1">VITE_SUPABASE_ANON_KEY</code> in your environment, then redeploy.
          </p>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!session) return <AuthScreen />;
  return <ProfileGate session={session} />;
}

/* ------------------------------------------------------------------ */
/* Authentication                                                      */
/* ------------------------------------------------------------------ */

function AuthScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) throw err;
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } },
        });
        if (err) throw err;
        if (!data.session) {
          setInfo('Account created. Please check your email to confirm your address, then sign in.');
          setMode('signin');
        }
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900">
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Landmark className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-800">Salaba Treasury &amp; Payments Tracker</h1>
            <p className="mt-1 text-sm text-slate-500">{mode === 'signin' ? 'Sign in to your account' : 'Create a new account'}</p>
          </div>

          <div className="mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-medium">
            <button
              type="button"
              onClick={() => setMode('signin')}
              className={`rounded-md py-1.5 transition ${mode === 'signin' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`rounded-md py-1.5 transition ${mode === 'signup' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className={labelCls}>Full Name</label>
                <input className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
            )}
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </div>
            <div>
              <label className={labelCls}>Password</label>
              <input
                type="password"
                className={inputCls}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              />
            </div>

            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            {info && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</p>}

            <button type="submit" className={`${btnPrimary} w-full`} disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'signin' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
      <p className="pb-6 text-center text-xs text-slate-400">Developed by Ahmed Khalifa</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Profile loading                                                     */
/* ------------------------------------------------------------------ */

function ProfileGate({ session }: { session: Session }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    const user = session.user;
    const { data, error: err } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    if (data) {
      setProfile(mapProfile(data as Row));
      setLoading(false);
      return;
    }
    // No profile yet (no DB trigger): try to create a default read-only profile.
    const meta = (user.user_metadata ?? {}) as Row;
    const fallback = { id: user.id, email: user.email ?? '', full_name: str(meta.full_name), role: 'Viewer' as Role };
    const { data: created, error: insErr } = await supabase.from('profiles').insert(fallback).select('*').maybeSingle();
    if (insErr || !created) {
      setError(
        insErr
          ? `Your profile could not be created automatically (${insErr.message}). Please ask an administrator.`
          : 'Your profile was not found. Please ask an administrator.',
      );
    } else {
      setProfile(mapProfile(created as Row));
    }
    setLoading(false);
  }, [session.user]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-6 text-center shadow">
          <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
          <p className="mb-4 text-sm text-slate-700">{error || 'Profile unavailable.'}</p>
          <div className="flex justify-center gap-2">
            <button type="button" className={btnSecondary} onClick={() => void loadProfile()}>
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
            <button type="button" className={btnSecondary} onClick={() => void supabase.auth.signOut()}>
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return <Dashboard session={session} profile={profile} reloadProfile={loadProfile} />;
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

function Dashboard({
  session,
  profile,
  reloadProfile,
}: {
  session: Session;
  profile: Profile;
  reloadProfile: () => Promise<void>;
}) {
  const isAdmin = profile.role === 'Admin';
  const canWrite = profile.role === 'Admin' || profile.role === 'Finance';
  const userId = session.user.id;

  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(profile.company_id);
  const [tab, setTab] = useState<'payables' | 'facilities'>('payables');
  const [showAdmin, setShowAdmin] = useState(false);

  const [payees, setPayees] = useState<NamedItem[]>([]);
  const [categories, setCategories] = useState<NamedItem[]>([]);
  const [payables, setPayables] = useState<Payable[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [drawdowns, setDrawdowns] = useState<Drawdown[]>([]);
  const [loading, setLoading] = useState(false);

  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'error' } | null>(null);
  const notify: Notify = useCallback((message, kind = 'success') => setToast({ message, kind }), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  /* Companies */
  const loadCompanies = useCallback(async () => {
    let query = supabase.from('companies').select('*').order('name');
    if (!isAdmin) {
      if (!profile.company_id) {
        setCompanies([]);
        return;
      }
      query = query.eq('id', profile.company_id);
    }
    const { data, error } = await query;
    if (error) {
      notify(`Failed to load companies: ${error.message}`, 'error');
      return;
    }
    setCompanies(((data ?? []) as Row[]).map(mapCompany));
  }, [isAdmin, profile.company_id, notify]);

  useEffect(() => {
    void loadCompanies();
  }, [loadCompanies]);

  // Keep the selected company valid.
  useEffect(() => {
    if (!isAdmin) {
      setCompanyId(profile.company_id);
      return;
    }
    if (companies.length === 0) return;
    setCompanyId((current) => (current && companies.some((c) => c.id === current) ? current : companies[0].id));
  }, [companies, isAdmin, profile.company_id]);

  /* Company data */
  const loadData = useCallback(async () => {
    if (!companyId) {
      setPayees([]);
      setCategories([]);
      setPayables([]);
      setFacilities([]);
      setDrawdowns([]);
      return;
    }
    setLoading(true);
    const [pe, ca, pa, fa, dd] = await Promise.all([
      supabase.from('payees').select('*').eq('company_id', companyId).order('name'),
      supabase.from('payment_categories').select('*').eq('company_id', companyId).order('name'),
      supabase.from('payables').select('*').eq('company_id', companyId).order('due_date', { ascending: true }),
      supabase.from('credit_facilities').select('*').eq('company_id', companyId).order('lender_name'),
      supabase.from('facility_drawdowns').select('*').eq('company_id', companyId).order('grant_date', { ascending: true }),
    ]);
    const firstError = [pe.error, ca.error, pa.error, fa.error, dd.error].find((e) => e);
    if (firstError) notify(`Failed to load data: ${firstError.message}`, 'error');
    setPayees(((pe.data ?? []) as Row[]).map(mapNamed));
    setCategories(((ca.data ?? []) as Row[]).map(mapNamed));
    setPayables(((pa.data ?? []) as Row[]).map(mapPayable));
    setFacilities(((fa.data ?? []) as Row[]).map(mapFacility));
    setDrawdowns(((dd.data ?? []) as Row[]).map(mapDrawdown));
    setLoading(false);
  }, [companyId, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  /* KPI calculations (consolidated in SAR equivalent) */
  const utilizedByFacility = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drawdowns) {
      const used = drawdownUtilized(d);
      if (used > 0) map.set(d.facility_id, (map.get(d.facility_id) ?? 0) + used);
    }
    return map;
  }, [drawdowns]);

  const kpis = useMemo(() => {
    const availableCredit = facilities.reduce((sum, f) => {
      const available = Math.max(0, f.total_limit - (utilizedByFacility.get(f.id) ?? 0));
      return sum + toSAR(available, f.currency);
    }, 0);
    const horizon = addDays(todayISO(), 30);
    const due = payables.filter((p) => p.status !== 'Paid' && p.due_date <= horizon);
    const upcoming = due.reduce((sum, p) => sum + toSAR(Math.max(0, p.total_amount - p.paid_amount), p.currency), 0);
    const overdueCount = due.filter((p) => p.due_date < todayISO()).length;
    return { availableCredit, upcoming, coverage: availableCredit - upcoming, dueCount: due.length, overdueCount };
  }, [facilities, payables, utilizedByFacility]);

  const payeeNameMap = useMemo(() => new Map(payees.map((p) => [p.id, p.name])), [payees]);
  const currentCompany = companies.find((c) => c.id === companyId) ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Landmark className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold leading-tight text-slate-800 sm:text-base">Salaba Treasury &amp; Payments Tracker</h1>
              <p className="truncate text-xs text-slate-500">{currentCompany ? currentCompany.name : 'No company selected'}</p>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Building2 className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                className={`${inputCls} appearance-none pl-8 pr-8`}
                value={companyId ?? ''}
                onChange={(e) => setCompanyId(e.target.value || null)}
                disabled={!isAdmin}
                title={isAdmin ? 'Switch company' : 'Your assigned company'}
              >
                {companies.length === 0 && <option value="">No company</option>}
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.code ? ` (${c.code})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>

            <button type="button" className={btnSecondary} onClick={() => void loadData()} title="Refresh">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {isAdmin && (
              <button type="button" className={btnSecondary} onClick={() => setShowAdmin(true)}>
                <Shield className="h-4 w-4" /> Admin
              </button>
            )}

            <div className="hidden text-right sm:block">
              <p className="max-w-[180px] truncate text-sm font-medium leading-tight">{profile.full_name || profile.email}</p>
              <p className="text-xs text-slate-500">{profile.role}</p>
            </div>
            <button type="button" className={btnSecondary} onClick={() => void supabase.auth.signOut()} title="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="w-full flex-1 px-4 py-4 sm:px-6 sm:py-6">
        {!companyId ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-800">
            {isAdmin
              ? 'No companies exist yet. Open the Admin panel to create the first company.'
              : 'Your account is not assigned to a company yet. Please contact an administrator.'}
          </div>
        ) : (
          <>
            {!canWrite && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-800">
                <Shield className="h-4 w-4" /> Read-only access (Viewer role).
              </div>
            )}

            <KpiBar {...kpis} />

            <InsightsPanel
              payables={payables}
              facilities={facilities}
              drawdowns={drawdowns}
              utilizedByFacility={utilizedByFacility}
              availableCreditSAR={kpis.availableCredit}
              payeeName={payeeNameMap}
            />

            <div className="-mx-4 mb-4 mt-6 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-slate-200 px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
              <TabButton active={tab === 'payables'} onClick={() => setTab('payables')} icon={<Wallet className="h-4 w-4" />}>
                All Payments &amp; Bank Repayments
              </TabButton>
              <TabButton active={tab === 'facilities'} onClick={() => setTab('facilities')} icon={<Landmark className="h-4 w-4" />}>
                Credit Facilities &amp; Drawdowns
              </TabButton>
            </div>

            {tab === 'payables' ? (
              <PayablesTab
                companyId={companyId}
                userId={userId}
                canWrite={canWrite}
                payees={payees}
                categories={categories}
                payables={payables}
                facilities={facilities}
                drawdowns={drawdowns}
                reload={loadData}
                notify={notify}
              />
            ) : (
              <FacilitiesTab
                companyId={companyId}
                userId={userId}
                canWrite={canWrite}
                facilities={facilities}
                drawdowns={drawdowns}
                payables={payables}
                payees={payees}
                utilizedByFacility={utilizedByFacility}
                reload={loadData}
                notify={notify}
              />
            )}
          </>
        )}
      </main>

      <Footer />

      {showAdmin && isAdmin && (
        <AdminPanel
          companies={companies}
          currentUserId={userId}
          onClose={() => setShowAdmin(false)}
          onCompaniesChanged={loadCompanies}
          onProfilesChanged={reloadProfile}
          notify={notify}
        />
      )}

      {toast && (
        <div
          className={`fixed bottom-4 left-4 right-4 z-[60] flex items-start gap-2 sm:bottom-5 sm:left-auto sm:right-5 sm:max-w-sm rounded-xl px-4 py-3 text-sm text-white shadow-xl ${
            toast.kind === 'error' ? 'bg-red-600' : 'bg-emerald-600'
          }`}
        >
          {toast.kind === 'error' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span className="flex-1">{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} className="opacity-80 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`-mb-px inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm sm:py-2.5 font-semibold transition ${
        active ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-700'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* KPI bar                                                             */
/* ------------------------------------------------------------------ */

function KpiBar({
  availableCredit,
  upcoming,
  coverage,
  dueCount,
  overdueCount,
}: {
  availableCredit: number;
  upcoming: number;
  coverage: number;
  dueCount: number;
  overdueCount: number;
}) {
  const surplus = coverage >= 0;
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Available Credit Facilities</p>
          <Landmark className="h-5 w-5 text-emerald-600" />
        </div>
        <p className="mt-2 break-words text-xl font-bold sm:text-2xl text-slate-800">{fmtMoney(availableCredit, 'SAR')}</p>
        <p className="mt-1 text-xs text-slate-500">Across all lenders (SAR equivalent)</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payables Due ≤ 30 Days</p>
          <CalendarClock className="h-5 w-5 text-amber-500" />
        </div>
        <p className="mt-2 break-words text-xl font-bold sm:text-2xl text-slate-800">{fmtMoney(upcoming, 'SAR')}</p>
        <p className="mt-1 text-xs text-slate-500">
          {dueCount} item{dueCount === 1 ? '' : 's'} outstanding
          {overdueCount > 0 && <span className="font-semibold text-red-600"> · {overdueCount} overdue</span>}
        </p>
      </div>

      <div
        className={`rounded-2xl border p-5 shadow-sm ${
          surplus ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'
        }`}
      >
        <div className="flex items-center justify-between">
          <p className={`text-xs font-semibold uppercase tracking-wide ${surplus ? 'text-emerald-700' : 'text-red-700'}`}>
            30-Day Liquidity Coverage
          </p>
          {surplus ? <TrendingUp className="h-5 w-5 text-emerald-600" /> : <TrendingDown className="h-5 w-5 text-red-600" />}
        </div>
        <p className={`mt-2 break-words text-xl font-bold sm:text-2xl ${surplus ? 'text-emerald-700' : 'text-red-700'}`}>
          {surplus ? '+' : '−'}
          {fmtMoney(Math.abs(coverage), 'SAR')}
        </p>
        <p className={`mt-1 text-xs font-semibold ${surplus ? 'text-emerald-700' : 'text-red-700'}`}>
          {surplus ? 'Surplus — obligations covered' : 'Shortfall — obligations exceed available credit'}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* AI Treasury Insights (collapsible)                                  */
/* ------------------------------------------------------------------ */

type InsightSeverity = 'critical' | 'warning' | 'info' | 'success';

interface Insight {
  key: string;
  category: string;
  severity: InsightSeverity;
  title: string;
  detail: string;
  items: string[];
}

const SEVERITY_STYLES: Record<InsightSeverity, { box: string; icon: string; chip: string; dot: string }> = {
  critical: { box: 'border-red-200 bg-red-50', icon: 'text-red-600', chip: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
  warning: { box: 'border-amber-200 bg-amber-50', icon: 'text-amber-600', chip: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  info: { box: 'border-sky-200 bg-sky-50', icon: 'text-sky-600', chip: 'bg-sky-100 text-sky-700', dot: 'bg-sky-500' },
  success: { box: 'border-emerald-200 bg-emerald-50', icon: 'text-emerald-600', chip: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
};

function buildInsights({
  payables,
  facilities,
  drawdowns,
  utilizedByFacility,
  availableCreditSAR,
  payeeName,
}: {
  payables: Payable[];
  facilities: Facility[];
  drawdowns: Drawdown[];
  utilizedByFacility: Map<string, number>;
  availableCreditSAR: number;
  payeeName: Map<string, string>;
}): Insight[] {
  const insights: Insight[] = [];
  const today = todayISO();
  const horizon = addDays(today, 30);
  const sar = (n: number) => fmtMoney(n, 'SAR');
  const open = payables.filter((p) => p.status !== 'Paid' && p.total_amount - p.paid_amount > 0.005);
  const outstandingSAR = (p: Payable) => toSAR(Math.max(0, p.total_amount - p.paid_amount), p.currency);
  const label = (p: Payable) => payeeName.get(p.payee_id ?? '') ?? (p.is_bank_repayment ? 'Bank repayment' : 'Payable');

  /* 1. Overdue alerts */
  const overdue = open.filter((p) => p.due_date < today).sort((a, b) => (a.due_date < b.due_date ? -1 : 1));
  if (overdue.length > 0) {
    const total = overdue.reduce((s, p) => s + outstandingSAR(p), 0);
    insights.push({
      key: 'overdue',
      category: 'Overdue Alert',
      severity: 'critical',
      title: `${overdue.length} overdue item${overdue.length === 1 ? '' : 's'} totalling ${sar(total)}`,
      detail: 'Settle or reschedule these first — they already count against your 30-day liquidity.',
      items: overdue.slice(0, 5).map(
        (p) =>
          `${label(p)} — ${fmtMoney(p.total_amount - p.paid_amount, p.currency)} due ${fmtDate(p.due_date)} (${daysBetween(p.due_date, today)} days overdue)${
            p.is_bank_repayment ? ' · Bank Financing' : ''
          }`,
      ),
    });
  } else {
    insights.push({
      key: 'overdue',
      category: 'Overdue Alert',
      severity: 'success',
      title: 'No overdue obligations',
      detail: 'All payables and bank repayments are current.',
      items: [],
    });
  }

  /* 2. Cash crunch — dates in the next 30 days where cumulative outflows exceed available credit */
  const upcoming = open.filter((p) => p.due_date <= horizon);
  const byDate = new Map<string, number>();
  for (const p of upcoming) {
    const bucket = p.due_date < today ? today : p.due_date;
    byDate.set(bucket, (byDate.get(bucket) ?? 0) + outstandingSAR(p));
  }
  const dates = [...byDate.keys()].sort();
  let cumulative = 0;
  const breaches: { date: string; cumulative: number; gap: number }[] = [];
  for (const d of dates) {
    cumulative += byDate.get(d) ?? 0;
    if (cumulative > availableCreditSAR + 0.005) breaches.push({ date: d, cumulative, gap: cumulative - availableCreditSAR });
  }
  if (breaches.length > 0) {
    const first = breaches[0];
    insights.push({
      key: 'crunch',
      category: 'Cash Crunch',
      severity: 'critical',
      title: `Cash crunch from ${fmtDate(first.date)} — shortfall of ${sar(first.gap)}`,
      detail: `Cumulative outflows exceed available credit (${sar(availableCreditSAR)}) on ${breaches.length} date${
        breaches.length === 1 ? '' : 's'
      } in the next 30 days. Arrange funding or defer payments before the first date.`,
      items: breaches
        .slice(0, 6)
        .map((b) => `${fmtDate(b.date)} — cumulative outflow ${sar(b.cumulative)} · gap ${sar(b.gap)}`),
    });
  } else if (dates.length > 0) {
    insights.push({
      key: 'crunch',
      category: 'Cash Crunch',
      severity: 'success',
      title: 'Available credit covers every outflow in the next 30 days',
      detail: `Peak cumulative outflow ${sar(cumulative)} vs available credit ${sar(availableCreditSAR)} — headroom ${sar(
        availableCreditSAR - cumulative,
      )}.`,
      items: [],
    });
  } else {
    insights.push({
      key: 'crunch',
      category: 'Cash Crunch',
      severity: 'info',
      title: 'No outflows scheduled in the next 30 days',
      detail: 'Nothing is due before ' + fmtDate(horizon) + '.',
      items: [],
    });
  }

  /* 3. Facility optimisation — cheapest facility with the most headroom */
  const rated = facilities
    .map((f) => {
      const available = Math.max(0, f.total_limit - (utilizedByFacility.get(f.id) ?? 0));
      const ds = drawdowns.filter((d) => d.facility_id === f.id);
      let weight = 0;
      let weighted = 0;
      for (const d of ds) {
        const days = d.duration_days ?? daysBetween(d.grant_date, d.repayment_date);
        const r = d.profit_rate ?? impliedRate(d.principal_amount, d.repayment_amount, days);
        if (r !== null) {
          weighted += r * d.principal_amount;
          weight += d.principal_amount;
        }
      }
      const avgRate = weight > 0 ? weighted / weight : null;
      return { f, available, availableSAR: toSAR(available, f.currency), avgRate, cost: f.admin_fee_rate + (avgRate ?? 0) };
    })
    .filter((x) => x.available > 0.005);
  if (facilities.length === 0) {
    insights.push({
      key: 'facility',
      category: 'Facility Optimization',
      severity: 'info',
      title: 'No credit facilities recorded',
      detail: 'Add your bank facilities to get funding recommendations.',
      items: [],
    });
  } else if (rated.length === 0) {
    insights.push({
      key: 'facility',
      category: 'Facility Optimization',
      severity: 'warning',
      title: 'All facilities are fully utilized',
      detail: 'No facility has available headroom. Repay drawdowns or negotiate a limit increase.',
      items: [],
    });
  } else {
    const cheapest = [...rated].sort((a, b) => a.cost - b.cost || b.availableSAR - a.availableSAR)[0];
    const largest = [...rated].sort((a, b) => b.availableSAR - a.availableSAR)[0];
    const need = upcoming.reduce((s, p) => s + outstandingSAR(p), 0);
    const describe = (x: (typeof rated)[number]) =>
      `${x.f.lender_name}: available ${fmtMoney(x.available, x.f.currency)} · admin fee ${x.f.admin_fee_rate.toFixed(2)}% · avg profit rate ${
        x.avgRate === null ? 'n/a (no history)' : `${x.avgRate.toFixed(2)}%`
      }`;
    const covers = cheapest.availableSAR >= need;
    insights.push({
      key: 'facility',
      category: 'Facility Optimization',
      severity: 'info',
      title: `Recommended: draw from ${cheapest.f.lender_name}`,
      detail:
        need > 0
          ? covers
            ? `Lowest cost facility with headroom; it alone covers the ${sar(need)} due in the next 30 days.`
            : `Lowest cost facility with headroom, but it covers only ${sar(cheapest.availableSAR)} of the ${sar(need)} due in 30 days — top up from ${
                largest.f.id === cheapest.f.id ? 'other lenders' : largest.f.lender_name
              }.`
          : 'Lowest combined cost (admin fee + average historical profit rate) among facilities with available headroom.',
      items: [
        `Lowest cost → ${describe(cheapest)}`,
        ...(largest.f.id !== cheapest.f.id ? [`Highest available → ${describe(largest)}`] : []),
        ...[...rated]
          .sort((a, b) => a.cost - b.cost)
          .filter((x) => x.f.id !== cheapest.f.id && x.f.id !== largest.f.id)
          .slice(0, 3)
          .map((x) => `Alternative → ${describe(x)}`),
      ],
    });
  }

  /* 4. Concentration & maturity risk — >40% of debt within any 7-day window */
  const active = drawdowns
    .filter((d) => drawdownRemaining(d) > 0.005)
    .map((d) => {
      const f = facilities.find((x) => x.id === d.facility_id);
      return { d, f, amountSAR: toSAR(drawdownRemaining(d), f?.currency ?? 'SAR') };
    })
    .sort((a, b) => (a.d.repayment_date < b.d.repayment_date ? -1 : 1));
  const totalDebt = active.reduce((s, x) => s + x.amountSAR, 0);
  if (active.length === 0) {
    insights.push({
      key: 'concentration',
      category: 'Concentration & Maturity Risk',
      severity: 'success',
      title: 'No outstanding bank debt',
      detail: 'There are no active drawdowns maturing.',
      items: [],
    });
  } else {
    let best = { start: active[0].d.repayment_date, end: addDays(active[0].d.repayment_date, 6), sum: 0, count: 0 };
    for (const x of active) {
      const start = x.d.repayment_date;
      const end = addDays(start, 6);
      const inWindow = active.filter((y) => y.d.repayment_date >= start && y.d.repayment_date <= end);
      const sum = inWindow.reduce((s, y) => s + y.amountSAR, 0);
      if (sum > best.sum) best = { start, end, sum, count: inWindow.length };
    }
    const share = totalDebt > 0 ? (best.sum / totalDebt) * 100 : 0;
    const windowItems = active
      .filter((y) => y.d.repayment_date >= best.start && y.d.repayment_date <= best.end)
      .map((y) => `${y.f?.lender_name ?? 'Lender'} — ${fmtMoney(drawdownRemaining(y.d), y.f?.currency)} due ${fmtDate(y.d.repayment_date)}`);
    if (share > 40) {
      insights.push({
        key: 'concentration',
        category: 'Concentration & Maturity Risk',
        severity: 'warning',
        title: `${share.toFixed(0)}% of bank debt matures between ${fmtDate(best.start)} and ${fmtDate(best.end)}`,
        detail:
          active.length === 1
            ? `All outstanding debt (${sar(totalDebt)}) sits in a single drawdown. Plan its refinancing or repayment in advance.`
            : `${sar(best.sum)} of ${sar(totalDebt)} falls due within one 7-day window (${best.count} drawdowns). Consider staggering maturities or pre-arranging rollover.`,
        items: windowItems.slice(0, 6),
      });
    } else {
      insights.push({
        key: 'concentration',
        category: 'Concentration & Maturity Risk',
        severity: 'success',
        title: 'Maturities are well spread',
        detail: `The busiest 7-day window (${fmtDate(best.start)} – ${fmtDate(best.end)}) holds ${share.toFixed(0)}% of ${sar(
          totalDebt,
        )} outstanding debt — below the 40% threshold.`,
        items: [],
      });
    }
  }

  return insights;
}

function InsightsPanel(props: {
  payables: Payable[];
  facilities: Facility[];
  drawdowns: Drawdown[];
  utilizedByFacility: Map<string, number>;
  availableCreditSAR: number;
  payeeName: Map<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const { payables, facilities, drawdowns, utilizedByFacility, availableCreditSAR, payeeName } = props;
  const insights = useMemo(
    () => buildInsights({ payables, facilities, drawdowns, utilizedByFacility, availableCreditSAR, payeeName }),
    [payables, facilities, drawdowns, utilizedByFacility, availableCreditSAR, payeeName],
  );
  const alertCount = insights.filter((i) => i.severity === 'critical' || i.severity === 'warning').length;

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-emerald-50 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">AI Treasury Insights</h2>
            <p className="text-xs text-slate-500">
              Automated analysis of this company&apos;s live payables, facilities and drawdowns
              {alertCount > 0 && (
                <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                  {alertCount} alert{alertCount === 1 ? '' : 's'}
                </span>
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          {open ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {open ? 'Hide Insights' : 'Show Insights'}
        </button>
      </div>

      {open && (
        <div className="grid gap-3 border-t border-indigo-100 bg-white/70 p-4 md:grid-cols-2">
          {insights.map((i) => {
            const st = SEVERITY_STYLES[i.severity];
            const Icon =
              i.severity === 'critical' ? AlertTriangle : i.severity === 'warning' ? AlertTriangle : i.severity === 'success' ? CheckCircle2 : Lightbulb;
            return (
              <div key={i.key} className={`rounded-xl border p-4 ${st.box}`}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${st.chip}`}>{i.category}</span>
                  <Icon className={`h-4 w-4 ${st.icon}`} />
                </div>
                <p className="text-sm font-semibold text-slate-800">{i.title}</p>
                <p className="mt-1 text-xs text-slate-600">{i.detail}</p>
                {i.items.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {i.items.map((t, idx) => (
                      <li key={idx} className="flex gap-1.5">
                        <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${st.dot}`} />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
          <p className="text-[11px] text-slate-400 md:col-span-2">
            Amounts consolidated in SAR equivalent. Insights are generated in the browser from your data using treasury rules; verify before acting.
          </p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tab 1 — Accounts Payable                                            */
/* ------------------------------------------------------------------ */

function PayablesTab({
  companyId,
  userId,
  canWrite,
  payees,
  categories,
  payables,
  facilities,
  drawdowns,
  reload,
  notify,
}: {
  companyId: string;
  userId: string;
  canWrite: boolean;
  payees: NamedItem[];
  categories: NamedItem[];
  payables: Payable[];
  facilities: Facility[];
  drawdowns: Drawdown[];
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const [payeeId, setPayeeId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [dueDate, setDueDate] = useState(todayISO());
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('SAR');
  const [description, setDescription] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurInterval, setRecurInterval] = useState<RecurringInterval>('Monthly');
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [hidePaid, setHidePaid] = useState(true);
  const [typeFilter, setTypeFilter] = useState<'all' | 'operational' | 'bank'>('all');
  const [syncing, setSyncing] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [payTarget, setPayTarget] = useState<Payable | null>(null);

  // Reset selections when the company changes.
  useEffect(() => {
    setPayeeId('');
    setCategoryId('');
  }, [companyId]);

  const payeeName = useMemo(() => new Map(payees.map((p) => [p.id, p.name])), [payees]);
  const categoryName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const usedPayeeIds = useMemo(() => new Set(payables.map((p) => p.payee_id).filter((x): x is string => !!x)), [payables]);
  const usedCategoryIds = useMemo(
    () => new Set(payables.map((p) => p.category_id).filter((x): x is string => !!x)),
    [payables],
  );

  const facilityById = useMemo(() => new Map(facilities.map((f) => [f.id, f])), [facilities]);
  const drawdownById = useMemo(() => new Map(drawdowns.map((d) => [d.id, d])), [drawdowns]);

  /** Display name: lender for bank repayments, payee otherwise. */
  const partyName = useCallback(
    (p: Payable): string => {
      if (p.drawdown_id) {
        const d = drawdownById.get(p.drawdown_id);
        const f = d ? facilityById.get(d.facility_id) : undefined;
        if (f) return f.lender_name;
      }
      return payeeName.get(p.payee_id ?? '') ?? '—';
    },
    [drawdownById, facilityById, payeeName],
  );

  /** Active drawdowns that have no linked row in the unified schedule yet (e.g. created before the sync feature). */
  const unsyncedDrawdowns = useMemo(() => {
    const linked = new Set(payables.map((p) => p.drawdown_id).filter((x): x is string => !!x));
    return drawdowns.filter((d) => !d.is_repaid && !linked.has(d.id));
  }, [payables, drawdowns]);

  const syncBankRepayments = async () => {
    setSyncing(true);
    let created = 0;
    try {
      for (const d of unsyncedDrawdowns) {
        const f = facilityById.get(d.facility_id);
        if (!f) continue;
        await insertBankRepaymentPayable(d, f, payees, userId);
        created += 1;
      }
      notify(`${created} bank repayment${created === 1 ? '' : 's'} added to the schedule.`);
    } catch (err) {
      notify(`Sync stopped after ${created} item(s): ${errorMessage(err)}`, 'error');
    } finally {
      setSyncing(false);
      await reload();
    }
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payables
      .filter((p) => (hidePaid ? p.status !== 'Paid' : true))
      .filter((p) => (typeFilter === 'all' ? true : typeFilter === 'bank' ? p.is_bank_repayment : !p.is_bank_repayment))
      .filter((p) => {
        if (!q) return true;
        const hay = [
          partyName(p),
          p.is_bank_repayment ? 'bank financing' : 'operational payable',
          categoryName.get(p.category_id ?? '') ?? '',
          p.description,
          p.currency,
          p.status,
          p.due_date,
          String(p.total_amount),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => (a.due_date === b.due_date ? a.id.localeCompare(b.id) : a.due_date < b.due_date ? -1 : 1));
  }, [payables, hidePaid, typeFilter, search, partyName, categoryName]);

  const addPayee = async (name: string): Promise<string | null> => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const existing = payees.find((p) => p.name.toLowerCase() === trimmed.toLowerCase());
    if (existing) return existing.id;
    const { data, error } = await supabase
      .from('payees')
      .insert({ company_id: companyId, name: trimmed })
      .select('*')
      .single();
    if (error) {
      notify(`Could not add payee: ${error.message}`, 'error');
      return null;
    }
    await reload();
    notify(`Payee "${trimmed}" added.`);
    return str((data as Row).id);
  };

  const deletePayee = async (id: string) => {
    if (usedPayeeIds.has(id)) {
      notify('This payee is linked to payables and cannot be deleted.', 'error');
      return;
    }
    if (!window.confirm(`Delete payee "${payeeName.get(id) ?? ''}"?`)) return;
    const { error } = await supabase.from('payees').delete().eq('id', id);
    if (error) {
      notify(`Could not delete payee: ${error.message}`, 'error');
      return;
    }
    if (payeeId === id) setPayeeId('');
    await reload();
    notify('Payee deleted.');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const total = round2(num(amount));
    if (!payeeId) {
      notify('Please select or add a payee.', 'error');
      return;
    }
    if (!dueDate) {
      notify('Please choose a due date.', 'error');
      return;
    }
    if (total <= 0) {
      notify('Amount must be greater than zero.', 'error');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('payables').insert({
      company_id: companyId,
      payee_id: payeeId,
      category_id: categoryId || null,
      due_date: dueDate,
      total_amount: total,
      paid_amount: 0,
      currency,
      description: description.trim(),
      status: 'Unpaid',
      is_recurring: isRecurring,
      recurring_interval: isRecurring ? recurInterval : null,
      created_by: userId,
    });
    setSaving(false);
    if (error) {
      notify(`Could not save payable: ${error.message}`, 'error');
      return;
    }
    setAmount('');
    setDescription('');
    setIsRecurring(false);
    await reload();
    notify('Payable added.');
  };

  const deletePayable = async (p: Payable) => {
    if (p.drawdown_id) {
      notify('Bank repayments are managed from their facility drawdown. Delete the drawdown instead.', 'error');
      return;
    }
    if (!window.confirm('Delete this payable? This cannot be undone.')) return;
    const { error } = await supabase.from('payables').delete().eq('id', p.id);
    if (error) {
      notify(`Could not delete payable: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Payable deleted.');
  };

  return (
    <div className="space-y-6">
      {canWrite && (
        <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-700">
            <Plus className="h-4 w-4 text-emerald-600" /> New Payable
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={labelCls}>Payee</label>
              <PayeeCombobox
                payees={payees}
                value={payeeId}
                onChange={setPayeeId}
                usedPayeeIds={usedPayeeIds}
                onAdd={addPayee}
                onDelete={deletePayee}
              />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <div className="flex gap-2">
                <select className={inputCls} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">— None —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button type="button" className={`${btnSecondary} px-3`} onClick={() => setShowCategories(true)} title="Manage categories">
                  <Tags className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div>
              <label className={labelCls}>Due Date</label>
              <input type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
            </div>
            <div>
              <label className={labelCls}>Amount</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputCls}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  required
                />
                <select className={`${inputCls} w-24 shrink-0`} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Description / Statement</label>
              <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Office rent — January" />
            </div>
            <div className="flex items-end gap-3">
              <label className="flex h-[38px] cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-emerald-600"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                />
                Recurring
              </label>
              {isRecurring && (
                <select className={inputCls} value={recurInterval} onChange={(e) => setRecurInterval(e.target.value as RecurringInterval)}>
                  {INTERVALS.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="flex items-end">
              <button type="submit" className={`${btnPrimary} w-full`} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Payable
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <Wallet className="h-4 w-4 text-emerald-600" /> All Payments &amp; Bank Repayments ({visible.length})
          </h2>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            {canWrite && unsyncedDrawdowns.length > 0 && (
              <button type="button" className={btnSecondary} onClick={() => void syncBankRepayments()} disabled={syncing}>
                {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Sync {unsyncedDrawdowns.length} bank repayment{unsyncedDrawdowns.length === 1 ? '' : 's'}
              </button>
            )}
            <select className={`${inputCls} sm:w-48`} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'all' | 'operational' | 'bank')}>
              <option value="all">All obligations</option>
              <option value="operational">Operational payables</option>
              <option value="bank">Bank financing</option>
            </select>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className={`${inputCls} pl-8`} placeholder="Search payee, category, description…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" className="h-5 w-5 accent-emerald-600 sm:h-4 sm:w-4" checked={hidePaid} onChange={(e) => setHidePaid(e.target.checked)} />
              <Filter className="h-3.5 w-3.5" /> Hide Paid Items (Unpaid/Partial Only)
            </label>
          </div>
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Countdown</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Payee / Lender</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
                <th className="px-4 py-3">Status</th>
                {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.length === 0 ? (
                <EmptyRow colSpan={canWrite ? 11 : 10} text="No obligations to display." />
              ) : (
                visible.map((p) => {
                  const outstanding = Math.max(0, p.total_amount - p.paid_amount);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{fmtDate(p.due_date)}</td>
                      <td className="px-4 py-3">
                        <CountdownBadge dueDate={p.due_date} status={p.status} />
                      </td>
                      <td className="px-4 py-3">
                        <TypeBadge bank={p.is_bank_repayment} />
                      </td>
                      <td className="px-4 py-3">{partyName(p)}</td>
                      <td className="px-4 py-3 text-slate-600">{categoryName.get(p.category_id ?? '') ?? '—'}</td>
                      <td className="max-w-xs px-4 py-3 text-slate-600">
                        <span className="line-clamp-2">{p.description || '—'}</span>
                        {p.is_recurring && p.recurring_interval && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded bg-violet-50 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700">
                            <RotateCcw className="h-3 w-3" /> {p.recurring_interval}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{fmtMoney(p.total_amount, p.currency)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-slate-600">{fmtMoney(p.paid_amount, p.currency)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{fmtMoney(outstanding, p.currency)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      {canWrite && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {p.status !== 'Paid' && (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                onClick={() => setPayTarget(p)}
                              >
                                <Banknote className="h-3.5 w-3.5" /> Pay
                              </button>
                            )}
                            <button
                              type="button"
                              className={btnDangerGhost}
                              onClick={() => void deletePayable(p)}
                              disabled={!!p.drawdown_id}
                              title={p.drawdown_id ? 'Managed from the facility drawdown' : 'Delete'}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile: payment cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {visible.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-400">No obligations to display.</p>
          ) : (
            visible.map((p) => {
              const outstanding = Math.max(0, p.total_amount - p.paid_amount);
              const category = categoryName.get(p.category_id ?? '');
              return (
                <div key={p.id} className="space-y-3 px-4 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Due</p>
                      <p className="text-sm font-bold text-slate-800">{fmtDate(p.due_date)}</p>
                    </div>
                    <CountdownBadge dueDate={p.due_date} status={p.status} />
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 break-words text-base font-semibold text-slate-800">{partyName(p)}</p>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <TypeBadge bank={p.is_bank_repayment} />
                    {category && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{category}</span>}
                    {p.is_recurring && p.recurring_interval && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700">
                        <RotateCcw className="h-3 w-3" /> {p.recurring_interval}
                      </span>
                    )}
                  </div>
                  {p.description && <p className="break-words text-sm text-slate-600">{p.description}</p>}
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Amount</p>
                      <p className="text-sm font-semibold text-slate-800">{fmtMoney(p.total_amount, p.currency)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Remaining</p>
                      <p className={`text-sm font-bold ${outstanding > 0 ? 'text-slate-900' : 'text-emerald-700'}`}>
                        {fmtMoney(outstanding, p.currency)}
                      </p>
                    </div>
                  </div>
                  {canWrite && (
                    <div className="flex gap-2">
                      {p.status !== 'Paid' && (
                        <button type="button" className={`${btnPrimary} min-h-[44px] flex-1`} onClick={() => setPayTarget(p)}>
                          <Banknote className="h-4 w-4" /> Pay
                        </button>
                      )}
                      <button
                        type="button"
                        className={`${btnSecondary} min-h-[44px] flex-1 text-red-600 hover:bg-red-50`}
                        onClick={() => void deletePayable(p)}
                        disabled={!!p.drawdown_id}
                        title={p.drawdown_id ? 'Managed from the facility drawdown' : 'Delete'}
                      >
                        <Trash2 className="h-4 w-4" /> {p.drawdown_id ? 'Via drawdown' : 'Delete'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {showCategories && (
        <CategoryModal
          companyId={companyId}
          categories={categories}
          usedCategoryIds={usedCategoryIds}
          canWrite={canWrite}
          onClose={() => setShowCategories(false)}
          onDeleted={(id) => {
            if (categoryId === id) setCategoryId('');
          }}
          reload={reload}
          notify={notify}
        />
      )}

      {payTarget && (
        <PaymentModal
          payable={payTarget}
          payeeLabel={partyName(payTarget)}
          drawdown={payTarget.drawdown_id ? drawdownById.get(payTarget.drawdown_id) ?? null : null}
          userId={userId}
          onClose={() => setPayTarget(null)}
          reload={reload}
          notify={notify}
        />
      )}
    </div>
  );
}

/* Searchable payee dropdown with inline add + delete for unused payees */
function PayeeCombobox({
  payees,
  value,
  onChange,
  usedPayeeIds,
  onAdd,
  onDelete,
}: {
  payees: NamedItem[];
  value: string;
  onChange: (id: string) => void;
  usedPayeeIds: Set<string>;
  onAdd: (name: string) => Promise<string | null>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);

  const selected = payees.find((p) => p.id === value) ?? null;
  const q = query.trim().toLowerCase();
  const filtered = q ? payees.filter((p) => p.name.toLowerCase().includes(q)) : payees;
  const exactMatch = payees.some((p) => p.name.toLowerCase() === q);

  const handleAdd = async () => {
    setAdding(true);
    const id = await onAdd(query);
    setAdding(false);
    if (id) {
      onChange(id);
      setQuery('');
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          className={`${inputCls} pl-8 pr-8`}
          placeholder={selected ? selected.name : 'Search or add payee…'}
          value={open ? query : selected?.name ?? ''}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (filtered.length === 1 && q) {
                onChange(filtered[0].id);
                setOpen(false);
                (e.target as HTMLInputElement).blur();
              } else if (q && !exactMatch) {
                void handleAdd();
              }
            }
            if (e.key === 'Escape') setOpen(false);
          }}
        />
        {value ? (
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onChange('')}
            title="Clear"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        )}
      </div>

      {open && (
        <div
          className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
          onMouseDown={(e) => e.preventDefault()}
        >
          {filtered.length === 0 && !q && <p className="px-3 py-2 text-sm text-slate-400">No payees yet. Type a name to add one.</p>}
          {filtered.map((p) => {
            const used = usedPayeeIds.has(p.id);
            return (
              <div
                key={p.id}
                className={`flex cursor-pointer items-center justify-between px-3 py-2.5 text-base hover:bg-emerald-50 sm:py-1.5 sm:text-sm ${
                  p.id === value ? 'bg-emerald-50 font-semibold text-emerald-700' : 'text-slate-700'
                }`}
                onClick={() => {
                  onChange(p.id);
                  setQuery('');
                  setOpen(false);
                }}
              >
                <span className="truncate">{p.name}</span>
                {!used && (
                  <button
                    type="button"
                    className={btnDangerGhost}
                    title="Delete unused payee"
                    onClick={(e) => {
                      e.stopPropagation();
                      void onDelete(p.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
          {q && !exactMatch && (
            <button
              type="button"
              className="flex w-full items-center gap-2 border-t border-slate-100 px-3 py-2 text-left text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
              onClick={() => void handleAdd()}
              disabled={adding}
            >
              {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Add new payee “{query.trim()}”
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* Category management modal */
function CategoryModal({
  companyId,
  categories,
  usedCategoryIds,
  canWrite,
  onClose,
  onDeleted,
  reload,
  notify,
}: {
  companyId: string;
  categories: NamedItem[];
  usedCategoryIds: Set<string>;
  canWrite: boolean;
  onClose: () => void;
  onDeleted: (id: string) => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      notify('This category already exists.', 'error');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('payment_categories').insert({ company_id: companyId, name: trimmed });
    setBusy(false);
    if (error) {
      notify(`Could not add category: ${error.message}`, 'error');
      return;
    }
    setName('');
    await reload();
    notify(`Category "${trimmed}" added.`);
  };

  const remove = async (c: NamedItem) => {
    if (usedCategoryIds.has(c.id)) {
      notify('This category is used by payables and cannot be deleted.', 'error');
      return;
    }
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    const { error } = await supabase.from('payment_categories').delete().eq('id', c.id);
    if (error) {
      notify(`Could not delete category: ${error.message}`, 'error');
      return;
    }
    onDeleted(c.id);
    await reload();
    notify('Category deleted.');
  };

  return (
    <Modal title="Payment Categories" icon={<Tags className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      {canWrite && (
        <form onSubmit={add} className="mb-4 flex gap-2">
          <input className={inputCls} placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={busy || !name.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add
          </button>
        </form>
      )}
      <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
        {categories.length === 0 && <li className="px-3 py-4 text-center text-sm text-slate-400">No categories yet.</li>}
        {categories.map((c) => {
          const used = usedCategoryIds.has(c.id);
          return (
            <li key={c.id} className="flex items-center justify-between px-3 py-2 text-sm">
              <span>{c.name}</span>
              <div className="flex items-center gap-2">
                {used && <span className="text-xs text-slate-400">in use</span>}
                {canWrite && (
                  <button
                    type="button"
                    className={btnDangerGhost}
                    disabled={used}
                    title={used ? 'Used by payables' : 'Delete'}
                    onClick={() => void remove(c)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

/* Lump-sum payment confirmation (auto-generates the next recurring payable and syncs bank drawdowns) */
function PaymentModal({
  payable,
  payeeLabel,
  drawdown,
  userId,
  onClose,
  reload,
  notify,
}: {
  payable: Payable;
  payeeLabel: string;
  drawdown: Drawdown | null;
  userId: string;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const outstanding = round2(Math.max(0, payable.total_amount - payable.paid_amount));
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    const { error } = await supabase
      .from('payables')
      .update({ paid_amount: payable.total_amount, status: 'Paid' })
      .eq('id', payable.id);
    if (error) {
      setBusy(false);
      notify(`Payment failed: ${error.message}`, 'error');
      return;
    }

    let message = 'Payment recorded — item marked as Paid.';
    let failed = false;

    // Bank repayment: settle the linked drawdown and release its principal back to the facility.
    if (payable.drawdown_id) {
      const repaymentAmount = drawdown ? drawdown.repayment_amount : payable.total_amount;
      const { error: ddErr } = await supabase
        .from('facility_drawdowns')
        .update({ repaid_amount: repaymentAmount, is_repaid: true })
        .eq('id', payable.drawdown_id);
      if (ddErr) {
        failed = true;
        notify(`Paid, but the linked drawdown could not be updated: ${ddErr.message}`, 'error');
      } else {
        message += ' Linked drawdown settled and principal released to the facility limit.';
      }
    }

    // Recurring operational payable: schedule the next one.
    if (!failed && payable.is_recurring && payable.recurring_interval && !payable.is_bank_repayment) {
      const nextDue = addMonths(payable.due_date, INTERVAL_MONTHS[payable.recurring_interval]);
      const { error: recErr } = await supabase.from('payables').insert({
        company_id: payable.company_id,
        payee_id: payable.payee_id,
        category_id: payable.category_id,
        due_date: nextDue,
        total_amount: payable.total_amount,
        paid_amount: 0,
        currency: payable.currency,
        description: payable.description,
        status: 'Unpaid',
        is_recurring: true,
        recurring_interval: payable.recurring_interval,
        created_by: userId,
        is_bank_repayment: false,
      });
      if (recErr) {
        failed = true;
        notify(`Paid, but the next recurring payable could not be created: ${recErr.message}`, 'error');
      } else {
        message += ` Next ${payable.recurring_interval.toLowerCase()} payable scheduled for ${fmtDate(nextDue)}.`;
      }
    }

    setBusy(false);
    await reload();
    if (!failed) notify(message);
    onClose();
  };

  return (
    <Modal title="Confirm Payment" icon={<CircleDollarSign className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <TypeBadge bank={payable.is_bank_repayment} />
          <StatusBadge status={payable.status} />
        </div>
        <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">{payable.is_bank_repayment ? 'Lender' : 'Payee'}</span>
            <span className="font-semibold">{payeeLabel}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Due Date</span>
            <span>{fmtDate(payable.due_date)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Total</span>
            <span>{fmtMoney(payable.total_amount, payable.currency)}</span>
          </div>
          {payable.paid_amount > 0 && (
            <div className="mt-1 flex justify-between">
              <span className="text-slate-500">Already Paid</span>
              <span>{fmtMoney(payable.paid_amount, payable.currency)}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2">
            <span className="font-semibold text-slate-600">Amount to pay now</span>
            <span className="font-bold text-slate-800">{fmtMoney(outstanding, payable.currency)}</span>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          This settles the full outstanding balance as a single lump-sum payment and marks the item as <strong>Paid</strong>.
        </p>

        {payable.is_bank_repayment && (
          <p className="flex items-start gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-700">
            <Landmark className="mt-0.5 h-4 w-4 shrink-0" />
            The linked facility drawdown will be marked as repaid and its principal released back to the lender&apos;s available limit.
          </p>
        )}
        {payable.is_recurring && payable.recurring_interval && !payable.is_bank_repayment && (
          <p className="flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-700">
            <RotateCcw className="h-4 w-4" />
            Recurring ({payable.recurring_interval}): the next payable will be created automatically.
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={btnPrimary} disabled={busy} onClick={() => void confirm()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Pay {fmtMoney(outstanding, payable.currency)}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Tab 2 — Credit Facilities & Drawdowns                               */
/* ------------------------------------------------------------------ */

function FacilitiesTab({
  companyId,
  userId,
  canWrite,
  facilities,
  drawdowns,
  payables,
  payees,
  utilizedByFacility,
  reload,
  notify,
}: {
  companyId: string;
  userId: string;
  canWrite: boolean;
  facilities: Facility[];
  drawdowns: Drawdown[];
  payables: Payable[];
  payees: NamedItem[];
  utilizedByFacility: Map<string, number>;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const [selectedFacility, setSelectedFacility] = useState<string | null>(null);
  const [showAddFacility, setShowAddFacility] = useState(false);
  const [deductionTarget, setDeductionTarget] = useState<Drawdown | null>(null);

  // Drawdown form
  const [facilityId, setFacilityId] = useState('');
  const [grantDate, setGrantDate] = useState(todayISO());
  const [principal, setPrincipal] = useState('');
  const [calcMode, setCalcMode] = useState<'rate' | 'exact'>('rate');
  const [durationInput, setDurationInput] = useState('90');
  const [rateInput, setRateInput] = useState('');
  const [repaymentDateInput, setRepaymentDateInput] = useState(addDays(todayISO(), 90));
  const [repaymentAmountInput, setRepaymentAmountInput] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedFacility(null);
    setFacilityId('');
  }, [companyId]);

  const facilityById = useMemo(() => new Map(facilities.map((f) => [f.id, f])), [facilities]);

  const marginByFacility = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drawdowns) {
      map.set(d.facility_id, (map.get(d.facility_id) ?? 0) + (d.repayment_amount - d.principal_amount));
    }
    return map;
  }, [drawdowns]);

  const outstandingByFacility = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drawdowns) map.set(d.facility_id, (map.get(d.facility_id) ?? 0) + drawdownRemaining(d));
    return map;
  }, [drawdowns]);

  const drawdownCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drawdowns) map.set(d.facility_id, (map.get(d.facility_id) ?? 0) + 1);
    return map;
  }, [drawdowns]);

  const linkedPayableCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of payables) if (p.drawdown_id) map.set(p.drawdown_id, (map.get(p.drawdown_id) ?? 0) + 1);
    return map;
  }, [payables]);

  const visibleDrawdowns = useMemo(
    () =>
      drawdowns
        .filter((d) => (selectedFacility ? d.facility_id === selectedFacility : true))
        .sort((a, b) => (a.repayment_date < b.repayment_date ? -1 : a.repayment_date > b.repayment_date ? 1 : 0)),
    [drawdowns, selectedFacility],
  );

  const formFacility = facilityById.get(facilityId) ?? null;
  const formAvailable = formFacility ? formFacility.total_limit - (utilizedByFacility.get(formFacility.id) ?? 0) : 0;

  /* Calculator */
  const calc = useMemo(() => {
    const p = round2(num(principal));
    if (calcMode === 'rate') {
      const days = Math.max(0, Math.round(num(durationInput)));
      const rate = num(rateInput);
      const margin = round2(p * (rate / 100) * (days / 360));
      return {
        principal: p,
        durationDays: days,
        profitRate: rate as number | null,
        repaymentDate: grantDate && days > 0 ? addDays(grantDate, days) : '',
        margin,
        repaymentAmount: round2(p + margin),
      };
    }
    const days = grantDate && repaymentDateInput ? daysBetween(grantDate, repaymentDateInput) : 0;
    const repayment = round2(num(repaymentAmountInput));
    return {
      principal: p,
      durationDays: days,
      profitRate: impliedRate(p, repayment, days),
      repaymentDate: repaymentDateInput,
      margin: round2(repayment - p),
      repaymentAmount: repayment,
    };
  }, [principal, calcMode, durationInput, rateInput, grantDate, repaymentDateInput, repaymentAmountInput]);

  const submitDrawdown = async (e: FormEvent) => {
    e.preventDefault();
    if (!formFacility) {
      notify('Please select a lender.', 'error');
      return;
    }
    if (calc.principal <= 0) {
      notify('Principal amount must be greater than zero.', 'error');
      return;
    }
    if (!grantDate || calc.durationDays <= 0 || !calc.repaymentDate) {
      notify(calcMode === 'rate' ? 'Duration must be at least 1 day.' : 'Repayment date must be after the grant date.', 'error');
      return;
    }
    if (calcMode === 'rate' && num(rateInput) < 0) {
      notify('Profit rate cannot be negative.', 'error');
      return;
    }
    if (calc.repaymentAmount < calc.principal) {
      notify('Repayment amount cannot be less than the principal.', 'error');
      return;
    }
    if (calc.principal > formAvailable + 0.005) {
      notify(`Principal exceeds the available balance (${fmtMoney(formAvailable, formFacility.currency)}).`, 'error');
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from('facility_drawdowns')
      .insert({
        company_id: companyId,
        facility_id: formFacility.id,
        grant_date: grantDate,
        principal_amount: calc.principal,
        repayment_date: calc.repaymentDate,
        repayment_amount: calc.repaymentAmount,
        repaid_amount: 0,
        profit_rate: calc.profitRate,
        duration_days: calc.durationDays,
        is_repaid: false,
        notes: notes.trim(),
        created_by: userId,
      })
      .select('*')
      .single();
    if (error || !data) {
      setSaving(false);
      notify(`Could not save drawdown: ${error ? error.message : 'no data returned'}`, 'error');
      return;
    }

    // Automatic sync: add the repayment to the unified payments schedule.
    let synced = true;
    try {
      await insertBankRepaymentPayable(mapDrawdown(data as Row), formFacility, payees, userId);
    } catch (err) {
      synced = false;
      notify(`Drawdown saved, but its repayment could not be added to the payments schedule: ${errorMessage(err)}`, 'error');
    }
    setSaving(false);
    setPrincipal('');
    setRepaymentAmountInput('');
    setNotes('');
    await reload();
    if (synced) notify(`Drawdown added. Repayment of ${fmtMoney(calc.repaymentAmount, formFacility.currency)} scheduled for ${fmtDate(calc.repaymentDate)}.`);
  };

  const reopenDrawdown = async (d: Drawdown) => {
    if (!window.confirm('Reopen this drawdown? Paid-so-far will be reset to zero and the full principal re-utilized.')) return;
    setBusyId(d.id);
    const { error } = await supabase.from('facility_drawdowns').update({ is_repaid: false, repaid_amount: 0 }).eq('id', d.id);
    if (!error) {
      const { error: pErr } = await supabase
        .from('payables')
        .update({ paid_amount: 0, status: 'Unpaid' })
        .eq('drawdown_id', d.id);
      if (pErr) notify(`Drawdown reopened, but the linked payment could not be reset: ${pErr.message}`, 'error');
    }
    setBusyId(null);
    if (error) {
      notify(`Update failed: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Drawdown reopened — principal re-utilized.');
  };

  const markRepaid = async (d: Drawdown) => {
    const f = facilityById.get(d.facility_id);
    if (!window.confirm(`Mark this drawdown as fully repaid (${fmtMoney(drawdownRemaining(d), f?.currency)} remaining)?`)) return;
    setBusyId(d.id);
    const { error } = await supabase
      .from('facility_drawdowns')
      .update({ repaid_amount: d.repayment_amount, is_repaid: true })
      .eq('id', d.id);
    if (!error && (linkedPayableCount.get(d.id) ?? 0) > 0) {
      const { error: pErr } = await supabase
        .from('payables')
        .update({ paid_amount: d.repayment_amount, status: 'Paid' })
        .eq('drawdown_id', d.id);
      if (pErr) notify(`Drawdown repaid, but the linked payment could not be updated: ${pErr.message}`, 'error');
    }
    setBusyId(null);
    if (error) {
      notify(`Update failed: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Drawdown marked repaid — principal released to the facility limit.');
  };

  const deleteDrawdown = async (d: Drawdown) => {
    const linked = linkedPayableCount.get(d.id) ?? 0;
    const msg = linked
      ? 'Delete this drawdown and its linked repayment in the payments schedule? This cannot be undone.'
      : 'Delete this drawdown? This cannot be undone.';
    if (!window.confirm(msg)) return;
    setBusyId(d.id);
    if (linked) {
      const { error: pErr } = await supabase.from('payables').delete().eq('drawdown_id', d.id);
      if (pErr) {
        setBusyId(null);
        notify(`Could not delete the linked repayment: ${pErr.message}`, 'error');
        return;
      }
    }
    const { error } = await supabase.from('facility_drawdowns').delete().eq('id', d.id);
    setBusyId(null);
    if (error) {
      notify(`Could not delete drawdown: ${error.message}`, 'error');
      await reload();
      return;
    }
    await reload();
    notify('Drawdown deleted.');
  };

  const deleteFacility = async (f: Facility) => {
    if ((drawdownCount.get(f.id) ?? 0) > 0) {
      notify('This facility has drawdowns and cannot be deleted.', 'error');
      return;
    }
    if (!window.confirm(`Delete facility "${f.lender_name}"?`)) return;
    const { error } = await supabase.from('credit_facilities').delete().eq('id', f.id);
    if (error) {
      notify(`Could not delete facility: ${error.message}`, 'error');
      return;
    }
    if (selectedFacility === f.id) setSelectedFacility(null);
    await reload();
    notify('Facility deleted.');
  };

  const cur = formFacility?.currency;

  return (
    <div className="space-y-6">
      {/* Lender summary */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <Landmark className="h-4 w-4 text-emerald-600" /> Lender Summary
          </h2>
          <div className="flex w-full items-center gap-2 sm:w-auto [&>button]:flex-1 sm:[&>button]:flex-none">
            {selectedFacility && (
              <button type="button" className={btnSecondary} onClick={() => setSelectedFacility(null)}>
                <X className="h-4 w-4" /> Clear filter
              </button>
            )}
            {canWrite && (
              <button type="button" className={btnPrimary} onClick={() => setShowAddFacility(true)}>
                <Plus className="h-4 w-4" /> Add Facility
              </button>
            )}
          </div>
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Lender</th>
                <th className="px-4 py-3 text-right">General Limit</th>
                <th className="px-4 py-3 text-right">Active Utilized</th>
                <th className="px-4 py-3 text-right">Available Balance</th>
                <th className="px-4 py-3 text-right">Outstanding Repayments</th>
                <th className="px-4 py-3 text-right">Admin Fee %</th>
                <th className="px-4 py-3 text-right">Total Profit Margin</th>
                {canWrite && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {facilities.length === 0 ? (
                <EmptyRow colSpan={canWrite ? 8 : 7} text="No credit facilities yet." />
              ) : (
                facilities.map((f) => {
                  const utilized = utilizedByFacility.get(f.id) ?? 0;
                  const available = f.total_limit - utilized;
                  const pct = f.total_limit > 0 ? Math.min(100, (utilized / f.total_limit) * 100) : 0;
                  const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';
                  const active = selectedFacility === f.id;
                  return (
                    <tr
                      key={f.id}
                      onClick={() => setSelectedFacility(active ? null : f.id)}
                      className={`cursor-pointer transition ${active ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}
                    >
                      <td className="min-w-[220px] px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">{f.lender_name}</span>
                          <span className="text-xs text-slate-500">{pct.toFixed(1)}%</span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(f.total_limit, f.currency)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-amber-700">{fmtMoney(utilized, f.currency)}</td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${available < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                        {fmtMoney(available, f.currency)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(outstandingByFacility.get(f.id) ?? 0, f.currency)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{f.admin_fee_rate.toFixed(2)}%</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{fmtMoney(marginByFacility.get(f.id) ?? 0, f.currency)}</td>
                      {canWrite && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            className={btnDangerGhost}
                            title={(drawdownCount.get(f.id) ?? 0) > 0 ? 'Has drawdowns' : 'Delete facility'}
                            disabled={(drawdownCount.get(f.id) ?? 0) > 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              void deleteFacility(f);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile: lender summary cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {facilities.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-400">No credit facilities yet.</p>
          ) : (
            facilities.map((f) => {
              const utilized = utilizedByFacility.get(f.id) ?? 0;
              const available = f.total_limit - utilized;
              const pct = f.total_limit > 0 ? Math.min(100, (utilized / f.total_limit) * 100) : 0;
              const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';
              const active = selectedFacility === f.id;
              return (
                <div
                  key={f.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedFacility(active ? null : f.id)}
                  className={`space-y-3 px-4 py-4 transition ${active ? 'bg-emerald-50' : 'active:bg-slate-50'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 break-words text-base font-semibold text-slate-800">{f.lender_name}</p>
                    <span className="shrink-0 text-xs font-semibold text-slate-500">{pct.toFixed(1)}% used</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <MiniStat label="General Limit" value={fmtMoney(f.total_limit, f.currency)} />
                    <MiniStat label="Active Utilized" value={fmtMoney(utilized, f.currency)} tone="amber" />
                    <MiniStat label="Available Balance" value={fmtMoney(available, f.currency)} tone={available < 0 ? 'red' : 'green'} />
                    <MiniStat label="Profit Margin" value={fmtMoney(marginByFacility.get(f.id) ?? 0, f.currency)} />
                    <MiniStat label="Outstanding" value={fmtMoney(outstandingByFacility.get(f.id) ?? 0, f.currency)} />
                    <MiniStat label="Admin Fee" value={`${f.admin_fee_rate.toFixed(2)}%`} />
                  </div>
                  <p className="text-xs text-emerald-700">{active ? 'Showing this lender\'s drawdowns below · tap to clear' : 'Tap to filter drawdowns'}</p>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Drawdown form with 2-mode calculator */}
      {canWrite && facilities.length > 0 && (
        <form onSubmit={submitDrawdown} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
              <Calculator className="h-4 w-4 text-emerald-600" /> Record New Facility Drawdown
            </h2>
            <div className="grid w-full grid-cols-2 rounded-lg bg-slate-100 p-1 text-xs font-semibold sm:w-auto">
              <button
                type="button"
                onClick={() => setCalcMode('rate')}
                className={`rounded-md px-3 py-2 transition sm:py-1.5 ${calcMode === 'rate' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
              >
                A · By Duration &amp; Rate
              </button>
              <button
                type="button"
                onClick={() => setCalcMode('exact')}
                className={`rounded-md px-3 py-2 transition sm:py-1.5 ${calcMode === 'exact' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
              >
                B · By Repayment Value &amp; Date
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <label className={labelCls}>Lender</label>
              <select className={inputCls} value={facilityId} onChange={(e) => setFacilityId(e.target.value)} required>
                <option value="">— Select lender —</option>
                {facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.lender_name} ({f.currency})
                  </option>
                ))}
              </select>
              {formFacility && (
                <p className="mt-1 text-xs text-slate-500">Available: {fmtMoney(formAvailable, formFacility.currency)}</p>
              )}
            </div>
            <div>
              <label className={labelCls}>Grant Date</label>
              <input type="date" className={inputCls} value={grantDate} onChange={(e) => setGrantDate(e.target.value)} required />
            </div>
            <div>
              <label className={labelCls}>Principal Amount</label>
              <input type="number" min="0" step="0.01" className={inputCls} value={principal} onChange={(e) => setPrincipal(e.target.value)} placeholder="0.00" required />
            </div>

            {calcMode === 'rate' ? (
              <>
                <div>
                  <label className={labelCls}>Duration (Days)</label>
                  <input type="number" min="1" step="1" className={inputCls} value={durationInput} onChange={(e) => setDurationInput(e.target.value)} required />
                </div>
                <div>
                  <label className={labelCls}>Profit Rate (%)</label>
                  <input type="number" min="0" step="0.0001" className={inputCls} value={rateInput} onChange={(e) => setRateInput(e.target.value)} placeholder="e.g. 6.5" required />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className={labelCls}>Repayment Date</label>
                  <input type="date" className={inputCls} value={repaymentDateInput} onChange={(e) => setRepaymentDateInput(e.target.value)} required />
                </div>
                <div>
                  <label className={labelCls}>Repayment Amount</label>
                  <input type="number" min="0" step="0.01" className={inputCls} value={repaymentAmountInput} onChange={(e) => setRepaymentAmountInput(e.target.value)} placeholder="0.00" required />
                </div>
              </>
            )}

            <div className="md:col-span-3 lg:col-span-6">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 sm:grid-cols-3 lg:grid-cols-5">
                <CalcCell label="Repayment Date" value={calc.repaymentDate ? fmtDate(calc.repaymentDate) : '—'} auto={calcMode === 'rate'} />
                <CalcCell label="Duration" value={`${calc.durationDays} days`} auto={calcMode === 'exact'} />
                <CalcCell
                  label="Profit Rate"
                  value={calc.profitRate === null ? '—' : `${calc.profitRate.toFixed(calcMode === 'rate' ? 2 : 4)}%`}
                  auto={calcMode === 'exact'}
                />
                <CalcCell label="Profit Margin" value={fmtMoney(calc.margin, cur)} auto danger={calc.margin < 0} />
                <CalcCell label="Repayment Amount" value={fmtMoney(calc.repaymentAmount, cur)} auto={calcMode === 'rate'} strong />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {calcMode === 'rate'
                  ? 'Profit Margin = Principal × (Rate ÷ 100) × (Days ÷ 360). Repayment Date = Grant Date + Days.'
                  : 'Duration = Repayment Date − Grant Date. Profit Margin = Repayment Amount − Principal. Rate shown is the implied annual rate (360-day basis).'}
              </p>
            </div>

            <div className="md:col-span-2 lg:col-span-5">
              <label className={labelCls}>Notes</label>
              <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
            </div>
            <div className="flex items-end">
              <button type="submit" className={`${btnPrimary} w-full`} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Drawdown
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Drawdowns table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <Banknote className="h-4 w-4 text-emerald-600" /> Facility Drawdowns
            {selectedFacility && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                {facilityById.get(selectedFacility)?.lender_name ?? ''}
              </span>
            )}
            <span className="text-slate-400">({visibleDrawdowns.length})</span>
          </h2>
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Lender</th>
                <th className="px-4 py-3">Grant Date</th>
                <th className="px-4 py-3 text-right">Principal</th>
                <th className="px-4 py-3 text-right">Rate</th>
                <th className="px-4 py-3 text-right">Duration</th>
                <th className="px-4 py-3">Repayment Date</th>
                <th className="px-4 py-3 text-right">Repayment Value</th>
                <th className="px-4 py-3 text-right">Paid So Far</th>
                <th className="px-4 py-3 text-right">Remaining Balance</th>
                <th className="px-4 py-3 text-right">Profit Margin</th>
                <th className="px-4 py-3 text-right">Utilized</th>
                <th className="px-4 py-3">Status</th>
                {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleDrawdowns.length === 0 ? (
                <EmptyRow colSpan={canWrite ? 13 : 12} text="No drawdowns to display." />
              ) : (
                visibleDrawdowns.map((d) => {
                  const f = facilityById.get(d.facility_id);
                  const c = f?.currency;
                  const margin = d.repayment_amount - d.principal_amount;
                  const duration = d.duration_days ?? daysBetween(d.grant_date, d.repayment_date);
                  const remaining = drawdownRemaining(d);
                  const paidSoFar = d.is_repaid ? d.repayment_amount : Math.min(d.repaid_amount, d.repayment_amount);
                  const daysToRepay = daysBetween(todayISO(), d.repayment_date);
                  const rate = d.profit_rate ?? impliedRate(d.principal_amount, d.repayment_amount, duration);
                  const progress = d.repayment_amount > 0 ? Math.min(100, (paidSoFar / d.repayment_amount) * 100) : 0;
                  return (
                    <tr key={d.id} className={`hover:bg-slate-50 ${d.is_repaid ? 'text-slate-400' : ''}`}>
                      <td className="whitespace-nowrap px-4 py-3 font-medium" title={d.notes || undefined}>
                        {f?.lender_name ?? '—'}
                        {d.notes && <p className="max-w-[180px] truncate text-xs font-normal text-slate-400">{d.notes}</p>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">{fmtDate(d.grant_date)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(d.principal_amount, c)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{rate === null ? '—' : `${rate.toFixed(2)}%`}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{duration} days</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {fmtDate(d.repayment_date)}
                        {!d.is_repaid && daysToRepay < 0 && <span className="ml-2 text-xs font-semibold text-red-600">overdue</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(d.repayment_amount, c)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {fmtMoney(paidSoFar, c)}
                        <div className="ml-auto mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                        </div>
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${remaining > 0 ? 'text-slate-800' : ''}`}>
                        {fmtMoney(remaining, c)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(margin, c)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-amber-700">{fmtMoney(drawdownUtilized(d), c)}</td>
                      <td className="px-4 py-3">
                        {d.is_repaid ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Repaid
                          </span>
                        ) : d.repaid_amount > 0 ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700">
                            <CircleDollarSign className="h-3 w-3" /> Partially Repaid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                            <CalendarClock className="h-3 w-3" /> Active
                          </span>
                        )}
                      </td>
                      {canWrite && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {d.is_repaid ? (
                              <button
                                type="button"
                                disabled={busyId === d.id}
                                onClick={() => void reopenDrawdown(d)}
                                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                              >
                                {busyId === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                                Reopen
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyId === d.id}
                                onClick={() => setDeductionTarget(d)}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                              >
                                <Banknote className="h-3.5 w-3.5" /> Record Deduction / Partial Repay
                              </button>
                            )}
                            {!d.is_repaid && (
                              <button
                                type="button"
                                disabled={busyId === d.id}
                                onClick={() => void markRepaid(d)}
                                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                              >
                                {busyId === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                                Mark Repaid
                              </button>
                            )}
                            <button
                              type="button"
                              className={btnDangerGhost}
                              disabled={busyId === d.id}
                              onClick={() => void deleteDrawdown(d)}
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile: drawdown cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {visibleDrawdowns.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-400">No drawdowns to display.</p>
          ) : (
            visibleDrawdowns.map((d) => {
              const f = facilityById.get(d.facility_id);
              const c = f?.currency;
              const remaining = drawdownRemaining(d);
              const paidSoFar = d.is_repaid ? d.repayment_amount : Math.min(d.repaid_amount, d.repayment_amount);
              const progress = d.repayment_amount > 0 ? Math.min(100, (paidSoFar / d.repayment_amount) * 100) : 0;
              const duration = d.duration_days ?? daysBetween(d.grant_date, d.repayment_date);
              const overdue = !d.is_repaid && daysBetween(todayISO(), d.repayment_date) < 0;
              return (
                <div key={d.id} className={`space-y-3 px-4 py-4 ${d.is_repaid ? 'opacity-70' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-base font-semibold text-slate-800">{f?.lender_name ?? '—'}</p>
                      {d.notes && <p className="break-words text-xs text-slate-500">{d.notes}</p>}
                    </div>
                    {d.is_repaid ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Repaid
                      </span>
                    ) : d.repaid_amount > 0 ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700">
                        <CircleDollarSign className="h-3 w-3" /> Partial
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                        <CalendarClock className="h-3 w-3" /> Active
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <MiniStat label="Grant Date" value={fmtDate(d.grant_date)} />
                    <MiniStat label="Repayment Date" value={fmtDate(d.repayment_date)} tone={overdue ? 'red' : undefined} />
                    <MiniStat label="Principal" value={fmtMoney(d.principal_amount, c)} />
                    <MiniStat label="Repayment Value" value={fmtMoney(d.repayment_amount, c)} />
                    <MiniStat label="Paid So Far" value={fmtMoney(paidSoFar, c)} tone="green" />
                    <MiniStat label="Remaining" value={fmtMoney(remaining, c)} tone={remaining > 0 ? 'strong' : undefined} />
                  </div>
                  <div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {duration} days · margin {fmtMoney(d.repayment_amount - d.principal_amount, c)}
                      {overdue && <span className="font-semibold text-red-600"> · overdue</span>}
                    </p>
                  </div>
                  {canWrite && (
                    <div className="grid grid-cols-2 gap-2">
                      {d.is_repaid ? (
                        <button
                          type="button"
                          className={`${btnSecondary} col-span-2 min-h-[44px]`}
                          disabled={busyId === d.id}
                          onClick={() => void reopenDrawdown(d)}
                        >
                          <RotateCcw className="h-4 w-4" /> Reopen
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className={`${btnPrimary} col-span-2 min-h-[44px]`}
                            disabled={busyId === d.id}
                            onClick={() => setDeductionTarget(d)}
                          >
                            <Banknote className="h-4 w-4" /> Record Deduction
                          </button>
                          <button
                            type="button"
                            className={`${btnSecondary} min-h-[44px]`}
                            disabled={busyId === d.id}
                            onClick={() => void markRepaid(d)}
                          >
                            {busyId === d.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Mark Repaid
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className={`${btnSecondary} min-h-[44px] text-red-600 hover:bg-red-50 ${d.is_repaid ? 'col-span-2' : ''}`}
                        disabled={busyId === d.id}
                        onClick={() => void deleteDrawdown(d)}
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {showAddFacility && (
        <AddFacilityModal companyId={companyId} onClose={() => setShowAddFacility(false)} reload={reload} notify={notify} />
      )}

      {deductionTarget && (
        <DeductionModal
          drawdown={deductionTarget}
          facility={facilityById.get(deductionTarget.facility_id) ?? null}
          hasLinkedPayable={(linkedPayableCount.get(deductionTarget.id) ?? 0) > 0}
          onClose={() => setDeductionTarget(null)}
          reload={reload}
          notify={notify}
        />
      )}
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: 'green' | 'red' | 'amber' | 'strong' }) {
  const toneCls =
    tone === 'green'
      ? 'text-emerald-700'
      : tone === 'red'
        ? 'text-red-600'
        : tone === 'amber'
          ? 'text-amber-700'
          : tone === 'strong'
            ? 'font-bold text-slate-900'
            : 'text-slate-800';
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`break-words font-semibold ${toneCls}`}>{value}</p>
    </div>
  );
}

function CalcCell({
  label,
  value,
  auto = false,
  strong = false,
  danger = false,
}: {
  label: string;
  value: string;
  auto?: boolean;
  strong?: boolean;
  danger?: boolean;
}) {
  return (
    <div>
      <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
        {auto && <span className="rounded bg-emerald-100 px-1 text-[9px] font-bold text-emerald-700">AUTO</span>}
      </p>
      <p className={`text-sm ${strong ? 'font-bold' : 'font-semibold'} ${danger ? 'text-red-600' : 'text-slate-800'}`}>{value}</p>
    </div>
  );
}

/* Partial repayment / deduction against a facility drawdown */
function DeductionModal({
  drawdown,
  facility,
  hasLinkedPayable,
  onClose,
  reload,
  notify,
}: {
  drawdown: Drawdown;
  facility: Facility | null;
  hasLinkedPayable: boolean;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const c = facility?.currency;
  const remaining = drawdownRemaining(drawdown);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const value = round2(num(amount));
  const newRepaid = round2(Math.min(drawdown.repayment_amount, drawdown.repaid_amount + value));
  const willClose = newRepaid >= drawdown.repayment_amount - 0.005;
  const releaseNow = round2(
    drawdownUtilized(drawdown) - drawdownUtilized({ ...drawdown, repaid_amount: newRepaid, is_repaid: willClose }),
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (value <= 0) {
      notify('Deduction amount must be greater than zero.', 'error');
      return;
    }
    if (value > remaining + 0.005) {
      notify(`Deduction exceeds the remaining balance (${fmtMoney(remaining, c)}).`, 'error');
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from('facility_drawdowns')
      .update({ repaid_amount: newRepaid, is_repaid: willClose })
      .eq('id', drawdown.id);
    if (error) {
      setBusy(false);
      notify(`Could not record deduction: ${error.message}`, 'error');
      return;
    }
    // Keep the linked unified-schedule row in step with the drawdown.
    if (hasLinkedPayable) {
      const { error: pErr } = await supabase
        .from('payables')
        .update({ paid_amount: newRepaid, status: computeStatus(drawdown.repayment_amount, newRepaid) })
        .eq('drawdown_id', drawdown.id);
      if (pErr) notify(`Deduction recorded, but the linked payment could not be updated: ${pErr.message}`, 'error');
    }
    setBusy(false);
    await reload();
    notify(
      willClose
        ? 'Drawdown fully repaid — principal released to the facility limit.'
        : `Deduction recorded. ${fmtMoney(releaseNow, c)} of principal released to the facility limit.`,
    );
    onClose();
  };

  return (
    <Modal title="Record Deduction / Partial Repay" icon={<Banknote className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Lender</span>
            <span className="font-semibold">{facility?.lender_name ?? '—'}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Repayment Date</span>
            <span>{fmtDate(drawdown.repayment_date)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Principal</span>
            <span>{fmtMoney(drawdown.principal_amount, c)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Repayment Value</span>
            <span>{fmtMoney(drawdown.repayment_amount, c)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Paid So Far</span>
            <span>{fmtMoney(drawdown.repaid_amount, c)}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2">
            <span className="font-semibold text-slate-600">Remaining Balance</span>
            <span className="font-bold text-slate-800">{fmtMoney(remaining, c)}</span>
          </div>
        </div>

        <div>
          <label className={labelCls}>Deduction Amount{c ? ` (${c})` : ''}</label>
          <div className="flex gap-2">
            <input
              type="number"
              min="0.01"
              step="0.01"
              max={remaining}
              className={inputCls}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
              autoFocus
            />
            <button type="button" className={btnSecondary} onClick={() => setAmount(String(remaining))}>
              Full
            </button>
          </div>
          {value > 0 && value <= remaining + 0.005 && (
            <p className="mt-1 text-xs text-slate-500">
              After this deduction: remaining {fmtMoney(round2(drawdown.repayment_amount - newRepaid), c)} · principal released{' '}
              {fmtMoney(releaseNow, c)}
              {willClose && ' · drawdown will be closed as Repaid'}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Record Deduction
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AddFacilityModal({
  companyId,
  onClose,
  reload,
  notify,
}: {
  companyId: string;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const [lender, setLender] = useState('');
  const [limit, setLimit] = useState('');
  const [fee, setFee] = useState('');
  const [currency, setCurrency] = useState<Currency>('SAR');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const totalLimit = round2(num(limit));
    if (!lender.trim() || totalLimit <= 0) {
      notify('Lender name and a positive limit are required.', 'error');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('credit_facilities').insert({
      company_id: companyId,
      lender_name: lender.trim(),
      total_limit: totalLimit,
      admin_fee_rate: num(fee),
      currency,
    });
    setBusy(false);
    if (error) {
      notify(`Could not add facility: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify('Credit facility added.');
    onClose();
  };

  return (
    <Modal title="Add Credit Facility" icon={<Landmark className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Lender Name</label>
          <input className={inputCls} value={lender} onChange={(e) => setLender(e.target.value)} required />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>General Limit</label>
            <input type="number" min="0" step="0.01" className={inputCls} value={limit} onChange={(e) => setLimit(e.target.value)} required />
          </div>
          <div>
            <label className={labelCls}>Currency</label>
            <select className={inputCls} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls}>Admin Fee (%)</label>
          <input type="number" min="0" step="0.001" className={inputCls} value={fee} onChange={(e) => setFee(e.target.value)} placeholder="e.g. 1.5" />
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Save Facility
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Admin panel                                                         */
/* ------------------------------------------------------------------ */

function AdminPanel({
  companies,
  currentUserId,
  onClose,
  onCompaniesChanged,
  onProfilesChanged,
  notify,
}: {
  companies: Company[];
  currentUserId: string;
  onClose: () => void;
  onCompaniesChanged: () => Promise<void>;
  onProfilesChanged: () => Promise<void>;
  notify: Notify;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { role: Role; company_id: string }>>({});
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoadingUsers(true);
    const { data, error } = await supabase.from('profiles').select('*').order('email');
    setLoadingUsers(false);
    if (error) {
      notify(`Failed to load users: ${error.message}`, 'error');
      return;
    }
    const list = ((data ?? []) as Row[]).map(mapProfile);
    setProfiles(list);
    setDrafts(Object.fromEntries(list.map((p) => [p.id, { role: p.role, company_id: p.company_id ?? '' }])));
  }, [notify]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const createCompany = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('companies').insert({ name: name.trim(), code: code.trim().toUpperCase() || null });
    setBusy(false);
    if (error) {
      notify(`Could not create company: ${error.message}`, 'error');
      return;
    }
    setName('');
    setCode('');
    await onCompaniesChanged();
    notify('Company created.');
  };

  const saveUser = async (p: Profile) => {
    const draft = drafts[p.id];
    if (!draft) return;
    if (p.id === currentUserId && draft.role !== 'Admin') {
      if (!window.confirm('You are removing your own Admin role. You will lose access to this panel. Continue?')) return;
    }
    setSavingId(p.id);
    const { error } = await supabase
      .from('profiles')
      .update({ role: draft.role, company_id: draft.company_id || null })
      .eq('id', p.id);
    setSavingId(null);
    if (error) {
      notify(`Could not update user: ${error.message}`, 'error');
      return;
    }
    notify(`Updated ${p.email || p.full_name}.`);
    await loadProfiles();
    if (p.id === currentUserId) await onProfilesChanged();
  };

  return (
    <Modal title="Admin Panel" icon={<Settings2 className="h-5 w-5 text-emerald-600" />} onClose={onClose} wide>
      <section className="mb-6">
        <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700">
          <Building2 className="h-4 w-4 text-emerald-600" /> Companies
        </h4>
        <form onSubmit={createCompany} className="mb-3 grid gap-2 sm:grid-cols-[1fr_140px_auto]">
          <input className={inputCls} placeholder="Company name" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className={inputCls} placeholder="Code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="submit" className={btnPrimary} disabled={busy || !name.trim()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {companies.length === 0 && <p className="text-sm text-slate-400">No companies yet.</p>}
          {companies.map((c) => (
            <span key={c.id} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
              <Building2 className="h-3 w-3" /> {c.name}
              {c.code && <span className="text-slate-400">· {c.code}</span>}
            </span>
          ))}
        </div>
      </section>

      <section>
        <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700">
          <Users className="h-4 w-4 text-emerald-600" /> Users &amp; Roles
        </h4>
        <div className="rounded-lg border border-slate-200 sm:max-h-[50vh] sm:overflow-auto">
          <div className="sticky top-0 hidden grid-cols-[minmax(0,1fr)_140px_200px_96px] gap-3 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid">
            <span>User</span>
            <span>Role</span>
            <span>Company</span>
            <span />
          </div>
          {loadingUsers ? (
            <div className="px-3 py-6 text-center">
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-emerald-600" />
            </div>
          ) : profiles.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-slate-400">No users found.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {profiles.map((p) => {
                const draft = drafts[p.id] ?? { role: p.role, company_id: p.company_id ?? '' };
                const dirty = draft.role !== p.role || (draft.company_id || null) !== p.company_id;
                return (
                  <div
                    key={p.id}
                    className="grid grid-cols-1 gap-2 px-3 py-3 sm:grid-cols-2 md:grid-cols-[minmax(0,1fr)_140px_200px_96px] md:items-center md:gap-3 md:py-2"
                  >
                    <div className="min-w-0 sm:col-span-2 md:col-span-1">
                      <p className="truncate font-medium text-slate-800">{p.full_name || '—'}</p>
                      <p className="truncate text-xs text-slate-500">{p.email}</p>
                    </div>
                    <div>
                      <label className={`${labelCls} md:hidden`}>Role</label>
                      <select
                        className={inputCls}
                        value={draft.role}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [p.id]: { ...draft, role: e.target.value as Role } }))}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={`${labelCls} md:hidden`}>Company</label>
                      <select
                        className={inputCls}
                        value={draft.company_id}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [p.id]: { ...draft, company_id: e.target.value } }))}
                      >
                        <option value="">— Unassigned —</option>
                        {companies.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      className={`${btnPrimary} w-full sm:col-span-2 md:col-span-1`}
                      disabled={!dirty || savingId === p.id}
                      onClick={() => void saveUser(p)}
                    >
                      {savingId === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      Save
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Note: permissions are enforced by Supabase Row Level Security. Admins need RLS policies that allow reading and updating all profiles.
        </p>
      </section>
    </Modal>
  );
}

