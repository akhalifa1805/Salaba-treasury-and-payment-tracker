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
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Filter,
  Landmark,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  Shield,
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
  notes: str(r.notes),
  created_by: strOrNull(r.created_by),
});

/* ------------------------------------------------------------------ */
/* Shared UI primitives                                                */
/* ------------------------------------------------------------------ */

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:bg-slate-100';
const labelCls = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50';
const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';
const btnDangerGhost =
  'inline-flex items-center justify-center rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40';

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
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={onClose}
    >
      <div
        className={`w-full ${wide ? 'max-w-4xl' : 'max-w-md'} rounded-2xl bg-white shadow-2xl`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-800">
            {icon}
            {title}
          </h3>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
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
      if (!d.is_repaid) map.set(d.facility_id, (map.get(d.facility_id) ?? 0) + d.principal_amount);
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

  const currentCompany = companies.find((c) => c.id === companyId) ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-800">Salaba Treasury &amp; Payments Tracker</h1>
              <p className="text-xs text-slate-500">{currentCompany ? currentCompany.name : 'No company selected'}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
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
              <p className="text-sm font-medium leading-tight">{profile.full_name || profile.email}</p>
              <p className="text-xs text-slate-500">{profile.role}</p>
            </div>
            <button type="button" className={btnSecondary} onClick={() => void supabase.auth.signOut()} title="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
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

            <div className="mb-4 mt-6 flex gap-1 border-b border-slate-200">
              <TabButton active={tab === 'payables'} onClick={() => setTab('payables')} icon={<Wallet className="h-4 w-4" />}>
                Accounts Payable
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
          className={`fixed bottom-5 right-5 z-[60] flex max-w-sm items-start gap-2 rounded-xl px-4 py-3 text-sm text-white shadow-xl ${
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
      className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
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
        <p className="mt-2 text-2xl font-bold text-slate-800">{fmtMoney(availableCredit, 'SAR')}</p>
        <p className="mt-1 text-xs text-slate-500">Across all lenders (SAR equivalent)</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payables Due ≤ 30 Days</p>
          <CalendarClock className="h-5 w-5 text-amber-500" />
        </div>
        <p className="mt-2 text-2xl font-bold text-slate-800">{fmtMoney(upcoming, 'SAR')}</p>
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
        <p className={`mt-2 text-2xl font-bold ${surplus ? 'text-emerald-700' : 'text-red-700'}`}>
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
/* Tab 1 — Accounts Payable                                            */
/* ------------------------------------------------------------------ */

function PayablesTab({
  companyId,
  userId,
  canWrite,
  payees,
  categories,
  payables,
  reload,
  notify,
}: {
  companyId: string;
  userId: string;
  canWrite: boolean;
  payees: NamedItem[];
  categories: NamedItem[];
  payables: Payable[];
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

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payables
      .filter((p) => (hidePaid ? p.status !== 'Paid' : true))
      .filter((p) => {
        if (!q) return true;
        const hay = [
          payeeName.get(p.payee_id ?? '') ?? '',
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
  }, [payables, hidePaid, search, payeeName, categoryName]);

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
        <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-700">
            <Plus className="h-4 w-4 text-emerald-600" /> New Payable
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
                <select className={`${inputCls} w-24`} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <Wallet className="h-4 w-4 text-emerald-600" /> Payables ({visible.length})
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className={`${inputCls} w-64 pl-8`} placeholder="Search payee, category, description…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={hidePaid} onChange={(e) => setHidePaid(e.target.checked)} />
              <Filter className="h-3.5 w-3.5" /> Hide Paid Items (Unpaid/Partial Only)
            </label>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Countdown</th>
                <th className="px-4 py-3">Payee</th>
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
                <EmptyRow colSpan={canWrite ? 10 : 9} text="No payables to display." />
              ) : (
                visible.map((p) => {
                  const outstanding = Math.max(0, p.total_amount - p.paid_amount);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{fmtDate(p.due_date)}</td>
                      <td className="px-4 py-3">
                        <CountdownBadge dueDate={p.due_date} status={p.status} />
                      </td>
                      <td className="px-4 py-3">{payeeName.get(p.payee_id ?? '') ?? '—'}</td>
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
                            <button type="button" className={btnDangerGhost} onClick={() => void deletePayable(p)} title="Delete">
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
          payeeLabel={payeeName.get(payTarget.payee_id ?? '') ?? '—'}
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
                className={`flex cursor-pointer items-center justify-between px-3 py-1.5 text-sm hover:bg-emerald-50 ${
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

/* Partial / full payment modal (auto-generates the next recurring payable) */
function PaymentModal({
  payable,
  payeeLabel,
  userId,
  onClose,
  reload,
  notify,
}: {
  payable: Payable;
  payeeLabel: string;
  userId: string;
  onClose: () => void;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const outstanding = round2(Math.max(0, payable.total_amount - payable.paid_amount));
  const [mode, setMode] = useState<'full' | 'partial'>('full');
  const [amount, setAmount] = useState(String(outstanding));
  const [busy, setBusy] = useState(false);

  const payNow = mode === 'full' ? outstanding : round2(num(amount));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (payNow <= 0) {
      notify('Payment amount must be greater than zero.', 'error');
      return;
    }
    if (payNow > outstanding + 0.005) {
      notify('Payment exceeds the outstanding balance.', 'error');
      return;
    }
    setBusy(true);
    const newPaid = round2(Math.min(payable.total_amount, payable.paid_amount + payNow));
    const newStatus = computeStatus(payable.total_amount, newPaid);

    const { error } = await supabase
      .from('payables')
      .update({ paid_amount: newPaid, status: newStatus })
      .eq('id', payable.id);
    if (error) {
      setBusy(false);
      notify(`Payment failed: ${error.message}`, 'error');
      return;
    }

    let message = newStatus === 'Paid' ? 'Payable fully paid.' : 'Partial payment recorded.';
    if (newStatus === 'Paid' && payable.is_recurring && payable.recurring_interval) {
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
      });
      if (recErr) {
        notify(`Paid, but the next recurring payable could not be created: ${recErr.message}`, 'error');
        setBusy(false);
        await reload();
        onClose();
        return;
      }
      message += ` Next ${payable.recurring_interval.toLowerCase()} payable scheduled for ${fmtDate(nextDue)}.`;
    }

    setBusy(false);
    await reload();
    notify(message);
    onClose();
  };

  return (
    <Modal title="Record Payment" icon={<CircleDollarSign className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Payee</span>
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
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Already Paid</span>
            <span>{fmtMoney(payable.paid_amount, payable.currency)}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2">
            <span className="font-semibold text-slate-600">Outstanding</span>
            <span className="font-bold text-slate-800">{fmtMoney(outstanding, payable.currency)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('full');
              setAmount(String(outstanding));
            }}
            className={`rounded-md py-1.5 transition ${mode === 'full' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
          >
            Full Payment
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('partial');
              setAmount('');
            }}
            className={`rounded-md py-1.5 transition ${mode === 'partial' ? 'bg-white text-slate-800 shadow' : 'text-slate-500'}`}
          >
            Partial Payment
          </button>
        </div>

        <div>
          <label className={labelCls}>Payment Amount ({payable.currency})</label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            max={outstanding}
            className={inputCls}
            value={mode === 'full' ? String(outstanding) : amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={mode === 'full'}
            required
          />
          {mode === 'partial' && payNow > 0 && payNow <= outstanding && (
            <p className="mt-1 text-xs text-slate-500">Remaining after payment: {fmtMoney(round2(outstanding - payNow), payable.currency)}</p>
          )}
        </div>

        {payable.is_recurring && payable.recurring_interval && (
          <p className="flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-700">
            <RotateCcw className="h-4 w-4" />
            Recurring ({payable.recurring_interval}): the next payable will be created automatically once this one is fully paid.
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Confirm Payment
          </button>
        </div>
      </form>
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
  utilizedByFacility,
  reload,
  notify,
}: {
  companyId: string;
  userId: string;
  canWrite: boolean;
  facilities: Facility[];
  drawdowns: Drawdown[];
  utilizedByFacility: Map<string, number>;
  reload: () => Promise<void>;
  notify: Notify;
}) {
  const [selectedFacility, setSelectedFacility] = useState<string | null>(null);
  const [showAddFacility, setShowAddFacility] = useState(false);

  // Drawdown form
  const [facilityId, setFacilityId] = useState('');
  const [grantDate, setGrantDate] = useState(todayISO());
  const [principal, setPrincipal] = useState('');
  const [repaymentDate, setRepaymentDate] = useState(addDays(todayISO(), 90));
  const [repaymentAmount, setRepaymentAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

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

  const drawdownCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drawdowns) map.set(d.facility_id, (map.get(d.facility_id) ?? 0) + 1);
    return map;
  }, [drawdowns]);

  const visibleDrawdowns = useMemo(
    () =>
      drawdowns
        .filter((d) => (selectedFacility ? d.facility_id === selectedFacility : true))
        .sort((a, b) => (a.repayment_date < b.repayment_date ? -1 : a.repayment_date > b.repayment_date ? 1 : 0)),
    [drawdowns, selectedFacility],
  );

  const formFacility = facilityById.get(facilityId) ?? null;
  const formAvailable = formFacility ? formFacility.total_limit - (utilizedByFacility.get(formFacility.id) ?? 0) : 0;
  const previewMargin = round2(num(repaymentAmount) - num(principal));
  const previewDuration = grantDate && repaymentDate ? daysBetween(grantDate, repaymentDate) : 0;

  const submitDrawdown = async (e: FormEvent) => {
    e.preventDefault();
    const p = round2(num(principal));
    const r = round2(num(repaymentAmount));
    if (!formFacility) {
      notify('Please select a lender.', 'error');
      return;
    }
    if (p <= 0) {
      notify('Principal amount must be greater than zero.', 'error');
      return;
    }
    if (r < p) {
      notify('Repayment amount cannot be less than the principal.', 'error');
      return;
    }
    if (!grantDate || !repaymentDate || daysBetween(grantDate, repaymentDate) <= 0) {
      notify('Repayment date must be after the grant date.', 'error');
      return;
    }
    if (p > formAvailable + 0.005) {
      notify(`Principal exceeds the available balance (${fmtMoney(formAvailable, formFacility.currency)}).`, 'error');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('facility_drawdowns').insert({
      company_id: companyId,
      facility_id: formFacility.id,
      grant_date: grantDate,
      principal_amount: p,
      repayment_date: repaymentDate,
      repayment_amount: r,
      is_repaid: false,
      notes: notes.trim(),
      created_by: userId,
    });
    setSaving(false);
    if (error) {
      notify(`Could not save drawdown: ${error.message}`, 'error');
      return;
    }
    setPrincipal('');
    setRepaymentAmount('');
    setNotes('');
    await reload();
    notify('Drawdown added.');
  };

  const toggleRepaid = async (d: Drawdown) => {
    setTogglingId(d.id);
    const { error } = await supabase.from('facility_drawdowns').update({ is_repaid: !d.is_repaid }).eq('id', d.id);
    setTogglingId(null);
    if (error) {
      notify(`Update failed: ${error.message}`, 'error');
      return;
    }
    await reload();
    notify(d.is_repaid ? 'Drawdown reopened — principal re-utilized.' : 'Drawdown marked repaid — principal released to the lender limit.');
  };

  const deleteDrawdown = async (d: Drawdown) => {
    if (!window.confirm('Delete this drawdown? This cannot be undone.')) return;
    const { error } = await supabase.from('facility_drawdowns').delete().eq('id', d.id);
    if (error) {
      notify(`Could not delete drawdown: ${error.message}`, 'error');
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

  return (
    <div className="space-y-6">
      {/* Lender summary */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <Landmark className="h-4 w-4 text-emerald-600" /> Lender Summary
          </h2>
          <div className="flex items-center gap-2">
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
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Lender</th>
                <th className="px-4 py-3 text-right">General Limit</th>
                <th className="px-4 py-3 text-right">Active Utilized</th>
                <th className="px-4 py-3 text-right">Available Balance</th>
                <th className="px-4 py-3 text-right">Admin Fee %</th>
                <th className="px-4 py-3 text-right">Total Profit Margin</th>
                {canWrite && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {facilities.length === 0 ? (
                <EmptyRow colSpan={canWrite ? 7 : 6} text="No credit facilities yet." />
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
      </div>

      {/* Drawdown form */}
      {canWrite && facilities.length > 0 && (
        <form onSubmit={submitDrawdown} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-700">
            <Plus className="h-4 w-4 text-emerald-600" /> New Drawdown
          </h2>
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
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
            <div>
              <label className={labelCls}>Repayment Date</label>
              <input type="date" className={inputCls} value={repaymentDate} onChange={(e) => setRepaymentDate(e.target.value)} required />
            </div>
            <div>
              <label className={labelCls}>Repayment Amount</label>
              <input type="number" min="0" step="0.01" className={inputCls} value={repaymentAmount} onChange={(e) => setRepaymentAmount(e.target.value)} placeholder="0.00" required />
            </div>
            <div className="md:col-span-2 lg:col-span-3">
              <label className={labelCls}>Notes</label>
              <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
            </div>
            <div className="flex items-end gap-4 text-xs text-slate-600 lg:col-span-2">
              <div>
                <p className={labelCls}>Profit Margin</p>
                <p className={`text-sm font-semibold ${previewMargin < 0 ? 'text-red-600' : 'text-slate-800'}`}>
                  {fmtMoney(previewMargin, formFacility?.currency)}
                </p>
              </div>
              <div>
                <p className={labelCls}>Duration</p>
                <p className="text-sm font-semibold text-slate-800">{previewDuration} days</p>
              </div>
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
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Lender</th>
                <th className="px-4 py-3">Grant Date</th>
                <th className="px-4 py-3 text-right">Principal</th>
                <th className="px-4 py-3">Repayment Date</th>
                <th className="px-4 py-3 text-right">Repayment Amount</th>
                <th className="px-4 py-3 text-right">Profit Margin</th>
                <th className="px-4 py-3 text-right">Duration</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notes</th>
                {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleDrawdowns.length === 0 ? (
                <EmptyRow colSpan={canWrite ? 10 : 9} text="No drawdowns to display." />
              ) : (
                visibleDrawdowns.map((d) => {
                  const f = facilityById.get(d.facility_id);
                  const cur = f?.currency;
                  const margin = d.repayment_amount - d.principal_amount;
                  const duration = daysBetween(d.grant_date, d.repayment_date);
                  const daysToRepay = daysBetween(todayISO(), d.repayment_date);
                  return (
                    <tr key={d.id} className={`hover:bg-slate-50 ${d.is_repaid ? 'text-slate-400' : ''}`}>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{f?.lender_name ?? '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3">{fmtDate(d.grant_date)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(d.principal_amount, cur)}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {fmtDate(d.repayment_date)}
                        {!d.is_repaid && daysToRepay < 0 && <span className="ml-2 text-xs font-semibold text-red-600">overdue</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{fmtMoney(d.repayment_amount, cur)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{fmtMoney(margin, cur)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{duration} days</td>
                      <td className="px-4 py-3">
                        {d.is_repaid ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Repaid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                            <CalendarClock className="h-3 w-3" /> Active
                          </span>
                        )}
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-slate-500" title={d.notes}>
                        {d.notes || '—'}
                      </td>
                      {canWrite && (
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={togglingId === d.id}
                              onClick={() => void toggleRepaid(d)}
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                                d.is_repaid
                                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {togglingId === d.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : d.is_repaid ? (
                                <RotateCcw className="h-3.5 w-3.5" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                              {d.is_repaid ? 'Reopen' : 'Mark Repaid'}
                            </button>
                            <button type="button" className={btnDangerGhost} onClick={() => void deleteDrawdown(d)} title="Delete">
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
      </div>

      {showAddFacility && (
        <AddFacilityModal companyId={companyId} onClose={() => setShowAddFacility(false)} reload={reload} notify={notify} />
      )}
    </div>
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
        <div className="grid grid-cols-2 gap-3">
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
        <div className="flex justify-end gap-2">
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
        <div className="max-h-[50vh] overflow-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="sticky top-0 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2">User</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Company</th>
                <th className="px-3 py-2 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingUsers ? (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin text-emerald-600" />
                  </td>
                </tr>
              ) : profiles.length === 0 ? (
                <EmptyRow colSpan={4} text="No users found." />
              ) : (
                profiles.map((p) => {
                  const draft = drafts[p.id] ?? { role: p.role, company_id: p.company_id ?? '' };
                  const dirty = draft.role !== p.role || (draft.company_id || null) !== p.company_id;
                  return (
                    <tr key={p.id}>
                      <td className="px-3 py-2">
                        <p className="font-medium text-slate-800">{p.full_name || '—'}</p>
                        <p className="text-xs text-slate-500">{p.email}</p>
                      </td>
                      <td className="px-3 py-2">
                        <select
                          className={inputCls}
                          value={draft.role}
                          onChange={(e) =>
                            setDrafts((prev) => ({ ...prev, [p.id]: { ...draft, role: e.target.value as Role } }))
                          }
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <select
                          className={inputCls}
                          value={draft.company_id}
                          onChange={(e) =>
                            setDrafts((prev) => ({ ...prev, [p.id]: { ...draft, company_id: e.target.value } }))
                          }
                        >
                          <option value="">— Unassigned —</option>
                          {companies.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          className={btnPrimary}
                          disabled={!dirty || savingId === p.id}
                          onClick={() => void saveUser(p)}
                        >
                          {savingId === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                          Save
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Note: permissions are enforced by Supabase Row Level Security. Admins need RLS policies that allow reading and updating all profiles.
        </p>
      </section>
    </Modal>
  );
}

