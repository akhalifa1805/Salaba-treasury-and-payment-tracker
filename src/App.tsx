/**
 * Salaba Treasury & Payments Tracker (treasury-v2)
 * Single-file React + TypeScript + Tailwind CSS + Supabase + lucide-react application.
 *
 * Environment variables (Vite):
 *   VITE_SUPABASE_URL
 *   VITE_SUPABASE_ANON_KEY
 *
 * Tables used: companies, profiles, treasury_entities, treasury_categories,
 * required_payments, bank_facilities, facility_drawdowns, individual_financiers,
 * individual_funding_tranches, individual_repayments (see treasury_v2_schema.sql).
 *
 * Security note: access control is enforced by Supabase RLS. Role checks in this
 * file only shape the UI (admin + customs can write; other roles are read-only).
 *
 * Developed by Ahmed Khalifa
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { createClient } from '@supabase/supabase-js';
import type { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Banknote,
  Bot,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Eye,
  EyeOff,
  FileSpreadsheet,
  HandCoins,
  Info,
  Landmark,
  Layers,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';

/* ================================================================== */
/* Supabase client + "Remember me" storage                              */
/* ================================================================== */

const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env;
const SUPABASE_URL = env.VITE_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY ?? '';
const IS_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const LS = {
  remember: 'salaba_tt_remember',
  email: 'salaba_tt_email',
  company: 'salaba_tt_company',
  analystOpen: 'salaba_tt_analyst_open',
  hidePaid: 'salaba_tt_hide_paid',
};

const safeGet = (store: Storage | undefined, k: string): string | null => {
  try {
    return store ? store.getItem(k) : null;
  } catch {
    return null;
  }
};
const safeSet = (store: Storage | undefined, k: string, v: string) => {
  try {
    store?.setItem(k, v);
  } catch {
    /* storage unavailable */
  }
};
const safeRemove = (store: Storage | undefined, k: string) => {
  try {
    store?.removeItem(k);
  } catch {
    /* storage unavailable */
  }
};
const local = typeof window !== 'undefined' ? window.localStorage : undefined;
const session_ = typeof window !== 'undefined' ? window.sessionStorage : undefined;

/** "Remember me" ON → auth session in localStorage (survives browser restart); OFF → sessionStorage (ends with the tab). */
const rememberEnabled = () => safeGet(local, LS.remember) !== '0';

const authStorage = {
  getItem: (key: string) => safeGet(local, key) ?? safeGet(session_, key),
  setItem: (key: string, value: string) => {
    if (rememberEnabled()) {
      safeSet(local, key, value);
      safeRemove(session_, key);
    } else {
      safeSet(session_, key, value);
      safeRemove(local, key);
    }
  },
  removeItem: (key: string) => {
    safeRemove(local, key);
    safeRemove(session_, key);
  },
};

const supabase = createClient(SUPABASE_URL || 'http://localhost:54321', SUPABASE_ANON_KEY || 'missing-anon-key', {
  auth: { storage: authStorage, persistSession: true, autoRefreshToken: true },
});

/** Table names in one place (rename here if your schema differs). */
const T = {
  companies: 'companies',
  profiles: 'profiles',
  entities: 'treasury_entities',
  categories: 'treasury_categories',
  payments: 'required_payments',
  facilities: 'bank_facilities',
  drawdowns: 'facility_drawdowns',
  financiers: 'individual_financiers',
  tranches: 'individual_funding_tranches',
  repayments: 'individual_repayments',
} as const;

/* ================================================================== */
/* Types                                                               */
/* ================================================================== */

type Role = 'admin' | 'logistics' | 'warehouse' | 'customs' | 'viewer';
type Currency = 'SAR' | 'USD' | 'EUR';
type PayStatus = 'pending' | 'partial' | 'paid';
type Interval = 'monthly' | 'quarterly' | 'yearly';
type LifeStatus = 'active' | 'settled';
type RepaymentType = 'principal' | 'profit';
type Row = Record<string, unknown>;
type Notify = (message: string, kind?: 'success' | 'error') => void;
type TabKey = 'payments' | 'facilities' | 'individual';

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  company_id: string | null;
}
interface Company {
  id: string;
  name: string;
  logo_url: string;
}
interface Named {
  id: string;
  company_id: string;
  name: string;
}
interface Payment {
  id: string;
  company_id: string;
  entity_id: string | null;
  category_id: string | null;
  description: string;
  total_amount: number;
  paid_amount: number;
  currency: Currency;
  due_date: string;
  status: PayStatus;
  is_recurring: boolean;
  recurring_interval: Interval | null;
  last_payment_date: string | null;
  notes: string;
}
interface Facility {
  id: string;
  company_id: string;
  bank_name: string;
  total_limit: number;
  currency: Currency;
  admin_fee_rate: number;
  profit_rate: number;
  notes: string;
}
interface Drawdown {
  id: string;
  company_id: string;
  facility_id: string;
  reference_no: string;
  purpose: string;
  amount: number;
  drawdown_date: string;
  maturity_date: string;
  status: LifeStatus;
  settled_at: string | null;
  notes: string;
}
interface Financier {
  id: string;
  company_id: string;
  name: string;
  phone: string;
  default_profit_rate: number;
  notes: string;
}
interface Tranche {
  id: string;
  company_id: string;
  financier_id: string;
  reference: string;
  funding_date: string;
  principal_amount: number;
  repaid_principal: number;
  profit_rate: number;
  currency: Currency;
  last_calc_date: string | null;
  accrued_profit_frozen: number;
  status: LifeStatus;
  settled_at: string | null;
  notes: string;
  created_at: string;
}
interface Repayment {
  id: string;
  company_id: string;
  financier_id: string;
  tranche_id: string | null;
  repayment_type: RepaymentType;
  amount: number;
  repayment_date: string;
  notes: string;
  created_at: string;
}

/* ================================================================== */
/* Generic helpers                                                     */
/* ================================================================== */

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const strOrNull = (v: unknown): string | null => (v === null || v === undefined || v === '' ? null : String(v));
const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : parseFloat(str(v));
  return Number.isFinite(n) ? n : 0;
};
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const dateOnly = (v: unknown) => str(v).slice(0, 10);
const dateOrNull = (v: unknown) => (strOrNull(v) ? dateOnly(v) : null);

const ROLES: Role[] = ['admin', 'logistics', 'warehouse', 'customs', 'viewer'];
const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  customs: 'Finance (Customs)',
  logistics: 'Logistics',
  warehouse: 'Warehouse',
  viewer: 'Viewer',
};
const CURRENCIES: Currency[] = ['SAR', 'USD', 'EUR'];
const INTERVALS: Interval[] = ['monthly', 'quarterly', 'yearly'];

/** Indicative FX to SAR used only for consolidated KPIs (amounts are stored in their own currency). */
const FX_TO_SAR: Record<Currency, number> = { SAR: 1, USD: 3.75, EUR: 4.1 };
const toSAR = (amount: number, c: Currency) => amount * FX_TO_SAR[c];

const asRole = (v: unknown): Role => {
  const r = str(v).trim().toLowerCase() as Role;
  return ROLES.includes(r) ? r : 'viewer';
};
const asCurrency = (v: unknown): Currency => {
  const c = str(v).trim().toUpperCase() as Currency;
  return CURRENCIES.includes(c) ? c : 'SAR';
};
const asInterval = (v: unknown): Interval | null => {
  const i = str(v).trim().toLowerCase() as Interval;
  return INTERVALS.includes(i) ? i : null;
};
const asPayStatus = (v: unknown): PayStatus => {
  const s = str(v).trim().toLowerCase();
  return s === 'paid' || s === 'partial' ? s : 'pending';
};
const asLife = (v: unknown): LifeStatus => (str(v).trim().toLowerCase() === 'settled' ? 'settled' : 'active');

const moneyFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtNum = (n: number) => moneyFmt.format(round2(n));
const fmtMoney = (n: number, c: string = 'SAR') => `${fmtNum(n)} ${c}`;
const fmtCompact = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toFixed(0);
};

/* ---------- Dates (ISO yyyy-mm-dd, calendar-day arithmetic in UTC) ---------- */

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const isoToUTC = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y || 1970, (m || 1) - 1, d || 1);
};
/** Whole days from a → b (positive when b is later). */
const daysBetween = (a: string, b: string) => Math.round((isoToUTC(b) - isoToUTC(a)) / 86_400_000);
const addDays = (iso: string, n: number) => new Date(isoToUTC(iso) + n * 86_400_000).toISOString().slice(0, 10);
const addInterval = (iso: string, interval: Interval) => {
  const [y, m, d] = iso.split('-').map(Number);
  const months = interval === 'monthly' ? 1 : interval === 'quarterly' ? 3 : 12;
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
};
const fmtDate = (iso: string | null) => {
  if (!iso) return '—';
  const d = new Date(isoToUTC(iso));
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

/* ================================================================== */
/* Row mappers                                                         */
/* ================================================================== */

const mapProfile = (r: Row): Profile => ({
  id: str(r.id),
  email: str(r.email),
  full_name: str(r.full_name),
  role: asRole(r.role),
  company_id: strOrNull(r.company_id),
});
const mapCompany = (r: Row): Company => ({ id: str(r.id), name: str(r.name), logo_url: str(r.logo_url) });
const mapNamed = (r: Row): Named => ({ id: str(r.id), company_id: str(r.company_id), name: str(r.name) });
const mapPayment = (r: Row): Payment => ({
  id: str(r.id),
  company_id: str(r.company_id),
  entity_id: strOrNull(r.entity_id),
  category_id: strOrNull(r.category_id),
  description: str(r.description),
  total_amount: num(r.total_amount),
  paid_amount: num(r.paid_amount),
  currency: asCurrency(r.currency),
  due_date: dateOnly(r.due_date),
  status: asPayStatus(r.status),
  is_recurring: Boolean(r.is_recurring),
  recurring_interval: asInterval(r.recurring_interval),
  last_payment_date: dateOrNull(r.last_payment_date),
  notes: str(r.notes),
});
const mapFacility = (r: Row): Facility => ({
  id: str(r.id),
  company_id: str(r.company_id),
  bank_name: str(r.bank_name),
  total_limit: num(r.total_limit),
  currency: asCurrency(r.currency),
  admin_fee_rate: num(r.admin_fee_rate),
  profit_rate: num(r.profit_rate),
  notes: str(r.notes),
});
const mapDrawdown = (r: Row): Drawdown => ({
  id: str(r.id),
  company_id: str(r.company_id),
  facility_id: str(r.facility_id),
  reference_no: str(r.reference_no),
  purpose: str(r.purpose),
  amount: num(r.amount),
  drawdown_date: dateOnly(r.drawdown_date),
  maturity_date: dateOnly(r.maturity_date),
  status: asLife(r.status),
  settled_at: dateOrNull(r.settled_at),
  notes: str(r.notes),
});
const mapFinancier = (r: Row): Financier => ({
  id: str(r.id),
  company_id: str(r.company_id),
  name: str(r.name),
  phone: str(r.phone),
  default_profit_rate: num(r.default_profit_rate),
  notes: str(r.notes),
});
const mapTranche = (r: Row): Tranche => ({
  id: str(r.id),
  company_id: str(r.company_id),
  financier_id: str(r.financier_id),
  reference: str(r.reference),
  funding_date: dateOnly(r.funding_date),
  principal_amount: num(r.principal_amount),
  repaid_principal: num(r.repaid_principal),
  profit_rate: num(r.profit_rate),
  currency: asCurrency(r.currency),
  last_calc_date: dateOrNull(r.last_calc_date),
  accrued_profit_frozen: num(r.accrued_profit_frozen),
  status: asLife(r.status),
  settled_at: dateOrNull(r.settled_at),
  notes: str(r.notes),
  created_at: str(r.created_at),
});
const mapRepayment = (r: Row): Repayment => ({
  id: str(r.id),
  company_id: str(r.company_id),
  financier_id: str(r.financier_id),
  tranche_id: strOrNull(r.tranche_id),
  repayment_type: str(r.repayment_type).toLowerCase() === 'profit' ? 'profit' : 'principal',
  amount: num(r.amount),
  repayment_date: dateOnly(r.repayment_date),
  notes: str(r.notes),
  created_at: str(r.created_at),
});

/* ================================================================== */
/* Treasury math                                                       */
/* ================================================================== */

const paymentRemaining = (p: Payment) => round2(Math.max(0, p.total_amount - p.paid_amount));
const derivePayStatus = (total: number, paid: number): PayStatus =>
  paid >= total - 0.004 ? 'paid' : paid > 0 ? 'partial' : 'pending';

/** Drawdown financing days and estimated profit (Amount × Rate% × Days / 360). */
const drawdownDays = (d: Drawdown) => Math.max(0, daysBetween(d.drawdown_date, d.maturity_date));
const drawdownProfit = (d: Drawdown, f: Facility | undefined) =>
  round2((d.amount * (f?.profit_rate ?? 0) * drawdownDays(d)) / 100 / 360);
const drawdownAdminFee = (d: Drawdown, f: Facility | undefined) => round2((d.amount * (f?.admin_fee_rate ?? 0)) / 100);

interface FacilityStats {
  used: number;
  available: number;
  activeCount: number;
  utilization: number;
}
const facilityStats = (f: Facility, drawdowns: Drawdown[]): FacilityStats => {
  const active = drawdowns.filter((d) => d.facility_id === f.id && d.status === 'active');
  const used = round2(active.reduce((s, d) => s + d.amount, 0));
  return {
    used,
    available: round2(f.total_limit - used),
    activeCount: active.length,
    utilization: f.total_limit > 0 ? used / f.total_limit : 0,
  };
};

/** Tranche: remaining principal, live accrual (365 basis) and total accrued profit as of `asOf`. */
const trancheRemaining = (t: Tranche) => round2(Math.max(0, t.principal_amount - t.repaid_principal));
const trancheAccrualStart = (t: Tranche) => t.last_calc_date ?? t.funding_date;
const liveAccrual = (t: Tranche, asOf: string) => {
  if (t.status === 'settled') return 0;
  const days = Math.max(0, daysBetween(trancheAccrualStart(t), asOf));
  return (trancheRemaining(t) * t.profit_rate * days) / 100 / 365;
};
const trancheAccrued = (t: Tranche, asOf: string) => round2(t.accrued_profit_frozen + liveAccrual(t, asOf));
const trancheElapsed = (t: Tranche, asOf: string) =>
  Math.max(0, daysBetween(t.funding_date, t.status === 'settled' && t.settled_at ? t.settled_at : asOf));

interface FinancierSummary {
  funded: number;
  repaidPrincipal: number;
  remaining: number;
  accrued: number;
  repaidProfit: number;
  netUnpaid: number;
  activeTranches: number;
  currency: Currency;
  mixedCurrency: boolean;
}
const summarizeFinancier = (fid: string, tranches: Tranche[], repayments: Repayment[], asOf: string): FinancierSummary => {
  const ts = tranches.filter((t) => t.financier_id === fid);
  const funded = ts.reduce((s, t) => s + t.principal_amount, 0);
  const repaidPrincipal = ts.reduce((s, t) => s + Math.min(t.repaid_principal, t.principal_amount), 0);
  const accrued = ts.reduce((s, t) => s + trancheAccrued(t, asOf), 0);
  const repaidProfit = repayments
    .filter((r) => r.financier_id === fid && r.repayment_type === 'profit')
    .reduce((s, r) => s + r.amount, 0);
  const currencies = new Set(ts.map((t) => t.currency));
  return {
    funded: round2(funded),
    repaidPrincipal: round2(repaidPrincipal),
    remaining: round2(ts.reduce((s, t) => s + trancheRemaining(t), 0)),
    accrued: round2(accrued),
    repaidProfit: round2(repaidProfit),
    netUnpaid: round2(accrued - repaidProfit),
    activeTranches: ts.filter((t) => t.status === 'active').length,
    currency: ts[0]?.currency ?? 'SAR',
    mixedCurrency: currencies.size > 1,
  };
};

/* ================================================================== */
/* Export helpers (CSV + Print/PDF)                                     */
/* ================================================================== */

type Cell = string | number;

const safeFilePart = (s: string) =>
  s
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 60) || 'Company';

const buildFileName = (company: string, report: string) => `Salaba_${safeFilePart(report)}_${safeFilePart(company)}_${todayISO()}`;

function downloadCSV(fileBase: string, headers: string[], rows: Cell[][]) {
  const esc = (v: Cell) => {
    if (typeof v === 'number') return String(round2(v));
    let s = v;
    // Neutralise spreadsheet formula injection.
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');
  const blob = new Blob(['' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileBase}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const htmlEscape = (s: Cell) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch);

interface PrintOptions {
  fileBase: string;
  company: string;
  title: string;
  headers: string[];
  rows: Cell[][];
  numericCols: number[];
  totals: [string, string][];
  filters: string[];
  cards?: { label: string; value: string; tone?: 'good' | 'bad' | 'warn' }[];
}

/** Opens a print-ready A4 landscape report; its <title> becomes the PDF filename suggested by the browser. */
function printReport(o: PrintOptions): boolean {
  const w = window.open('', '_blank');
  if (!w) return false;
  const numeric = new Set(o.numericCols);
  const thead = o.headers.map((h, i) => `<th class="${numeric.has(i) ? 'n' : ''}">${htmlEscape(h)}</th>`).join('');
  const tbody =
    o.rows.length === 0
      ? `<tr><td colspan="${o.headers.length}" class="empty">No rows match the current filters.</td></tr>`
      : o.rows
          .map(
            (r) =>
              `<tr>${r
                .map((c, i) => `<td class="${numeric.has(i) ? 'n' : ''}">${htmlEscape(typeof c === 'number' ? fmtNum(c) : c)}</td>`)
                .join('')}</tr>`,
          )
          .join('');
  const cards = (o.cards ?? [])
    .map((c) => `<div class="card ${c.tone ?? ''}"><span>${htmlEscape(c.label)}</span><strong>${htmlEscape(c.value)}</strong></div>`)
    .join('');
  const totals = o.totals.map(([k, v]) => `<div class="tot"><span>${htmlEscape(k)}</span><strong>${htmlEscape(v)}</strong></div>`).join('');
  const exported = new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  w.document.open();
  w.document.write(`<!DOCTYPE html><html lang="en" dir="ltr"><head><meta charset="utf-8" />
<title>${htmlEscape(o.fileBase)}</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Tahoma, Arial, sans-serif; color: #0f172a; margin: 0; padding: 14px; font-size: 10.5px; }
  header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #0f766e; padding-bottom: 8px; margin-bottom: 10px; }
  h1 { font-size: 18px; margin: 0; } h2 { font-size: 13px; margin: 2px 0 0; color: #475569; font-weight: 600; }
  .meta { text-align: right; color: #475569; }
  .cards { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-bottom: 10px; }
  .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; display: flex; flex-direction: column; gap: 2px; }
  .card span { font-size: 9px; text-transform: uppercase; color: #64748b; } .card strong { font-size: 12.5px; }
  .card.good { background: #ecfdf5; border-color: #6ee7b7; } .card.bad { background: #fef2f2; border-color: #fca5a5; } .card.warn { background: #fffbeb; border-color: #fcd34d; }
  .filters { background: #f1f5f9; border-radius: 6px; padding: 6px 10px; margin-bottom: 10px; color: #334155; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #0f172a; color: #fff; text-align: left; padding: 5px 6px; font-size: 9.5px; text-transform: uppercase; letter-spacing: .03em; }
  td { padding: 4px 6px; border-bottom: 1px solid #e2e8f0; vertical-align: top; unicode-bidi: plaintext; }
  tr:nth-child(even) td { background: #f8fafc; }
  .n { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .empty { text-align: center; color: #94a3b8; padding: 20px; }
  .totals { margin-top: 10px; display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
  .tot { border: 1px solid #cbd5e1; border-radius: 6px; padding: 5px 10px; min-width: 190px; display: flex; justify-content: space-between; gap: 12px; }
  footer { margin-top: 16px; border-top: 1px solid #e2e8f0; padding-top: 6px; display: flex; justify-content: space-between; color: #64748b; font-size: 9.5px; }
  thead { display: table-header-group; } tr { page-break-inside: avoid; }
  @media print { * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } body { padding: 0; } }
</style></head><body>
<header><div><h1>${htmlEscape(o.company)}</h1><h2>${htmlEscape(o.title)}</h2></div>
<div class="meta">Salaba Treasury &amp; Payments Tracker<br/>Exported: ${htmlEscape(exported)}<br/>Rows: ${o.rows.length}</div></header>
${cards ? `<div class="cards">${cards}</div>` : ''}
<div class="filters"><strong>Active filters:</strong> ${o.filters.length ? o.filters.map(htmlEscape).join(' · ') : 'None (all rows)'}</div>
<table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>
<div class="totals">${totals}</div>
<footer><span>Salaba Treasury &amp; Payments Tracker · Amounts in SAR equivalents use indicative FX (USD 3.75, EUR 4.10)</span><span>Developed by Ahmed Khalifa</span></footer>
<script>window.addEventListener('load', function () { document.title = ${JSON.stringify(o.fileBase).replace(/</g, '\\u003c')}; setTimeout(function () { window.focus(); window.print(); }, 300); });</script>
</body></html>`);
  w.document.close();
  return true;
}

/* ================================================================== */
/* Shared UI                                                           */
/* ================================================================== */

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-100';
const btnBase =
  'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50';
const btnPrimary = `${btnBase} bg-teal-700 text-white shadow-sm hover:bg-teal-800`;
const btnSecondary = `${btnBase} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const btnDanger = `${btnBase} bg-red-600 text-white hover:bg-red-700`;
const iconBtn = 'inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800';
const thCls = 'whitespace-nowrap px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500';
const tdCls = 'whitespace-nowrap px-3 py-2.5 text-sm text-slate-700';

function Footer() {
  return (
    <footer className="mx-auto w-full max-w-[96%] py-6 text-center text-xs text-slate-400">
      Salaba Treasury &amp; Payments Tracker · Developed by Ahmed Khalifa
    </footer>
  );
}

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

function Modal({
  title,
  icon,
  onClose,
  children,
  wide,
}: {
  title: string;
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm sm:items-center">
      <div className={`w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} rounded-2xl bg-white shadow-2xl`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-800">
            {icon}
            {title}
          </h3>
          <button type="button" className={iconBtn} onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[78vh] overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

function FormActions({ busy, onCancel, label, danger }: { busy: boolean; onCancel: () => void; label: string; danger?: boolean }) {
  return (
    <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
      <button type="button" className={btnSecondary} onClick={onCancel} disabled={busy}>
        Cancel
      </button>
      <button type="submit" className={danger ? btnDanger : btnPrimary} disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
        {label}
      </button>
    </div>
  );
}

function ErrorText({ msg }: { msg: string }) {
  if (!msg) return null;
  return <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p>;
}

function Badge({ tone, children }: { tone: 'green' | 'amber' | 'red' | 'slate' | 'blue' | 'teal'; children: ReactNode }) {
  const map = {
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    red: 'bg-red-50 text-red-700 ring-red-600/20',
    slate: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    blue: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    teal: 'bg-teal-50 text-teal-700 ring-teal-600/20',
  } as const;
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${map[tone]}`}>{children}</span>;
}

function DaysBadge({ dueDate, paid }: { dueDate: string; paid: boolean }) {
  if (paid) return <Badge tone="slate">Settled</Badge>;
  const d = daysBetween(todayISO(), dueDate);
  if (d < 0) return <Badge tone="red">Overdue by {Math.abs(d)} {Math.abs(d) === 1 ? 'day' : 'days'}</Badge>;
  if (d === 0) return <Badge tone="amber">Due today</Badge>;
  if (d <= 7) return <Badge tone="amber">In {d} {d === 1 ? 'day' : 'days'}</Badge>;
  return <Badge tone="green">In {d} days</Badge>;
}
const daysText = (dueDate: string, paid: boolean) => {
  if (paid) return 'Settled';
  const d = daysBetween(todayISO(), dueDate);
  if (d < 0) return `Overdue by ${Math.abs(d)} days`;
  if (d === 0) return 'Due today';
  return `In ${d} days`;
};

function ExportBar({ onCsv, onPdf }: { onCsv: () => void; onPdf: () => void }) {
  return (
    <div className="flex gap-2">
      <button type="button" className={btnSecondary} onClick={onCsv} title="Export to Excel (CSV)">
        <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
        <span className="hidden sm:inline">Excel (CSV)</span>
      </button>
      <button type="button" className={btnSecondary} onClick={onPdf} title="Print / Export PDF (A4 Landscape)">
        <Printer className="h-4 w-4 text-sky-600" />
        <span className="hidden sm:inline">Print / PDF</span>
      </button>
    </div>
  );
}

function SortTh<K extends string>({
  label,
  k,
  sort,
  setSort,
  right,
}: {
  label: string;
  k: K;
  sort: { key: K; dir: 'asc' | 'desc' };
  setSort: (s: { key: K; dir: 'asc' | 'desc' }) => void;
  right?: boolean;
}) {
  const active = sort.key === k;
  return (
    <th className={`${thCls} ${right ? 'text-right' : ''}`}>
      <button
        type="button"
        className={`inline-flex items-center gap-1 uppercase hover:text-slate-800 ${active ? 'text-slate-800' : ''}`}
        onClick={() => setSort({ key: k, dir: active && sort.dir === 'asc' ? 'desc' : 'asc' })}
      >
        {label}
        {active && (sort.dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
      </button>
    </th>
  );
}

/**
 * Searchable dropdown with inline "+ Add" and per-item delete.
 * The list renders in normal flow (not absolutely positioned) so it is never clipped inside scrolling modals.
 */
function SearchableSelect({
  items,
  value,
  onChange,
  placeholder,
  onAdd,
  onDelete,
}: {
  items: Named[];
  value: string | null;
  onChange: (id: string | null) => void;
  placeholder: string;
  onAdd?: (name: string) => Promise<string | null>;
  onDelete?: (item: Named) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const selected = items.find((i) => i.id === value) ?? null;
  const term = q.trim().toLowerCase();
  const filtered = term ? items.filter((i) => i.name.toLowerCase().includes(term)) : items;
  const exact = items.some((i) => i.name.trim().toLowerCase() === term);

  const add = async () => {
    if (!onAdd || !q.trim()) return;
    setBusy(true);
    const id = await onAdd(q.trim());
    setBusy(false);
    if (id) {
      onChange(id);
      setQ('');
      setOpen(false);
    }
  };

  return (
    <div className="rounded-lg">
      <button
        type="button"
        className={`${inputCls} flex items-center justify-between text-left`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={selected ? 'text-slate-800' : 'text-slate-400'}>{selected?.name ?? placeholder}</span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-1 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              autoFocus
              className={`${inputCls} pl-8`}
              placeholder="Search or type a new name…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (filtered.length === 1) {
                    onChange(filtered[0].id);
                    setOpen(false);
                    setQ('');
                  } else if (!exact && onAdd && q.trim()) void add();
                }
              }}
            />
          </div>
          <ul className="max-h-52 overflow-y-auto">
            {value && (
              <li>
                <button
                  type="button"
                  className="w-full rounded-md px-2 py-1.5 text-left text-xs text-slate-500 hover:bg-slate-50"
                  onClick={() => {
                    onChange(null);
                    setOpen(false);
                  }}
                >
                  Clear selection
                </button>
              </li>
            )}
            {filtered.map((i) => (
              <li key={i.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  className={`flex-1 rounded-md px-2 py-1.5 text-left text-sm hover:bg-teal-50 ${i.id === value ? 'bg-teal-50 font-medium text-teal-800' : 'text-slate-700'}`}
                  onClick={() => {
                    onChange(i.id);
                    setOpen(false);
                    setQ('');
                  }}
                >
                  {i.name}
                </button>
                {onDelete && (
                  <button
                    type="button"
                    className={`${iconBtn} opacity-60 hover:text-red-600 group-hover:opacity-100`}
                    title={`Delete "${i.name}"`}
                    onClick={async () => {
                      if (!window.confirm(`Delete "${i.name}"? Records using it will keep their data but lose this label.`)) return;
                      await onDelete(i);
                      if (i.id === value) onChange(null);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
            {filtered.length === 0 && !onAdd && <li className="px-2 py-1.5 text-sm text-slate-400">No matches</li>}
          </ul>
          {onAdd && q.trim() && !exact && (
            <button
              type="button"
              className="mt-1 flex w-full items-center gap-1.5 rounded-md border border-dashed border-teal-300 px-2 py-1.5 text-sm font-medium text-teal-700 hover:bg-teal-50"
              onClick={() => void add()}
              disabled={busy}
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Add “{q.trim()}”
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/* App root / Auth                                                     */
/* ================================================================== */

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('dir', 'ltr');
    document.documentElement.setAttribute('lang', 'en');
    if (!IS_CONFIGURED) {
      setReady(true);
      return;
    }
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!IS_CONFIGURED) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6" dir="ltr">
        <div className="max-w-lg rounded-2xl border border-amber-200 bg-white p-6 shadow">
          <AlertTriangle className="mb-3 h-8 w-8 text-amber-500" />
          <h1 className="mb-2 text-lg font-semibold text-slate-800">Supabase is not configured</h1>
          <p className="text-sm text-slate-600">
            Set <code className="rounded bg-slate-100 px-1">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-slate-100 px-1">VITE_SUPABASE_ANON_KEY</code> in your environment and rebuild.
          </p>
        </div>
        <Footer />
      </div>
    );
  }
  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-teal-700" />
      </div>
    );
  }
  return session ? <ProfileGate session={session} /> : <Login />;
}

function Login() {
  const [email, setEmail] = useState(() => safeGet(local, LS.email) ?? '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(rememberEnabled());
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    // Must be set BEFORE sign-in so the auth storage adapter writes to the right store.
    safeSet(local, LS.remember, remember ? '1' : '0');
    if (remember) safeSet(local, LS.email, email.trim());
    else safeRemove(local, LS.email);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err) setError(err.message);
    setBusy(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900" dir="ltr">
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Landmark className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Salaba Treasury &amp; Payments Tracker</h1>
              <p className="text-xs text-slate-500">Sign in with your company account</p>
            </div>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Email">
              <input type="email" required autoComplete="username" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Password">
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  className={`${inputCls} pr-10`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" className="absolute right-2 top-1.5 p-1 text-slate-400 hover:text-slate-700" onClick={() => setShowPw((s) => !s)} aria-label="Toggle password visibility">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Remember my credentials
            </label>
            <p className="-mt-2 text-[11px] text-slate-400">
              {remember ? 'Your email and session are kept on this device.' : 'Your session ends when this browser tab is closed.'}
            </p>
            <ErrorText msg={error} />
            <button type="submit" className={`${btnPrimary} w-full py-2.5`} disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In
            </button>
          </form>
        </div>
      </div>
      <p className="pb-6 text-center text-xs text-slate-400">Developed by Ahmed Khalifa</p>
    </div>
  );
}

function ProfileGate({ session }: { session: Session }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase.from(T.profiles).select('*').eq('id', session.user.id).maybeSingle();
    if (err) setError(err.message);
    else if (!data) setError('Your user profile was not found. Please ask an administrator to create it.');
    else setProfile(mapProfile(data as Row));
    setLoading(false);
  }, [session.user.id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-teal-700" />
      </div>
    );
  }
  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-6 text-center shadow">
          <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-500" />
          <p className="mb-4 text-sm text-slate-700">{error}</p>
          <div className="flex justify-center gap-2">
            <button type="button" className={btnSecondary} onClick={() => void load()}>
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
  return <Dashboard session={session} profile={profile} />;
}

/* ================================================================== */
/* Dashboard                                                           */
/* ================================================================== */

interface Ctx {
  companyId: string;
  companyName: string;
  canWrite: boolean;
  userId: string;
  notify: Notify;
  reload: () => Promise<void>;
}

function Dashboard({ session, profile }: { session: Session; profile: Profile }) {
  const canWrite = profile.role === 'admin' || profile.role === 'customs';
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [companyMenu, setCompanyMenu] = useState(false);
  const [tab, setTab] = useState<TabKey>('payments');
  const [loading, setLoading] = useState(false);

  const [entities, setEntities] = useState<Named[]>([]);
  const [categories, setCategories] = useState<Named[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [drawdowns, setDrawdowns] = useState<Drawdown[]>([]);
  const [financiers, setFinanciers] = useState<Financier[]>([]);
  const [tranches, setTranches] = useState<Tranche[]>([]);
  const [repayments, setRepayments] = useState<Repayment[]>([]);

  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'error' } | null>(null);
  const notify: Notify = useCallback((message, kind = 'success') => setToast({ message, kind }), []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  /* Companies (RLS decides which ones this user can see) */
  useEffect(() => {
    void (async () => {
      const { data, error } = await supabase.from(T.companies).select('*').order('name');
      if (error) {
        notify(`Failed to load companies: ${error.message}`, 'error');
        return;
      }
      const list = ((data ?? []) as Row[]).map(mapCompany);
      setCompanies(list);
      const saved = safeGet(local, LS.company);
      const pick =
        list.find((c) => c.id === saved)?.id ?? list.find((c) => c.id === profile.company_id)?.id ?? list[0]?.id ?? null;
      setCompanyId(pick);
    })();
  }, [notify, profile.company_id]);

  const selectCompany = (id: string) => {
    setCompanyId(id);
    safeSet(local, LS.company, id);
    setCompanyMenu(false);
  };

  const loadData = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    const q = (table: string, order: string) => supabase.from(table).select('*').eq('company_id', companyId).order(order, { ascending: true });
    const [en, ca, pa, fa, dd, fi, tr, re] = await Promise.all([
      q(T.entities, 'name'),
      q(T.categories, 'name'),
      q(T.payments, 'due_date'),
      q(T.facilities, 'bank_name'),
      q(T.drawdowns, 'drawdown_date'),
      q(T.financiers, 'name'),
      q(T.tranches, 'funding_date'),
      q(T.repayments, 'repayment_date'),
    ]);
    const err = [en, ca, pa, fa, dd, fi, tr, re].find((r) => r.error)?.error;
    if (err) notify(`Some data failed to load: ${err.message}`, 'error');
    setEntities(((en.data ?? []) as Row[]).map(mapNamed));
    setCategories(((ca.data ?? []) as Row[]).map(mapNamed));
    setPayments(((pa.data ?? []) as Row[]).map(mapPayment));
    setFacilities(((fa.data ?? []) as Row[]).map(mapFacility));
    setDrawdowns(((dd.data ?? []) as Row[]).map(mapDrawdown));
    setFinanciers(((fi.data ?? []) as Row[]).map(mapFinancier));
    setTranches(((tr.data ?? []) as Row[]).map(mapTranche));
    setRepayments(((re.data ?? []) as Row[]).map(mapRepayment));
    setLoading(false);
  }, [companyId, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const company = companies.find((c) => c.id === companyId) ?? null;
  const today = todayISO();

  /* ---------- Executive metrics (SAR equivalents) ---------- */
  const metrics = useMemo((): Metrics => {
    const open = payments.filter((p) => p.status !== 'paid' && paymentRemaining(p) > 0);
    const totalOpen = open.reduce((s, p) => s + toSAR(paymentRemaining(p), p.currency), 0);
    const overdue = open.filter((p) => daysBetween(today, p.due_date) < 0);
    const due7 = open.filter((p) => {
      const d = daysBetween(today, p.due_date);
      return d >= 0 && d <= 7;
    });
    const due30 = open.filter((p) => daysBetween(today, p.due_date) <= 30);
    const sumSAR = (list: Payment[]) => list.reduce((s, p) => s + toSAR(paymentRemaining(p), p.currency), 0);

    let limitSAR = 0;
    let availableSAR = 0;
    for (const f of facilities) {
      const st = facilityStats(f, drawdowns);
      limitSAR += toSAR(f.total_limit, f.currency);
      availableSAR += toSAR(Math.max(0, st.available), f.currency);
    }
    const facCur = new Map(facilities.map((f) => [f.id, f.currency] as const));
    const activeDD = drawdowns.filter((d) => d.status === 'active');
    const activeDDSAR = activeDD.reduce((s, d) => s + toSAR(d.amount, facCur.get(d.facility_id) ?? 'SAR'), 0);

    const indPrincipal = tranches.reduce((s, t) => s + toSAR(trancheRemaining(t), t.currency), 0);
    const indAccrued = tranches.reduce((s, t) => s + toSAR(trancheAccrued(t, today), t.currency), 0);
    const trancheCur = new Map(tranches.map((t) => [t.id, t.currency] as const));
    const indRepaidProfit = repayments
      .filter((r) => r.repayment_type === 'profit')
      .reduce((s, r) => s + toSAR(r.amount, (r.tranche_id && trancheCur.get(r.tranche_id)) || 'SAR'), 0);
    const indNetProfit = indAccrued - indRepaidProfit;

    const obligations30 = sumSAR(due30);
    const coverage = obligations30 > 0 ? availableSAR / obligations30 : Infinity;
    const liquidity: { label: 'Healthy Surplus' | 'Tight Liquidity' | 'Shortfall Risk'; tone: 'green' | 'amber' | 'red' } =
      coverage >= 1.25
        ? { label: 'Healthy Surplus', tone: 'green' }
        : coverage >= 1
          ? { label: 'Tight Liquidity', tone: 'amber' }
          : { label: 'Shortfall Risk', tone: 'red' };

    return {
      open,
      totalOpen,
      overdue,
      overdueSAR: sumSAR(overdue),
      due7,
      due7SAR: sumSAR(due7),
      due30,
      obligations30,
      limitSAR,
      availableSAR,
      activeDD,
      activeDDSAR,
      indPrincipal,
      indNetProfit,
      coverage,
      gap: availableSAR - obligations30,
      liquidity,
      activeTranches: tranches.filter((t) => t.status === 'active').length,
    };
  }, [payments, facilities, drawdowns, tranches, repayments, today]);

  const ctx: Ctx | null = companyId
    ? { companyId, companyName: company?.name ?? 'Company', canWrite, userId: session.user.id, notify, reload: loadData }
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50" dir="ltr">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[96%] flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900 sm:text-lg">Salaba Treasury &amp; Payments Tracker</h1>
              <p className="text-xs text-slate-500">Liquidity · Payments · Bank & Individual Financing</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Company switcher */}
            <div className="relative">
              <button type="button" className={`${btnSecondary} min-w-[200px] justify-between`} onClick={() => setCompanyMenu((o) => !o)}>
                <span className="flex items-center gap-2">
                  <CompanyLogo company={company} />
                  <span className="max-w-[180px] truncate">{company?.name ?? 'Select company'}</span>
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>
              {companyMenu && (
                <div className="absolute right-0 z-50 mt-1 max-h-80 w-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
                  {companies.length === 0 && <p className="px-3 py-2 text-sm text-slate-400">No companies available</p>}
                  {companies.map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => selectCompany(c.id)}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50 ${c.id === companyId ? 'bg-teal-50 font-medium text-teal-800' : 'text-slate-700'}`}
                    >
                      <CompanyLogo company={c} />
                      <span className="truncate">{c.name}</span>
                      {c.id === companyId && <Check className="ml-auto h-4 w-4" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button type="button" className={btnSecondary} onClick={() => void loadData()} title="Refresh">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <div className="hidden text-right md:block">
              <p className="max-w-[200px] truncate text-sm font-medium text-slate-800">{profile.full_name || profile.email}</p>
              <p className="flex items-center justify-end gap-1 text-xs text-slate-500">
                <ShieldCheck className="h-3 w-3" /> {ROLE_LABEL[profile.role]}
                {!canWrite && ' · read-only'}
              </p>
            </div>
            <button type="button" className={btnSecondary} onClick={() => void supabase.auth.signOut()} title="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[96%] flex-1 space-y-5 py-5">
        {!ctx ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            {companies.length === 0 ? 'No company is available for your account.' : 'Select a company to continue.'}
          </div>
        ) : (
          <>
            {/* Liquidity + KPIs */}
            <section className="grid gap-4 xl:grid-cols-[minmax(320px,1fr)_2.4fr]">
              <LiquidityCard m={metrics} />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
                <Kpi
                  icon={<Receipt className="h-5 w-5" />}
                  tone="slate"
                  label="Total Required Payments"
                  value={fmtMoney(metrics.totalOpen)}
                  sub={`${metrics.open.length} pending / partial`}
                />
                <Kpi
                  icon={<AlertTriangle className="h-5 w-5" />}
                  tone={metrics.overdue.length ? 'red' : 'amber'}
                  label="Overdue & Due in 7 Days"
                  value={fmtMoney(metrics.overdueSAR + metrics.due7SAR)}
                  sub={`${metrics.overdue.length} overdue (${fmtCompact(metrics.overdueSAR)}) · ${metrics.due7.length} due ≤7d`}
                />
                <Kpi
                  icon={<Wallet className="h-5 w-5" />}
                  tone="green"
                  label="Available Bank Facility Limit"
                  value={fmtMoney(metrics.availableSAR)}
                  sub={`of ${fmtMoney(metrics.limitSAR)} total limits`}
                />
                <Kpi
                  icon={<Banknote className="h-5 w-5" />}
                  tone="blue"
                  label="Active Bank Drawdowns"
                  value={fmtMoney(metrics.activeDDSAR)}
                  sub={`${metrics.activeDD.length} active drawdown(s)`}
                />
                <Kpi
                  icon={<HandCoins className="h-5 w-5" />}
                  tone="violet"
                  label="Individual Financing"
                  value={fmtMoney(metrics.indPrincipal + metrics.indNetProfit)}
                  sub={`Principal ${fmtCompact(metrics.indPrincipal)} + Net profit ${fmtCompact(metrics.indNetProfit)}`}
                />
              </div>
            </section>
            <p className="-mt-3 text-[11px] text-slate-400">
              Consolidated figures are SAR equivalents at indicative rates (USD 3.75, EUR 4.10). Tables show original currencies.
            </p>

            <AnalystCard
              ctx={ctx}
              metrics={metrics}
              payments={payments}
              facilities={facilities}
              drawdowns={drawdowns}
              financiers={financiers}
              tranches={tranches}
              repayments={repayments}
              entities={entities}
            />

            {/* Tabs */}
            <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
              {(
                [
                  ['payments', 'Required Payments', <Receipt key="i" className="h-4 w-4" />],
                  ['facilities', 'Bank Facilities', <Landmark key="i" className="h-4 w-4" />],
                  ['individual', 'Individual Financing', <Users key="i" className="h-4 w-4" />],
                ] as [TabKey, string, ReactNode][]
              ).map(([k, label, icon]) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => setTab(k)}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${tab === k ? 'bg-teal-700 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  {icon}
                  {label}
                </button>
              ))}
            </nav>

            {tab === 'payments' && (
              <PaymentsTab
                ctx={ctx}
                payments={payments}
                entities={entities}
                categories={categories}
                setEntities={setEntities}
                setCategories={setCategories}
              />
            )}
            {tab === 'facilities' && <FacilitiesTab ctx={ctx} facilities={facilities} drawdowns={drawdowns} />}
            {tab === 'individual' && (
              <IndividualTab ctx={ctx} financiers={financiers} tranches={tranches} repayments={repayments} />
            )}
          </>
        )}
      </main>

      <Footer />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] flex max-w-sm items-start gap-2 rounded-xl px-4 py-3 text-sm text-white shadow-xl ${toast.kind === 'error' ? 'bg-red-600' : 'bg-slate-900'}`}
        >
          {toast.kind === 'error' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

function CompanyLogo({ company }: { company: Company | null }) {
  const [broken, setBroken] = useState(false);
  if (company?.logo_url && !broken) {
    return <img src={company.logo_url} alt="" className="h-6 w-6 rounded object-contain" onError={() => setBroken(true)} />;
  }
  return (
    <span className="flex h-6 w-6 items-center justify-center rounded bg-slate-100 text-slate-500">
      <Building2 className="h-3.5 w-3.5" />
    </span>
  );
}

interface Metrics {
  open: Payment[];
  totalOpen: number;
  overdue: Payment[];
  overdueSAR: number;
  due7: Payment[];
  due7SAR: number;
  due30: Payment[];
  obligations30: number;
  limitSAR: number;
  availableSAR: number;
  activeDD: Drawdown[];
  activeDDSAR: number;
  indPrincipal: number;
  indNetProfit: number;
  coverage: number;
  gap: number;
  liquidity: { label: 'Healthy Surplus' | 'Tight Liquidity' | 'Shortfall Risk'; tone: 'green' | 'amber' | 'red' };
  activeTranches: number;
}

function Kpi({
  icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  sub: string;
  tone: 'slate' | 'red' | 'amber' | 'green' | 'blue' | 'violet';
}) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    red: 'bg-red-100 text-red-700',
    amber: 'bg-amber-100 text-amber-700',
    green: 'bg-emerald-100 text-emerald-700',
    blue: 'bg-sky-100 text-sky-700',
    violet: 'bg-violet-100 text-violet-700',
  } as const;
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</span>
      </div>
      <p className="text-xl font-bold tabular-nums text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </div>
  );
}

function LiquidityCard({ m }: { m: Metrics }) {
  const tone = m.liquidity.tone;
  const color = tone === 'green' ? '#059669' : tone === 'amber' ? '#d97706' : '#dc2626';
  const bg = tone === 'green' ? 'from-emerald-50' : tone === 'amber' ? 'from-amber-50' : 'from-red-50';
  // Gauge: coverage 0 → 2x mapped onto a half circle.
  const cov = Number.isFinite(m.coverage) ? m.coverage : 2;
  const frac = Math.max(0, Math.min(1, cov / 2));
  const r = 70;
  const circ = Math.PI * r;
  return (
    <div className={`rounded-2xl border border-slate-200 bg-gradient-to-br ${bg} to-white p-5 shadow-sm`}>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <TrendingUp className="h-4 w-4" /> Liquidity vs. 30-Day Obligations
        </h2>
        <Badge tone={tone}>{m.liquidity.label}</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <svg viewBox="0 0 180 100" className="h-28 w-44 shrink-0" role="img" aria-label={`Coverage ${Number.isFinite(m.coverage) ? m.coverage.toFixed(2) : '∞'}x`}>
          <path d="M 20 90 A 70 70 0 0 1 160 90" fill="none" stroke="#e2e8f0" strokeWidth="16" strokeLinecap="round" />
          <path
            d="M 20 90 A 70 70 0 0 1 160 90"
            fill="none"
            stroke={color}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={`${circ * frac} ${circ}`}
          />
          <text x="90" y="78" textAnchor="middle" className="fill-slate-900" fontSize="22" fontWeight="700">
            {Number.isFinite(m.coverage) ? `${m.coverage.toFixed(2)}x` : '∞'}
          </text>
          <text x="90" y="95" textAnchor="middle" className="fill-slate-500" fontSize="9">
            coverage ratio
          </text>
        </svg>
        <dl className="min-w-[180px] flex-1 space-y-1.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Available liquidity</dt>
            <dd className="font-semibold tabular-nums">{fmtMoney(m.availableSAR)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Due ≤ 30 days (incl. overdue)</dt>
            <dd className="font-semibold tabular-nums">{fmtMoney(m.obligations30)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-slate-200 pt-1.5">
            <dt className="font-medium text-slate-700">{m.gap >= 0 ? 'Surplus' : 'Shortfall'}</dt>
            <dd className="font-bold tabular-nums" style={{ color }}>
              {m.gap >= 0 ? '+' : '−'}
              {fmtMoney(Math.abs(m.gap))}
            </dd>
          </div>
        </dl>
      </div>
      <p className="mt-2 text-[11px] text-slate-400">Healthy ≥ 1.25x · Tight 1.00–1.25x · Shortfall &lt; 1.00x (liquidity = remaining bank facility limits)</p>
    </div>
  );
}

/* ================================================================== */
/* AI Smart Treasury Analyst                                           */
/* ================================================================== */

interface Insight {
  level: 'critical' | 'warning' | 'info' | 'ok';
  text: string;
}

function AnalystCard({
  ctx,
  metrics,
  payments,
  facilities,
  drawdowns,
  financiers,
  tranches,
  repayments,
  entities,
}: {
  ctx: Ctx;
  metrics: Metrics;
  payments: Payment[];
  facilities: Facility[];
  drawdowns: Drawdown[];
  financiers: Financier[];
  tranches: Tranche[];
  repayments: Repayment[];
  entities: Named[];
}) {
  const [open, setOpen] = useState(() => safeGet(local, LS.analystOpen) !== '0');
  const [busy, setBusy] = useState(false);
  const [aiText, setAiText] = useState('');
  const [aiError, setAiError] = useState('');
  const today = todayISO();

  useEffect(() => {
    setAiText('');
    setAiError('');
  }, [ctx.companyId]);

  const toggle = () => {
    setOpen((o) => {
      safeSet(local, LS.analystOpen, o ? '0' : '1');
      return !o;
    });
  };

  const insights = useMemo<Insight[]>(() => {
    const out: Insight[] = [];
    const entityName = new Map(entities.map((e) => [e.id, e.name] as const));
    if (metrics.liquidity.label === 'Shortfall Risk') {
      out.push({
        level: 'critical',
        text: `Liquidity crunch: 30-day obligations (${fmtMoney(metrics.obligations30)}) exceed available facility limits by ${fmtMoney(Math.abs(metrics.gap))}. Arrange funding or reschedule payments.`,
      });
    } else if (metrics.liquidity.label === 'Tight Liquidity') {
      out.push({
        level: 'warning',
        text: `Tight liquidity: coverage is only ${metrics.coverage.toFixed(2)}x of 30-day obligations. Headroom ${fmtMoney(metrics.gap)}.`,
      });
    } else {
      out.push({ level: 'ok', text: `Liquidity is healthy: ${fmtMoney(metrics.availableSAR)} available vs ${fmtMoney(metrics.obligations30)} due within 30 days.` });
    }
    if (metrics.overdue.length) {
      const worst = [...metrics.overdue].sort((a, b) => a.due_date.localeCompare(b.due_date))[0];
      out.push({
        level: 'critical',
        text: `${metrics.overdue.length} overdue payment(s) totalling ${fmtMoney(metrics.overdueSAR)}. Oldest: ${entityName.get(worst.entity_id ?? '') ?? worst.description ?? 'payment'} — ${Math.abs(daysBetween(today, worst.due_date))} days late.`,
      });
    }
    if (metrics.due7.length) {
      out.push({ level: 'warning', text: `${metrics.due7.length} payment(s) due within 7 days (${fmtMoney(metrics.due7SAR)}).` });
    }
    const facById = new Map(facilities.map((f) => [f.id, f] as const));
    const active = drawdowns.filter((d) => d.status === 'active');
    const pastMaturity = active.filter((d) => daysBetween(today, d.maturity_date) < 0);
    const maturing = active.filter((d) => {
      const x = daysBetween(today, d.maturity_date);
      return x >= 0 && x <= 30;
    });
    if (pastMaturity.length) {
      out.push({
        level: 'critical',
        text: `${pastMaturity.length} bank drawdown(s) are past maturity and still active (${pastMaturity.map((d) => d.reference_no || facById.get(d.facility_id)?.bank_name || 'ref').join(', ')}). Settle or roll over.`,
      });
    }
    if (maturing.length) {
      const total = maturing.reduce((s, d) => s + toSAR(d.amount, facById.get(d.facility_id)?.currency ?? 'SAR'), 0);
      out.push({ level: 'warning', text: `${maturing.length} drawdown(s) mature within 30 days, totalling ${fmtMoney(total)}.` });
    }
    for (const f of facilities) {
      const st = facilityStats(f, drawdowns);
      if (st.available < 0) out.push({ level: 'critical', text: `${f.bank_name}: facility over-utilised by ${fmtMoney(Math.abs(st.available), f.currency)}.` });
      else if (st.utilization >= 0.85) out.push({ level: 'warning', text: `${f.bank_name}: ${(st.utilization * 100).toFixed(0)}% utilised — only ${fmtMoney(st.available, f.currency)} left.` });
    }
    for (const fin of financiers) {
      const s = summarizeFinancier(fin.id, tranches, repayments, today);
      if (s.remaining <= 0 && s.netUnpaid <= 0.01) continue;
      const ratio = s.remaining > 0 ? s.netUnpaid / s.remaining : 1;
      if (s.netUnpaid > 0 && (ratio >= 0.05 || s.netUnpaid >= 50_000)) {
        out.push({
          level: ratio >= 0.1 ? 'critical' : 'warning',
          text: `High accrued profit owed to ${fin.name}: ${fmtMoney(s.netUnpaid, s.currency)} unpaid (${(ratio * 100).toFixed(1)}% of remaining principal). Consider a profit or principal repayment.`,
        });
      }
    }
    const old = tranches.filter((t) => t.status === 'active' && trancheElapsed(t, today) > 365);
    if (old.length) out.push({ level: 'info', text: `${old.length} individual tranche(s) have been active for more than a year.` });
    if (!payments.length && !facilities.length && !tranches.length) out.push({ level: 'info', text: 'No data yet for this company.' });
    return out;
  }, [metrics, facilities, drawdowns, financiers, tranches, repayments, payments.length, entities, today]);

  const generate = async () => {
    setBusy(true);
    setAiError('');
    setAiText('');
    const facById = new Map(facilities.map((f) => [f.id, f] as const));
    const payload = {
      reportType: 'treasury',
      companyName: ctx.companyName,
      asOf: today,
      currencyNote: 'Consolidated amounts are SAR equivalents (USD 3.75, EUR 4.10).',
      kpis: {
        totalRequiredPaymentsSAR: round2(metrics.totalOpen),
        overdueCount: metrics.overdue.length,
        overdueSAR: round2(metrics.overdueSAR),
        due7Count: metrics.due7.length,
        due7SAR: round2(metrics.due7SAR),
        obligations30SAR: round2(metrics.obligations30),
        availableFacilitySAR: round2(metrics.availableSAR),
        totalFacilityLimitSAR: round2(metrics.limitSAR),
        activeDrawdownsSAR: round2(metrics.activeDDSAR),
        individualPrincipalSAR: round2(metrics.indPrincipal),
        individualNetUnpaidProfitSAR: round2(metrics.indNetProfit),
        coverageRatio: Number.isFinite(metrics.coverage) ? round2(metrics.coverage) : null,
        liquidityStatus: metrics.liquidity.label,
      },
      ruleChecks: insights.map((i) => `${i.level.toUpperCase()}: ${i.text}`),
      upcomingPayments: metrics.open.slice(0, 40).map((p) => ({
        description: p.description,
        dueDate: p.due_date,
        remaining: paymentRemaining(p),
        currency: p.currency,
        status: p.status,
      })),
      facilities: facilities.map((f) => {
        const st = facilityStats(f, drawdowns);
        return { bank: f.bank_name, limit: f.total_limit, used: st.used, available: st.available, currency: f.currency, profitRate: f.profit_rate };
      }),
      activeDrawdowns: drawdowns
        .filter((d) => d.status === 'active')
        .map((d) => ({ bank: facById.get(d.facility_id)?.bank_name ?? '', amount: d.amount, maturity: d.maturity_date, purpose: d.purpose })),
      individualFinanciers: financiers.map((f) => ({ name: f.name, ...summarizeFinancier(f.id, tranches, repayments, today) })),
    };
    const { data, error } = await supabase.functions.invoke('gemini-report-analyst', { body: payload });
    setBusy(false);
    if (error) {
      setAiError(`AI analysis failed: ${error.message}`);
      return;
    }
    const d = data as unknown;
    let text = '';
    if (typeof d === 'string') text = d;
    else if (d && typeof d === 'object') {
      const o = d as Row;
      text = str(o.report ?? o.analysis ?? o.insights ?? o.text ?? o.result ?? o.content ?? '');
      if (!text) text = JSON.stringify(d, null, 2);
    }
    setAiText(text || 'The analyst returned an empty response.');
  };

  const levelStyle = {
    critical: { cls: 'border-red-200 bg-red-50 text-red-800', icon: <AlertTriangle className="h-4 w-4 shrink-0" /> },
    warning: { cls: 'border-amber-200 bg-amber-50 text-amber-800', icon: <CalendarClock className="h-4 w-4 shrink-0" /> },
    info: { cls: 'border-sky-200 bg-sky-50 text-sky-800', icon: <Info className="h-4 w-4 shrink-0" /> },
    ok: { cls: 'border-emerald-200 bg-emerald-50 text-emerald-800', icon: <CheckCircle2 className="h-4 w-4 shrink-0" /> },
  } as const;
  const critical = insights.filter((i) => i.level === 'critical').length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <button type="button" onClick={toggle} className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left">
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-teal-600 text-white">
            <Bot className="h-4 w-4" />
          </span>
          AI Smart Treasury Analyst
          {critical > 0 && <Badge tone="red">{critical} critical</Badge>}
        </span>
        {open ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
      </button>
      {open && (
        <div className="space-y-3 border-t border-slate-100 px-5 py-4">
          <div className="grid gap-2 lg:grid-cols-2">
            {insights.map((i, idx) => (
              <div key={idx} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${levelStyle[i.level].cls}`}>
                {levelStyle[i.level].icon}
                <span>{i.text}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={`${btnBase} bg-gradient-to-r from-violet-600 to-teal-600 text-white shadow hover:opacity-95`} onClick={() => void generate()} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate AI Insights
            </button>
            <span className="text-xs text-slate-400">Instant checks above run in your browser; AI insights call the gemini-report-analyst function.</span>
          </div>
          <ErrorText msg={aiError} />
          {aiText && (
            <div className="whitespace-pre-wrap rounded-xl border border-violet-200 bg-violet-50/50 p-4 text-sm leading-relaxed text-slate-800">{aiText}</div>
          )}
        </div>
      )}
    </section>
  );
}

/* ================================================================== */
/* Tab 1: Required Payments                                            */
/* ================================================================== */

type PaySortKey = 'due_date' | 'entity' | 'total_amount' | 'remaining' | 'status';

function PaymentsTab({
  ctx,
  payments,
  entities,
  categories,
  setEntities,
  setCategories,
}: {
  ctx: Ctx;
  payments: Payment[];
  entities: Named[];
  categories: Named[];
  setEntities: (f: (p: Named[]) => Named[]) => void;
  setCategories: (f: (p: Named[]) => Named[]) => void;
}) {
  const [hidePaid, setHidePaid] = useState(() => safeGet(local, LS.hidePaid) !== '0');
  const [search, setSearch] = useState('');
  const [entityF, setEntityF] = useState('');
  const [categoryF, setCategoryF] = useState('');
  const [statusF, setStatusF] = useState('');
  const [sort, setSort] = useState<{ key: PaySortKey; dir: 'asc' | 'desc' }>({ key: 'due_date', dir: 'asc' });
  const [editing, setEditing] = useState<Payment | 'new' | null>(null);
  const [paying, setPaying] = useState<Payment | null>(null);

  const entityName = useMemo(() => new Map(entities.map((e) => [e.id, e.name] as const)), [entities]);
  const categoryName = useMemo(() => new Map(categories.map((e) => [e.id, e.name] as const)), [categories]);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = payments.filter((p) => {
      if (hidePaid && p.status === 'paid') return false;
      if (entityF && p.entity_id !== entityF) return false;
      if (categoryF && p.category_id !== categoryF) return false;
      if (statusF && p.status !== statusF) return false;
      if (term) {
        const hay = `${p.description} ${entityName.get(p.entity_id ?? '') ?? ''} ${categoryName.get(p.category_id ?? '') ?? ''} ${p.notes}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
    const dir = sort.dir === 'asc' ? 1 : -1;
    const key = (p: Payment): string | number => {
      switch (sort.key) {
        case 'entity':
          return (entityName.get(p.entity_id ?? '') ?? '').toLowerCase();
        case 'total_amount':
          return toSAR(p.total_amount, p.currency);
        case 'remaining':
          return toSAR(paymentRemaining(p), p.currency);
        case 'status':
          return p.status;
        default:
          return p.due_date;
      }
    };
    return [...list].sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      const c = typeof ka === 'number' && typeof kb === 'number' ? ka - kb : String(ka).localeCompare(String(kb));
      return c !== 0 ? c * dir : a.due_date.localeCompare(b.due_date);
    });
  }, [payments, hidePaid, entityF, categoryF, statusF, search, sort, entityName, categoryName]);

  const addNamed = (table: string, setter: (f: (p: Named[]) => Named[]) => void) => async (name: string) => {
    const { data, error } = await supabase.from(table).insert({ company_id: ctx.companyId, name }).select('*').single();
    if (error || !data) {
      ctx.notify(`Could not add "${name}": ${error?.message ?? 'unknown error'}`, 'error');
      return null;
    }
    const item = mapNamed(data as Row);
    setter((p) => [...p, item].sort((a, b) => a.name.localeCompare(b.name)));
    ctx.notify(`Added "${name}"`);
    return item.id;
  };
  const deleteNamed = (table: string, setter: (f: (p: Named[]) => Named[]) => void) => async (item: Named) => {
    const { error } = await supabase.from(table).delete().eq('id', item.id);
    if (error) {
      ctx.notify(`Could not delete "${item.name}": ${error.message}`, 'error');
      return;
    }
    setter((p) => p.filter((x) => x.id !== item.id));
    ctx.notify(`Deleted "${item.name}"`);
    void ctx.reload();
  };
  const entityOps = { onAdd: addNamed(T.entities, setEntities), onDelete: deleteNamed(T.entities, setEntities) };
  const categoryOps = { onAdd: addNamed(T.categories, setCategories), onDelete: deleteNamed(T.categories, setCategories) };

  const remove = async (p: Payment) => {
    if (!window.confirm(`Delete payment "${p.description || entityName.get(p.entity_id ?? '') || 'payment'}"? This cannot be undone.`)) return;
    const { error } = await supabase.from(T.payments).delete().eq('id', p.id);
    if (error) ctx.notify(`Delete failed: ${error.message}`, 'error');
    else {
      ctx.notify('Payment deleted');
      void ctx.reload();
    }
  };

  const totals = useMemo(() => {
    const t = { total: 0, paid: 0, remaining: 0 };
    for (const p of rows) {
      t.total += toSAR(p.total_amount, p.currency);
      t.paid += toSAR(p.paid_amount, p.currency);
      t.remaining += toSAR(paymentRemaining(p), p.currency);
    }
    return t;
  }, [rows]);

  const activeFilters = () => {
    const f: string[] = [];
    if (hidePaid) f.push('Paid hidden');
    if (entityF) f.push(`Entity: ${entityName.get(entityF)}`);
    if (categoryF) f.push(`Category: ${categoryName.get(categoryF)}`);
    if (statusF) f.push(`Status: ${statusF}`);
    if (search.trim()) f.push(`Search: "${search.trim()}"`);
    return f;
  };
  const headers = ['Due Date', 'Days Remaining', 'Entity', 'Category', 'Description', 'Currency', 'Total', 'Paid', 'Remaining', 'Status', 'Recurring'];
  const exportRows = (): Cell[][] =>
    rows.map((p) => [
      p.due_date,
      daysText(p.due_date, p.status === 'paid'),
      entityName.get(p.entity_id ?? '') ?? '',
      categoryName.get(p.category_id ?? '') ?? '',
      p.description,
      p.currency,
      p.total_amount,
      p.paid_amount,
      paymentRemaining(p),
      p.status,
      p.is_recurring ? (p.recurring_interval ?? 'yes') : 'no',
    ]);
  const fileBase = buildFileName(ctx.companyName, 'Required_Payments');

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <h2 className="flex items-center gap-2 font-semibold text-slate-800">
          <Receipt className="h-4 w-4 text-teal-700" /> Required Payments
          <Badge tone="slate">{rows.length}</Badge>
        </h2>
        <div className="flex flex-wrap gap-2">
          <ExportBar
            onCsv={() => downloadCSV(fileBase, headers, exportRows())}
            onPdf={() => {
              if (
                !printReport({
                  fileBase,
                  company: ctx.companyName,
                  title: 'Required Payments',
                  headers,
                  rows: exportRows(),
                  numericCols: [6, 7, 8],
                  filters: activeFilters(),
                  totals: [
                    ['Total (SAR eq.)', fmtMoney(totals.total)],
                    ['Paid (SAR eq.)', fmtMoney(totals.paid)],
                    ['Remaining (SAR eq.)', fmtMoney(totals.remaining)],
                  ],
                })
              )
                ctx.notify('Pop-up blocked: allow pop-ups to print / export PDF.', 'error');
            }}
          />
          {ctx.canWrite && (
            <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
              <Plus className="h-4 w-4" /> Add Payment
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-2 border-b border-slate-100 px-4 py-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <input className={`${inputCls} pl-8`} placeholder="Search description, entity, category…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className={inputCls} value={entityF} onChange={(e) => setEntityF(e.target.value)}>
          <option value="">All entities</option>
          {entities.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <select className={inputCls} value={categoryF} onChange={(e) => setCategoryF(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <select className={inputCls} value={statusF} onChange={(e) => setStatusF(e.target.value)}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="partial">Partial</option>
          <option value="paid">Paid</option>
        </select>
        <label className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 accent-teal-700"
            checked={hidePaid}
            onChange={(e) => {
              setHidePaid(e.target.checked);
              safeSet(local, LS.hidePaid, e.target.checked ? '1' : '0');
            }}
          />
          Hide Paid Payments
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50">
            <tr>
              <SortTh label="Due Date" k="due_date" sort={sort} setSort={setSort} />
              <th className={thCls}>Days Remaining</th>
              <SortTh label="Entity" k="entity" sort={sort} setSort={setSort} />
              <th className={thCls}>Category</th>
              <th className={thCls}>Description</th>
              <SortTh label="Total" k="total_amount" sort={sort} setSort={setSort} right />
              <th className={`${thCls} text-right`}>Paid</th>
              <SortTh label="Remaining" k="remaining" sort={sort} setSort={setSort} right />
              <SortTh label="Status" k="status" sort={sort} setSort={setSort} />
              <th className={`${thCls} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && (
              <tr>
                <td colSpan={10} className="px-3 py-10 text-center text-sm text-slate-400">
                  No payments match the current filters.
                </td>
              </tr>
            )}
            {rows.map((p) => {
              const paid = p.status === 'paid';
              return (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className={tdCls}>{fmtDate(p.due_date)}</td>
                  <td className={tdCls}>
                    <DaysBadge dueDate={p.due_date} paid={paid} />
                  </td>
                  <td className={`${tdCls} font-medium text-slate-800`}>{entityName.get(p.entity_id ?? '') ?? '—'}</td>
                  <td className={tdCls}>{categoryName.get(p.category_id ?? '') ?? '—'}</td>
                  <td className={`${tdCls} max-w-[280px] truncate whitespace-normal`} title={p.description}>
                    <span className="line-clamp-2">{p.description || '—'}</span>
                    {p.is_recurring && (
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-sky-700">
                        <RotateCcw className="h-3 w-3" /> {p.recurring_interval ?? 'recurring'}
                      </span>
                    )}
                  </td>
                  <td className={`${tdCls} text-right tabular-nums`}>{fmtMoney(p.total_amount, p.currency)}</td>
                  <td className={`${tdCls} text-right tabular-nums text-slate-500`}>{fmtNum(p.paid_amount)}</td>
                  <td className={`${tdCls} text-right font-semibold tabular-nums`}>{fmtNum(paymentRemaining(p))}</td>
                  <td className={tdCls}>
                    <Badge tone={paid ? 'green' : p.status === 'partial' ? 'blue' : 'slate'}>{p.status}</Badge>
                  </td>
                  <td className={`${tdCls} text-right`}>
                    {ctx.canWrite ? (
                      <div className="flex justify-end gap-1">
                        {!paid && (
                          <button type="button" className={`${btnBase} bg-emerald-600 px-2 py-1 text-xs text-white hover:bg-emerald-700`} onClick={() => setPaying(p)}>
                            <CircleDollarSign className="h-3.5 w-3.5" /> Pay
                          </button>
                        )}
                        <button type="button" className={iconBtn} title="Edit" onClick={() => setEditing(p)}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" className={`${iconBtn} hover:text-red-600`} title="Delete" onClick={() => void remove(p)}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Read-only</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          {rows.length > 0 && (
            <tfoot className="bg-slate-50 text-sm font-semibold text-slate-700">
              <tr>
                <td className="px-3 py-2.5" colSpan={5}>
                  Totals (SAR equivalent)
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{fmtNum(totals.total)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{fmtNum(totals.paid)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{fmtNum(totals.remaining)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {editing && (
        <PaymentForm
          ctx={ctx}
          payment={editing === 'new' ? null : editing}
          entities={entities}
          categories={categories}
          entityOps={entityOps}
          categoryOps={categoryOps}
          onClose={() => setEditing(null)}
        />
      )}
      {paying && (
        <PayModal ctx={ctx} payment={paying} label={entityName.get(paying.entity_id ?? '') ?? paying.description} onClose={() => setPaying(null)} />
      )}
    </section>
  );
}

function PaymentForm({
  ctx,
  payment,
  entities,
  categories,
  entityOps,
  categoryOps,
  onClose,
}: {
  ctx: Ctx;
  payment: Payment | null;
  entities: Named[];
  categories: Named[];
  entityOps: { onAdd: (n: string) => Promise<string | null>; onDelete: (i: Named) => Promise<void> };
  categoryOps: { onAdd: (n: string) => Promise<string | null>; onDelete: (i: Named) => Promise<void> };
  onClose: () => void;
}) {
  const [entityId, setEntityId] = useState<string | null>(payment?.entity_id ?? null);
  const [categoryId, setCategoryId] = useState<string | null>(payment?.category_id ?? null);
  const [description, setDescription] = useState(payment?.description ?? '');
  const [total, setTotal] = useState(payment ? String(payment.total_amount) : '');
  const [paid, setPaid] = useState(payment ? String(payment.paid_amount) : '0');
  const [currency, setCurrency] = useState<Currency>(payment?.currency ?? 'SAR');
  const [dueDate, setDueDate] = useState(payment?.due_date ?? todayISO());
  const [recurring, setRecurring] = useState(payment?.is_recurring ?? false);
  const [interval, setInterval] = useState<Interval>(payment?.recurring_interval ?? 'monthly');
  const [notes, setNotes] = useState(payment?.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const t = round2(num(total));
    const pd = round2(num(paid));
    if (!entityId) return setError('Please select or add an entity.');
    if (t <= 0) return setError('Total amount must be greater than zero.');
    if (pd < 0 || pd > t) return setError('Paid amount must be between 0 and the total amount.');
    if (!dueDate) return setError('Due date is required.');
    setBusy(true);
    setError('');
    const record = {
      company_id: ctx.companyId,
      entity_id: entityId,
      category_id: categoryId,
      description: description.trim(),
      total_amount: t,
      paid_amount: pd,
      currency,
      due_date: dueDate,
      status: derivePayStatus(t, pd),
      is_recurring: recurring,
      recurring_interval: recurring ? interval : null,
      notes: notes.trim() || null,
    };
    const res = payment
      ? await supabase.from(T.payments).update(record).eq('id', payment.id)
      : await supabase.from(T.payments).insert({ ...record, created_by: ctx.userId });
    setBusy(false);
    if (res.error) return setError(res.error.message);
    ctx.notify(payment ? 'Payment updated' : 'Payment added');
    void ctx.reload();
    onClose();
  };

  return (
    <Modal title={payment ? 'Edit Required Payment' : 'Add Required Payment'} icon={<Receipt className="h-5 w-5 text-teal-700" />} onClose={onClose} wide>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Entity *">
          <SearchableSelect items={entities} value={entityId} onChange={setEntityId} placeholder="Select entity…" {...entityOps} />
        </Field>
        <Field label="Category">
          <SearchableSelect items={categories} value={categoryId} onChange={setCategoryId} placeholder="Select category…" {...categoryOps} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Customs duties – shipment #452" />
          </Field>
        </div>
        <Field label="Total Amount *">
          <input type="number" step="0.01" min="0" required className={inputCls} value={total} onChange={(e) => setTotal(e.target.value)} />
        </Field>
        <Field label="Currency">
          <select className={inputCls} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Due Date *">
          <input type="date" required className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </Field>
        <Field label="Paid Amount" hint={payment ? 'Correct only if needed; use “Pay” to record payments.' : 'Usually 0 for a new obligation.'}>
          <input type="number" step="0.01" min="0" className={inputCls} value={paid} onChange={(e) => setPaid(e.target.value)} />
        </Field>
        <div className="flex items-center gap-3 sm:col-span-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-teal-700" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} />
            Recurring payment
          </label>
          {recurring && (
            <select className={`${inputCls} max-w-[180px]`} value={interval} onChange={(e) => setInterval(e.target.value as Interval)}>
              {INTERVALS.map((i) => (
                <option key={i} value={i}>
                  {i[0].toUpperCase() + i.slice(1)}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="sm:col-span-2">
          <Field label="Notes">
            <textarea rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <ErrorText msg={error} />
          <FormActions busy={busy} onCancel={onClose} label={payment ? 'Save Changes' : 'Add Payment'} />
        </div>
      </form>
    </Modal>
  );
}

function PayModal({ ctx, payment, label, onClose }: { ctx: Ctx; payment: Payment; label: string; onClose: () => void }) {
  const remaining = paymentRemaining(payment);
  const [amount, setAmount] = useState(String(remaining));
  const [date, setDate] = useState(todayISO());
  const [createNext, setCreateNext] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const amt = round2(num(amount));
  const newPaid = round2(payment.paid_amount + amt);
  const willBePaid = newPaid >= payment.total_amount - 0.004;
  const nextDue = payment.is_recurring && payment.recurring_interval ? addInterval(payment.due_date, payment.recurring_interval) : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (amt <= 0) return setError('Amount must be greater than zero.');
    if (amt > remaining + 0.004) return setError(`Amount exceeds the remaining balance (${fmtMoney(remaining, payment.currency)}).`);
    setBusy(true);
    setError('');
    const paidAmount = Math.min(payment.total_amount, newPaid);
    const { error: err } = await supabase
      .from(T.payments)
      .update({ paid_amount: paidAmount, status: derivePayStatus(payment.total_amount, paidAmount), last_payment_date: date })
      .eq('id', payment.id);
    if (err) {
      setBusy(false);
      return setError(err.message);
    }
    let msg = willBePaid ? 'Payment fully settled' : `Partial payment of ${fmtMoney(amt, payment.currency)} recorded`;
    if (willBePaid && nextDue && createNext) {
      // Avoid duplicating a cycle that already exists.
      const { data: existing } = await supabase
        .from(T.payments)
        .select('id')
        .eq('company_id', payment.company_id)
        .eq('due_date', nextDue)
        .eq('description', payment.description)
        .limit(1);
      if (!existing || existing.length === 0) {
        const { error: insErr } = await supabase.from(T.payments).insert({
          company_id: payment.company_id,
          entity_id: payment.entity_id,
          category_id: payment.category_id,
          description: payment.description,
          total_amount: payment.total_amount,
          paid_amount: 0,
          currency: payment.currency,
          due_date: nextDue,
          status: 'pending',
          is_recurring: true,
          recurring_interval: payment.recurring_interval,
          notes: payment.notes || null,
          created_by: ctx.userId,
        });
        msg += insErr ? ` — next cycle NOT created: ${insErr.message}` : ` — next cycle created for ${fmtDate(nextDue)}`;
      } else {
        msg += ' — next cycle already exists';
      }
    }
    setBusy(false);
    ctx.notify(msg);
    void ctx.reload();
    onClose();
  };

  return (
    <Modal title="Record Payment" icon={<CircleDollarSign className="h-5 w-5 text-emerald-600" />} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-sm">
          <div>
            <p className="text-xs text-slate-500">Total</p>
            <p className="font-semibold tabular-nums">{fmtMoney(payment.total_amount, payment.currency)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Paid</p>
            <p className="font-semibold tabular-nums">{fmtNum(payment.paid_amount)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Remaining</p>
            <p className="font-semibold tabular-nums text-red-700">{fmtNum(remaining)}</p>
          </div>
        </div>
        <p className="text-sm text-slate-600">
          <span className="font-medium text-slate-800">{label}</span> · due {fmtDate(payment.due_date)}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`Amount (${payment.currency})`}>
            <div className="flex gap-2">
              <input type="number" step="0.01" min="0" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} />
              <button type="button" className={btnSecondary} onClick={() => setAmount(String(remaining))}>
                Full
              </button>
            </div>
          </Field>
          <Field label="Payment Date">
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        <p className="text-sm">
          Status after this payment:{' '}
          <Badge tone={willBePaid ? 'green' : 'blue'}>{willBePaid ? 'paid' : amt > 0 || payment.paid_amount > 0 ? 'partial' : 'pending'}</Badge>
        </p>
        {willBePaid && nextDue && (
          <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-800">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-sky-700" checked={createNext} onChange={(e) => setCreateNext(e.target.checked)} />
            <span>
              This is a <strong>{payment.recurring_interval}</strong> recurring payment. Create the next cycle due on <strong>{fmtDate(nextDue)}</strong>.
            </span>
          </label>
        )}
        <ErrorText msg={error} />
        <FormActions busy={busy} onCancel={onClose} label="Record Payment" />
      </form>
    </Modal>
  );
}

/* ================================================================== */
/* Tab 2: Bank Facilities                                              */
/* ================================================================== */

function FacilitiesTab({ ctx, facilities, drawdowns }: { ctx: Ctx; facilities: Facility[]; drawdowns: Drawdown[] }) {
  const [editFac, setEditFac] = useState<Facility | 'new' | null>(null);
  const [editDD, setEditDD] = useState<Drawdown | 'new' | null>(null);
  const [statusF, setStatusF] = useState<'' | LifeStatus>('active');
  const [bankF, setBankF] = useState('');
  const [search, setSearch] = useState('');
  const today = todayISO();

  const facById = useMemo(() => new Map(facilities.map((f) => [f.id, f] as const)), [facilities]);
  const stats = useMemo(() => new Map(facilities.map((f) => [f.id, facilityStats(f, drawdowns)] as const)), [facilities, drawdowns]);

  const ddRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return drawdowns
      .filter((d) => (!statusF || d.status === statusF) && (!bankF || d.facility_id === bankF))
      .filter((d) => !term || `${d.reference_no} ${d.purpose} ${facById.get(d.facility_id)?.bank_name ?? ''}`.toLowerCase().includes(term))
      .sort((a, b) => a.maturity_date.localeCompare(b.maturity_date));
  }, [drawdowns, statusF, bankF, search, facById]);

  const settle = async (d: Drawdown, reactivate = false) => {
    const bank = facById.get(d.facility_id)?.bank_name ?? 'bank';
    const q = reactivate
      ? `Re-activate drawdown ${d.reference_no || ''}? Its amount will be deducted from ${bank}'s available balance again.`
      : `Settle drawdown ${d.reference_no || ''} (${fmtMoney(d.amount, facById.get(d.facility_id)?.currency)})? The amount will be restored to ${bank}'s available balance.`;
    if (!window.confirm(q)) return;
    const { error } = await supabase
      .from(T.drawdowns)
      .update(reactivate ? { status: 'active', settled_at: null } : { status: 'settled', settled_at: today })
      .eq('id', d.id);
    if (error) ctx.notify(`Update failed: ${error.message}`, 'error');
    else {
      ctx.notify(reactivate ? 'Drawdown re-activated' : 'Drawdown settled — limit restored');
      void ctx.reload();
    }
  };
  const removeDD = async (d: Drawdown) => {
    if (!window.confirm(`Delete drawdown ${d.reference_no || ''}? This cannot be undone.`)) return;
    const { error } = await supabase.from(T.drawdowns).delete().eq('id', d.id);
    if (error) ctx.notify(`Delete failed: ${error.message}`, 'error');
    else {
      ctx.notify('Drawdown deleted');
      void ctx.reload();
    }
  };
  const removeFac = async (f: Facility) => {
    if (!window.confirm(`Delete facility "${f.bank_name}" and ALL its drawdowns? This cannot be undone.`)) return;
    const { error } = await supabase.from(T.facilities).delete().eq('id', f.id);
    if (error) ctx.notify(`Delete failed: ${error.message}`, 'error');
    else {
      ctx.notify('Facility deleted');
      void ctx.reload();
    }
  };

  /* Exports cover the bank summary + the filtered drawdowns list. */
  const sumHeaders = ['Bank', 'Currency', 'Total Limit', 'Used Amount', 'Available Balance', 'Utilisation %', 'Admin Fee %', 'Annual Profit %', 'Active Drawdowns'];
  const sumRows = (): Cell[][] =>
    facilities.map((f) => {
      const s = stats.get(f.id)!;
      return [f.bank_name, f.currency, f.total_limit, s.used, s.available, round2(s.utilization * 100), f.admin_fee_rate, f.profit_rate, s.activeCount];
    });
  const ddHeaders = ['Bank', 'Reference No.', 'Purpose', 'Currency', 'Amount', 'Drawdown Date', 'Maturity Date', 'Duration (Days)', 'Est. Profit', 'Admin Fee', 'Days to Maturity', 'Status'];
  const ddExport = (): Cell[][] =>
    ddRows.map((d) => {
      const f = facById.get(d.facility_id);
      return [
        f?.bank_name ?? '',
        d.reference_no,
        d.purpose,
        f?.currency ?? '',
        d.amount,
        d.drawdown_date,
        d.maturity_date,
        drawdownDays(d),
        drawdownProfit(d, f),
        drawdownAdminFee(d, f),
        d.status === 'active' ? daysBetween(today, d.maturity_date) : '',
        d.status,
      ];
    });
  const fileBase = buildFileName(ctx.companyName, 'Bank_Facilities');
  const filters = () => [statusF ? `Status: ${statusF}` : 'All statuses', ...(bankF ? [`Bank: ${facById.get(bankF)?.bank_name}`] : []), ...(search.trim() ? [`Search: "${search.trim()}"`] : [])];

  const totalsSAR = facilities.reduce(
    (acc, f) => {
      const s = stats.get(f.id)!;
      acc.limit += toSAR(f.total_limit, f.currency);
      acc.used += toSAR(s.used, f.currency);
      acc.available += toSAR(s.available, f.currency);
      return acc;
    },
    { limit: 0, used: 0, available: 0 },
  );

  return (
    <div className="space-y-5">
      {/* Bank summary */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <h2 className="flex items-center gap-2 font-semibold text-slate-800">
            <Landmark className="h-4 w-4 text-teal-700" /> Bank Summary
          </h2>
          <div className="flex flex-wrap gap-2">
            <ExportBar
              onCsv={() => {
                downloadCSV(`${fileBase}_Summary`, sumHeaders, sumRows());
                downloadCSV(`${fileBase}_Drawdowns`, ddHeaders, ddExport());
              }}
              onPdf={() => {
                const ok = printReport({
                  fileBase,
                  company: ctx.companyName,
                  title: 'Bank Facilities — Drawdowns',
                  headers: ddHeaders,
                  rows: ddExport(),
                  numericCols: [4, 7, 8, 9, 10],
                  filters: filters(),
                  cards: facilities.slice(0, 10).map((f) => {
                    const s = stats.get(f.id)!;
                    return {
                      label: `${f.bank_name} available`,
                      value: fmtMoney(s.available, f.currency),
                      tone: s.available < 0 ? 'bad' : s.utilization >= 0.85 ? 'warn' : 'good',
                    };
                  }),
                  totals: [
                    ['Total limits (SAR eq.)', fmtMoney(totalsSAR.limit)],
                    ['Used (SAR eq.)', fmtMoney(totalsSAR.used)],
                    ['Available (SAR eq.)', fmtMoney(totalsSAR.available)],
                  ],
                });
                if (!ok) ctx.notify('Pop-up blocked: allow pop-ups to print / export PDF.', 'error');
              }}
            />
            {ctx.canWrite && (
              <>
                <button type="button" className={btnSecondary} onClick={() => setEditFac('new')}>
                  <Plus className="h-4 w-4" /> Add Bank Facility
                </button>
                <button type="button" className={btnPrimary} onClick={() => setEditDD('new')} disabled={facilities.length === 0}>
                  <Plus className="h-4 w-4" /> New Drawdown
                </button>
              </>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                {['Bank', 'Total Limit', 'Used Amount', 'Available Balance', 'Utilisation', 'Admin Fee %', 'Annual Profit Margin %', ''].map((h, i) => (
                  <th key={i} className={`${thCls} ${i > 0 && i < 7 ? 'text-right' : ''}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {facilities.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-sm text-slate-400">
                    No bank facilities yet.
                  </td>
                </tr>
              )}
              {facilities.map((f) => {
                const s = stats.get(f.id)!;
                const pct = Math.min(100, Math.max(0, s.utilization * 100));
                return (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className={`${tdCls} font-medium text-slate-800`}>
                      {f.bank_name}
                      <span className="ml-2 text-xs text-slate-400">{s.activeCount} active</span>
                    </td>
                    <td className={`${tdCls} text-right tabular-nums`}>{fmtMoney(f.total_limit, f.currency)}</td>
                    <td className={`${tdCls} text-right tabular-nums`}>{fmtNum(s.used)}</td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums ${s.available < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{fmtNum(s.available)}</td>
                    <td className={`${tdCls} text-right`}>
                      <div className="ml-auto flex w-32 items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div className={`h-full ${pct >= 85 ? 'bg-red-500' : pct >= 60 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-10 text-xs tabular-nums">{(s.utilization * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className={`${tdCls} text-right tabular-nums`}>{f.admin_fee_rate.toFixed(2)}%</td>
                    <td className={`${tdCls} text-right tabular-nums`}>{f.profit_rate.toFixed(2)}%</td>
                    <td className={`${tdCls} text-right`}>
                      {ctx.canWrite && (
                        <div className="flex justify-end gap-1">
                          <button type="button" className={iconBtn} title="Edit" onClick={() => setEditFac(f)}>
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" className={`${iconBtn} hover:text-red-600`} title="Delete" onClick={() => void removeFac(f)}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {facilities.length > 0 && (
              <tfoot className="bg-slate-50 text-sm font-semibold text-slate-700">
                <tr>
                  <td className="px-3 py-2.5">Totals (SAR eq.)</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{fmtNum(totalsSAR.limit)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{fmtNum(totalsSAR.used)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{fmtNum(totalsSAR.available)}</td>
                  <td colSpan={4} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      {/* Drawdowns */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <h2 className="flex items-center gap-2 font-semibold text-slate-800">
            <Banknote className="h-4 w-4 text-teal-700" /> Drawdowns <Badge tone="slate">{ddRows.length}</Badge>
          </h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input className={`${inputCls} w-56 pl-8`} placeholder="Search ref / purpose…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className={`${inputCls} w-44`} value={bankF} onChange={(e) => setBankF(e.target.value)}>
              <option value="">All banks</option>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.bank_name}
                </option>
              ))}
            </select>
            <select className={`${inputCls} w-36`} value={statusF} onChange={(e) => setStatusF(e.target.value as '' | LifeStatus)}>
              <option value="active">Active</option>
              <option value="settled">Settled</option>
              <option value="">All</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                {['Bank', 'Reference No.', 'Purpose', 'Amount', 'Drawdown Date', 'Maturity Date', 'Duration (Days)', 'Est. Profit Margin', 'Status', 'Actions'].map((h, i) => (
                  <th key={h} className={`${thCls} ${[3, 6, 7].includes(i) || i === 9 ? 'text-right' : ''}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ddRows.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-3 py-10 text-center text-sm text-slate-400">
                    No drawdowns match the current filters.
                  </td>
                </tr>
              )}
              {ddRows.map((d) => {
                const f = facById.get(d.facility_id);
                const toMat = daysBetween(today, d.maturity_date);
                return (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className={`${tdCls} font-medium text-slate-800`}>{f?.bank_name ?? '—'}</td>
                    <td className={tdCls}>{d.reference_no || '—'}</td>
                    <td className={`${tdCls} max-w-[240px] truncate`} title={d.purpose}>
                      {d.purpose || '—'}
                    </td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums`}>{fmtMoney(d.amount, f?.currency)}</td>
                    <td className={tdCls}>{fmtDate(d.drawdown_date)}</td>
                    <td className={tdCls}>
                      {fmtDate(d.maturity_date)}
                      {d.status === 'active' && (
                        <span className="ml-2">
                          {toMat < 0 ? <Badge tone="red">{Math.abs(toMat)}d past</Badge> : toMat <= 30 ? <Badge tone="amber">in {toMat}d</Badge> : null}
                        </span>
                      )}
                    </td>
                    <td className={`${tdCls} text-right tabular-nums`}>{drawdownDays(d)}</td>
                    <td className={`${tdCls} text-right tabular-nums`} title={`${fmtNum(d.amount)} × ${f?.profit_rate ?? 0}% × ${drawdownDays(d)} / 360`}>
                      {fmtNum(drawdownProfit(d, f))}
                    </td>
                    <td className={tdCls}>
                      {d.status === 'active' ? <Badge tone="blue">active</Badge> : <Badge tone="green">settled {d.settled_at ? fmtDate(d.settled_at) : ''}</Badge>}
                    </td>
                    <td className={`${tdCls} text-right`}>
                      {ctx.canWrite ? (
                        <div className="flex justify-end gap-1">
                          {d.status === 'active' ? (
                            <button type="button" className={`${btnBase} bg-emerald-600 px-2 py-1 text-xs text-white hover:bg-emerald-700`} onClick={() => void settle(d)}>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Settle Drawdown
                            </button>
                          ) : (
                            <button type="button" className={iconBtn} title="Re-activate" onClick={() => void settle(d, true)}>
                              <RotateCcw className="h-4 w-4" />
                            </button>
                          )}
                          <button type="button" className={iconBtn} title="Edit" onClick={() => setEditDD(d)}>
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" className={`${iconBtn} hover:text-red-600`} title="Delete" onClick={() => void removeDD(d)}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Read-only</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {editFac && <FacilityForm ctx={ctx} facility={editFac === 'new' ? null : editFac} onClose={() => setEditFac(null)} />}
      {editDD && (
        <DrawdownForm ctx={ctx} drawdown={editDD === 'new' ? null : editDD} facilities={facilities} drawdowns={drawdowns} onClose={() => setEditDD(null)} />
      )}
    </div>
  );
}

function FacilityForm({ ctx, facility, onClose }: { ctx: Ctx; facility: Facility | null; onClose: () => void }) {
  const [bank, setBank] = useState(facility?.bank_name ?? '');
  const [limit, setLimit] = useState(facility ? String(facility.total_limit) : '');
  const [currency, setCurrency] = useState<Currency>(facility?.currency ?? 'SAR');
  const [fee, setFee] = useState(facility ? String(facility.admin_fee_rate) : '0');
  const [rate, setRate] = useState(facility ? String(facility.profit_rate) : '');
  const [notes, setNotes] = useState(facility?.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!bank.trim()) return setError('Bank name is required.');
    if (num(limit) < 0) return setError('Total limit cannot be negative.');
    setBusy(true);
    setError('');
    const rec = {
      company_id: ctx.companyId,
      bank_name: bank.trim(),
      total_limit: round2(num(limit)),
      currency,
      admin_fee_rate: num(fee),
      profit_rate: num(rate),
      notes: notes.trim() || null,
    };
    const res = facility ? await supabase.from(T.facilities).update(rec).eq('id', facility.id) : await supabase.from(T.facilities).insert(rec);
    setBusy(false);
    if (res.error) return setError(res.error.message);
    ctx.notify(facility ? 'Facility updated' : 'Facility added');
    void ctx.reload();
    onClose();
  };

  return (
    <Modal title={facility ? 'Edit Bank Facility' : 'Add Bank Facility'} icon={<Landmark className="h-5 w-5 text-teal-700" />} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Bank Name *">
            <input required className={inputCls} value={bank} onChange={(e) => setBank(e.target.value)} />
          </Field>
        </div>
        <Field label="Total Limit *">
          <input type="number" step="0.01" min="0" required className={inputCls} value={limit} onChange={(e) => setLimit(e.target.value)} />
        </Field>
        <Field label="Currency">
          <select className={inputCls} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Admin Fee %" hint="One-off fee on each drawdown amount">
          <input type="number" step="0.0001" min="0" className={inputCls} value={fee} onChange={(e) => setFee(e.target.value)} />
        </Field>
        <Field label="Annual Profit Margin %" hint="Actual/360 basis">
          <input type="number" step="0.0001" min="0" className={inputCls} value={rate} onChange={(e) => setRate(e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Notes">
            <textarea rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <ErrorText msg={error} />
          <FormActions busy={busy} onCancel={onClose} label={facility ? 'Save Changes' : 'Add Facility'} />
        </div>
      </form>
    </Modal>
  );
}

function DrawdownForm({
  ctx,
  drawdown,
  facilities,
  drawdowns,
  onClose,
}: {
  ctx: Ctx;
  drawdown: Drawdown | null;
  facilities: Facility[];
  drawdowns: Drawdown[];
  onClose: () => void;
}) {
  const [facilityId, setFacilityId] = useState(drawdown?.facility_id ?? facilities[0]?.id ?? '');
  const [ref, setRef] = useState(drawdown?.reference_no ?? '');
  const [purpose, setPurpose] = useState(drawdown?.purpose ?? '');
  const [amount, setAmount] = useState(drawdown ? String(drawdown.amount) : '');
  const [ddDate, setDdDate] = useState(drawdown?.drawdown_date ?? todayISO());
  const [matDate, setMatDate] = useState(drawdown?.maturity_date ?? addDays(todayISO(), 90));
  const [notes, setNotes] = useState(drawdown?.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const fac = facilities.find((f) => f.id === facilityId);
  const st = fac ? facilityStats(fac, drawdowns) : null;
  // When editing an active drawdown on the same facility, its own amount is available to it.
  const ownBack = drawdown && drawdown.status === 'active' && drawdown.facility_id === facilityId ? drawdown.amount : 0;
  const available = st ? round2(st.available + ownBack) : 0;
  const amt = round2(num(amount));
  const days = ddDate && matDate ? daysBetween(ddDate, matDate) : 0;
  const estProfit = fac ? round2((amt * fac.profit_rate * Math.max(0, days)) / 100 / 360) : 0;
  const estFee = fac ? round2((amt * fac.admin_fee_rate) / 100) : 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fac) return setError('Select a bank facility.');
    if (amt <= 0) return setError('Amount must be greater than zero.');
    if (days < 0) return setError('Maturity date must be on or after the drawdown date.');
    const isActive = !drawdown || drawdown.status === 'active';
    if (isActive && amt > available + 0.004) return setError(`Amount exceeds the available balance of ${fmtMoney(available, fac.currency)}.`);
    setBusy(true);
    setError('');
    const rec = {
      company_id: ctx.companyId,
      facility_id: facilityId,
      reference_no: ref.trim() || null,
      purpose: purpose.trim() || null,
      amount: amt,
      drawdown_date: ddDate,
      maturity_date: matDate,
      notes: notes.trim() || null,
    };
    const res = drawdown
      ? await supabase.from(T.drawdowns).update(rec).eq('id', drawdown.id)
      : await supabase.from(T.drawdowns).insert({ ...rec, status: 'active' });
    setBusy(false);
    if (res.error) return setError(res.error.message);
    ctx.notify(drawdown ? 'Drawdown updated' : 'Drawdown recorded');
    void ctx.reload();
    onClose();
  };

  return (
    <Modal title={drawdown ? 'Edit Drawdown' : 'New Drawdown'} icon={<Banknote className="h-5 w-5 text-teal-700" />} onClose={onClose} wide>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Bank Facility *">
          <select className={inputCls} value={facilityId} onChange={(e) => setFacilityId(e.target.value)}>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.bank_name} ({f.currency})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Reference No.">
          <input className={inputCls} value={ref} onChange={(e) => setRef(e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Purpose">
            <input className={inputCls} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. LC settlement – supplier X" />
          </Field>
        </div>
        <Field label={`Amount (${fac?.currency ?? ''}) *`} hint={fac ? `Available: ${fmtMoney(available, fac.currency)}` : undefined}>
          <input type="number" step="0.01" min="0" required className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <div />
        <Field label="Drawdown Date *">
          <input type="date" required className={inputCls} value={ddDate} onChange={(e) => setDdDate(e.target.value)} />
        </Field>
        <Field label="Maturity Date *">
          <input type="date" required className={inputCls} value={matDate} onChange={(e) => setMatDate(e.target.value)} />
        </Field>
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-sm sm:col-span-2">
          <div>
            <p className="text-xs text-slate-500">Financing Duration</p>
            <p className="font-semibold">{Math.max(0, days)} days</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Est. Profit ({fac?.profit_rate ?? 0}% / 360)</p>
            <p className="font-semibold tabular-nums">{fmtMoney(estProfit, fac?.currency)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Admin Fee ({fac?.admin_fee_rate ?? 0}%)</p>
            <p className="font-semibold tabular-nums">{fmtMoney(estFee, fac?.currency)}</p>
          </div>
        </div>
        <div className="sm:col-span-2">
          <Field label="Notes">
            <textarea rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <ErrorText msg={error} />
          <FormActions busy={busy} onCancel={onClose} label={drawdown ? 'Save Changes' : 'Record Drawdown'} />
        </div>
      </form>
    </Modal>
  );
}

/* ================================================================== */
/* Tab 3: Individual Financing — Revolving Tranches                     */
/* ================================================================== */

function IndividualTab({
  ctx,
  financiers,
  tranches,
  repayments,
}: {
  ctx: Ctx;
  financiers: Financier[];
  tranches: Tranche[];
  repayments: Repayment[];
}) {
  const today = todayISO();
  const [finF, setFinF] = useState('');
  const [statusF, setStatusF] = useState<'' | LifeStatus>('');
  const [editFin, setEditFin] = useState<Financier | 'new' | null>(null);
  const [editTr, setEditTr] = useState<Tranche | 'new' | null>(null);
  const [repay, setRepay] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const finById = useMemo(() => new Map(financiers.map((f) => [f.id, f] as const)), [financiers]);
  const trById = useMemo(() => new Map(tranches.map((t) => [t.id, t] as const)), [tranches]);
  const summaries = useMemo(
    () => new Map(financiers.map((f) => [f.id, summarizeFinancier(f.id, tranches, repayments, today)] as const)),
    [financiers, tranches, repayments, today],
  );
  const rows = useMemo(
    () =>
      tranches
        .filter((t) => (!finF || t.financier_id === finF) && (!statusF || t.status === statusF))
        .sort((a, b) => a.funding_date.localeCompare(b.funding_date) || a.created_at.localeCompare(b.created_at)),
    [tranches, finF, statusF],
  );
  const repRows = useMemo(
    () =>
      repayments
        .filter((r) => !finF || r.financier_id === finF)
        .sort((a, b) => b.repayment_date.localeCompare(a.repayment_date) || b.created_at.localeCompare(a.created_at)),
    [repayments, finF],
  );

  const removeFin = async (f: Financier) => {
    if (!window.confirm(`Delete financier "${f.name}" with ALL tranches and repayments? This cannot be undone.`)) return;
    const { error } = await supabase.from(T.financiers).delete().eq('id', f.id);
    if (error) ctx.notify(`Delete failed: ${error.message}`, 'error');
    else {
      ctx.notify('Financier deleted');
      void ctx.reload();
    }
  };
  const removeTr = async (t: Tranche) => {
    if (repayments.some((r) => r.tranche_id === t.id)) {
      ctx.notify('This tranche has repayments recorded and cannot be deleted.', 'error');
      return;
    }
    if (!window.confirm(`Delete tranche ${t.reference || fmtDate(t.funding_date)}? This cannot be undone.`)) return;
    const { error } = await supabase.from(T.tranches).delete().eq('id', t.id);
    if (error) ctx.notify(`Delete failed: ${error.message}`, 'error');
    else {
      ctx.notify('Tranche deleted');
      void ctx.reload();
    }
  };

  const headers = ['Financier', 'Reference', 'Funding Date', 'Currency', 'Original Amount', 'Repaid Principal', 'Remaining Principal', 'Rate %', 'Elapsed Days', 'Frozen Profit', 'Accrued Profit', 'Status', 'Settled At'];
  const exportRows = (): Cell[][] =>
    rows.map((t) => [
      finById.get(t.financier_id)?.name ?? '',
      t.reference,
      t.funding_date,
      t.currency,
      t.principal_amount,
      t.repaid_principal,
      trancheRemaining(t),
      t.profit_rate,
      trancheElapsed(t, today),
      t.accrued_profit_frozen,
      trancheAccrued(t, today),
      t.status,
      t.settled_at ?? '',
    ]);
  const fileBase = buildFileName(ctx.companyName, 'Individual_Financing');
  const visibleFin = financiers.filter((f) => !finF || f.id === finF);
  const tot = visibleFin.reduce(
    (a, f) => {
      const s = summaries.get(f.id)!;
      a.remaining += toSAR(s.remaining, s.currency);
      a.net += toSAR(s.netUnpaid, s.currency);
      return a;
    },
    { remaining: 0, net: 0 },
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <h2 className="flex items-center gap-2 font-semibold text-slate-800">
            <Users className="h-4 w-4 text-teal-700" /> Individual Financiers
          </h2>
          <div className="flex flex-wrap gap-2">
            <select className={`${inputCls} w-48`} value={finF} onChange={(e) => setFinF(e.target.value)}>
              <option value="">All financiers</option>
              {financiers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <ExportBar
              onCsv={() => {
                downloadCSV(`${fileBase}_Tranches`, headers, exportRows());
                downloadCSV(
                  `${fileBase}_Repayments`,
                  ['Date', 'Financier', 'Tranche', 'Type', 'Amount', 'Notes'],
                  repRows.map((r) => [
                    r.repayment_date,
                    finById.get(r.financier_id)?.name ?? '',
                    (r.tranche_id && trById.get(r.tranche_id)?.reference) || '',
                    r.repayment_type,
                    r.amount,
                    r.notes,
                  ]),
                );
              }}
              onPdf={() => {
                const ok = printReport({
                  fileBase,
                  company: ctx.companyName,
                  title: 'Individual Financing — Revolving Tranches',
                  headers,
                  rows: exportRows(),
                  numericCols: [4, 5, 6, 7, 8, 9, 10],
                  filters: [
                    ...(finF ? [`Financier: ${finById.get(finF)?.name}`] : []),
                    ...(statusF ? [`Status: ${statusF}`] : []),
                    `Profit accrued to ${today} (Actual/365)`,
                  ],
                  cards: visibleFin.slice(0, 10).map((f) => {
                    const s = summaries.get(f.id)!;
                    return { label: `${f.name} — remaining + net profit`, value: fmtMoney(s.remaining + s.netUnpaid, s.currency), tone: s.netUnpaid > 0 ? 'warn' : 'good' };
                  }),
                  totals: [
                    ['Remaining principal (SAR eq.)', fmtMoney(tot.remaining)],
                    ['Net unpaid profit (SAR eq.)', fmtMoney(tot.net)],
                    ['Total exposure (SAR eq.)', fmtMoney(tot.remaining + tot.net)],
                  ],
                });
                if (!ok) ctx.notify('Pop-up blocked: allow pop-ups to print / export PDF.', 'error');
              }}
            />
            {ctx.canWrite && (
              <>
                <button type="button" className={btnSecondary} onClick={() => setEditFin('new')}>
                  <Plus className="h-4 w-4" /> Add Financier
                </button>
                <button type="button" className={btnSecondary} onClick={() => setEditTr('new')} disabled={!financiers.length}>
                  <Plus className="h-4 w-4" /> New Tranche
                </button>
                <button type="button" className={btnPrimary} onClick={() => setRepay(true)} disabled={!tranches.length}>
                  <HandCoins className="h-4 w-4" /> Record Repayment
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-3 p-4 md:grid-cols-2 2xl:grid-cols-3">
          {visibleFin.length === 0 && <p className="text-sm text-slate-400">No financiers yet.</p>}
          {visibleFin.map((f) => {
            const s = summaries.get(f.id)!;
            const c = s.currency;
            return (
              <div key={f.id} className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-800">{f.name}</p>
                    <p className="text-xs text-slate-500">
                      {s.activeTranches} active tranche(s){f.phone ? ` · ${f.phone}` : ''}
                      {s.mixedCurrency && ' · mixed currencies'}
                    </p>
                  </div>
                  {ctx.canWrite && (
                    <div className="flex gap-1">
                      <button type="button" className={iconBtn} title="Edit" onClick={() => setEditFin(f)}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" className={`${iconBtn} hover:text-red-600`} title="Delete" onClick={() => void removeFin(f)}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                  <dt className="text-slate-500">Total Principal Funded</dt>
                  <dd className="text-right tabular-nums">{fmtMoney(s.funded, c)}</dd>
                  <dt className="text-slate-500">Repaid Principal</dt>
                  <dd className="text-right tabular-nums">{fmtNum(s.repaidPrincipal)}</dd>
                  <dt className="font-semibold text-slate-800">Active Remaining Principal</dt>
                  <dd className="text-right font-bold tabular-nums text-teal-800">{fmtNum(s.remaining)}</dd>
                  <dt className="text-slate-500">Total Accrued Profit to Date</dt>
                  <dd className="text-right tabular-nums">{fmtNum(s.accrued)}</dd>
                  <dt className="text-slate-500">Repaid Profit</dt>
                  <dd className="text-right tabular-nums">{fmtNum(s.repaidProfit)}</dd>
                  <dt className="font-semibold text-slate-800">Net Unpaid Profit</dt>
                  <dd className={`text-right font-bold tabular-nums ${s.netUnpaid > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>{fmtNum(s.netUnpaid)}</dd>
                </dl>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <h2 className="flex items-center gap-2 font-semibold text-slate-800">
            <Layers className="h-4 w-4 text-teal-700" /> Tranches Breakdown <Badge tone="slate">{rows.length}</Badge>
          </h2>
          <div className="flex gap-2">
            <select className={`${inputCls} w-36`} value={statusF} onChange={(e) => setStatusF(e.target.value as '' | LifeStatus)}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="settled">Settled</option>
            </select>
            <button type="button" className={btnSecondary} onClick={() => setShowHistory((s) => !s)}>
              <CalendarClock className="h-4 w-4" /> {showHistory ? 'Hide' : 'Show'} Repayments
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                {['Financier', 'Reference', 'Funding Date', 'Original Amount', 'Remaining Principal', 'Rate %', 'Elapsed Days', 'Accrued Profit', 'Status', ''].map((h, i) => (
                  <th key={i} className={`${thCls} ${[3, 4, 5, 6, 7].includes(i) ? 'text-right' : ''}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-3 py-10 text-center text-sm text-slate-400">
                    No tranches match the current filters.
                  </td>
                </tr>
              )}
              {rows.map((t) => {
                const accrued = trancheAccrued(t, today);
                return (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className={`${tdCls} font-medium text-slate-800`}>{finById.get(t.financier_id)?.name ?? '—'}</td>
                    <td className={tdCls}>{t.reference || '—'}</td>
                    <td className={tdCls}>{fmtDate(t.funding_date)}</td>
                    <td className={`${tdCls} text-right tabular-nums`}>{fmtMoney(t.principal_amount, t.currency)}</td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums`}>{fmtNum(trancheRemaining(t))}</td>
                    <td className={`${tdCls} text-right tabular-nums`}>{t.profit_rate.toFixed(2)}%</td>
                    <td className={`${tdCls} text-right tabular-nums`}>{trancheElapsed(t, today)}</td>
                    <td
                      className={`${tdCls} text-right tabular-nums`}
                      title={`Frozen ${fmtNum(t.accrued_profit_frozen)} + live accrual since ${fmtDate(trancheAccrualStart(t))}`}
                    >
                      {fmtNum(accrued)}
                    </td>
                    <td className={tdCls}>
                      {t.status === 'active' ? <Badge tone="blue">active</Badge> : <Badge tone="green">settled {t.settled_at ? fmtDate(t.settled_at) : ''}</Badge>}
                    </td>
                    <td className={`${tdCls} text-right`}>
                      {ctx.canWrite && (
                        <div className="flex justify-end gap-1">
                          <button type="button" className={iconBtn} title="Edit" onClick={() => setEditTr(t)}>
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" className={`${iconBtn} hover:text-red-600`} title="Delete" onClick={() => void removeTr(t)}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {showHistory && (
          <div className="border-t border-slate-100">
            <h3 className="px-4 pt-3 text-sm font-semibold text-slate-700">Repayment History</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead>
                  <tr>
                    {['Date', 'Financier', 'Tranche', 'Type', 'Amount', 'Notes'].map((h) => (
                      <th key={h} className={`${thCls} ${h === 'Amount' ? 'text-right' : ''}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {repRows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-sm text-slate-400">
                        No repayments recorded.
                      </td>
                    </tr>
                  )}
                  {repRows.map((r) => {
                    const t = r.tranche_id ? trById.get(r.tranche_id) : undefined;
                    return (
                      <tr key={r.id}>
                        <td className={tdCls}>{fmtDate(r.repayment_date)}</td>
                        <td className={tdCls}>{finById.get(r.financier_id)?.name ?? '—'}</td>
                        <td className={tdCls}>{t ? t.reference || fmtDate(t.funding_date) : '—'}</td>
                        <td className={tdCls}>
                          <Badge tone={r.repayment_type === 'principal' ? 'teal' : 'amber'}>{r.repayment_type}</Badge>
                        </td>
                        <td className={`${tdCls} text-right tabular-nums`}>{fmtMoney(r.amount, t?.currency ?? 'SAR')}</td>
                        <td className={`${tdCls} max-w-[300px] truncate`}>{r.notes}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {editFin && <FinancierForm ctx={ctx} financier={editFin === 'new' ? null : editFin} onClose={() => setEditFin(null)} />}
      {editTr && (
        <TrancheForm
          ctx={ctx}
          tranche={editTr === 'new' ? null : editTr}
          financiers={financiers}
          hasRepayments={editTr !== 'new' && repayments.some((r) => r.tranche_id === editTr.id)}
          defaultFinancier={finF}
          onClose={() => setEditTr(null)}
        />
      )}
      {repay && <RepaymentModal ctx={ctx} financiers={financiers} tranches={tranches} repayments={repayments} defaultFinancier={finF} onClose={() => setRepay(false)} />}
    </div>
  );
}

function FinancierForm({ ctx, financier, onClose }: { ctx: Ctx; financier: Financier | null; onClose: () => void }) {
  const [name, setName] = useState(financier?.name ?? '');
  const [phone, setPhone] = useState(financier?.phone ?? '');
  const [rate, setRate] = useState(financier ? String(financier.default_profit_rate) : '');
  const [notes, setNotes] = useState(financier?.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Name is required.');
    setBusy(true);
    setError('');
    const rec = { company_id: ctx.companyId, name: name.trim(), phone: phone.trim() || null, default_profit_rate: num(rate), notes: notes.trim() || null };
    const res = financier ? await supabase.from(T.financiers).update(rec).eq('id', financier.id) : await supabase.from(T.financiers).insert(rec);
    setBusy(false);
    if (res.error) return setError(res.error.message);
    ctx.notify(financier ? 'Financier updated' : 'Financier added');
    void ctx.reload();
    onClose();
  };

  return (
    <Modal title={financier ? 'Edit Financier' : 'Add Financier'} icon={<Users className="h-5 w-5 text-teal-700" />} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Name *">
            <input required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        </div>
        <Field label="Phone">
          <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <Field label="Default Annual Profit Rate %" hint="Pre-fills new tranches (Actual/365)">
          <input type="number" step="0.0001" min="0" className={inputCls} value={rate} onChange={(e) => setRate(e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Notes">
            <textarea rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <ErrorText msg={error} />
          <FormActions busy={busy} onCancel={onClose} label={financier ? 'Save Changes' : 'Add Financier'} />
        </div>
      </form>
    </Modal>
  );
}

function TrancheForm({
  ctx,
  tranche,
  financiers,
  hasRepayments,
  defaultFinancier,
  onClose,
}: {
  ctx: Ctx;
  tranche: Tranche | null;
  financiers: Financier[];
  hasRepayments: boolean;
  defaultFinancier: string;
  onClose: () => void;
}) {
  const initialFin = tranche?.financier_id ?? (defaultFinancier || financiers[0]?.id || '');
  const [finId, setFinId] = useState(initialFin);
  const [reference, setReference] = useState(tranche?.reference ?? '');
  const [fundingDate, setFundingDate] = useState(tranche?.funding_date ?? todayISO());
  const [amount, setAmount] = useState(tranche ? String(tranche.principal_amount) : '');
  const [rate, setRate] = useState(tranche ? String(tranche.profit_rate) : String(financiers.find((f) => f.id === initialFin)?.default_profit_rate ?? ''));
  const [currency, setCurrency] = useState<Currency>(tranche?.currency ?? 'SAR');
  const [notes, setNotes] = useState(tranche?.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Once repayments exist, the math-critical fields are locked to keep accruals consistent.
  const locked = Boolean(tranche && hasRepayments);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const amt = round2(num(amount));
    if (!finId) return setError('Select a financier.');
    if (amt <= 0) return setError('Amount must be greater than zero.');
    if (tranche && amt < tranche.repaid_principal) return setError('Amount cannot be lower than the principal already repaid.');
    setBusy(true);
    setError('');
    const base = { company_id: ctx.companyId, financier_id: finId, reference: reference.trim() || null, currency, notes: notes.trim() || null };
    const res = tranche
      ? await supabase
          .from(T.tranches)
          .update(locked ? base : { ...base, funding_date: fundingDate, principal_amount: amt, profit_rate: num(rate) })
          .eq('id', tranche.id)
      : await supabase.from(T.tranches).insert({
          ...base,
          funding_date: fundingDate,
          principal_amount: amt,
          profit_rate: num(rate),
          repaid_principal: 0,
          accrued_profit_frozen: 0,
          last_calc_date: fundingDate,
          status: 'active',
        });
    setBusy(false);
    if (res.error) return setError(res.error.message);
    ctx.notify(tranche ? 'Tranche updated' : 'Tranche recorded');
    void ctx.reload();
    onClose();
  };

  return (
    <Modal title={tranche ? 'Edit Funding Tranche' : 'New Funding Tranche'} icon={<Wallet className="h-5 w-5 text-teal-700" />} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Financier *">
          <select
            className={inputCls}
            value={finId}
            onChange={(e) => {
              setFinId(e.target.value);
              if (!tranche) setRate(String(financiers.find((f) => f.id === e.target.value)?.default_profit_rate ?? ''));
            }}
          >
            {financiers.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Reference">
          <input className={inputCls} value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field label="Funding Date *">
          <input type="date" required disabled={locked} className={inputCls} value={fundingDate} onChange={(e) => setFundingDate(e.target.value)} />
        </Field>
        <Field label="Original Amount *">
          <input type="number" step="0.01" min="0" required disabled={locked} className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Annual Profit Rate %" hint="Actual/365, accrued daily">
          <input type="number" step="0.0001" min="0" disabled={locked} className={inputCls} value={rate} onChange={(e) => setRate(e.target.value)} />
        </Field>
        <Field label="Currency">
          <select className={inputCls} value={currency} disabled={locked} onChange={(e) => setCurrency(e.target.value as Currency)}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        {locked && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 sm:col-span-2">
            Date, amount, rate and currency are locked because repayments have been recorded against this tranche.
          </p>
        )}
        <div className="sm:col-span-2">
          <Field label="Notes">
            <textarea rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <ErrorText msg={error} />
          <FormActions busy={busy} onCancel={onClose} label={tranche ? 'Save Changes' : 'Record Tranche'} />
        </div>
      </form>
    </Modal>
  );
}

interface Allocation {
  tranche: Tranche;
  amount: number;
  frozenAdd: number; // principal only: profit locked in up to the repayment date
  settles: boolean;
}

function RepaymentModal({
  ctx,
  financiers,
  tranches,
  repayments,
  defaultFinancier,
  onClose,
}: {
  ctx: Ctx;
  financiers: Financier[];
  tranches: Tranche[];
  repayments: Repayment[];
  defaultFinancier: string;
  onClose: () => void;
}) {
  const withTranches = financiers.filter((f) => tranches.some((t) => t.financier_id === f.id));
  const [finId, setFinId] = useState(defaultFinancier && withTranches.some((f) => f.id === defaultFinancier) ? defaultFinancier : (withTranches[0]?.id ?? ''));
  const [trancheId, setTrancheId] = useState(''); // '' = auto FIFO
  const [type, setType] = useState<RepaymentType>('principal');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const finTranches = useMemo(
    () =>
      tranches
        .filter((t) => t.financier_id === finId)
        .sort((a, b) => a.funding_date.localeCompare(b.funding_date) || a.created_at.localeCompare(b.created_at)),
    [tranches, finId],
  );
  const profitPaidByTranche = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of repayments) if (r.repayment_type === 'profit' && r.tranche_id) m.set(r.tranche_id, (m.get(r.tranche_id) ?? 0) + r.amount);
    return m;
  }, [repayments]);
  /** Unpaid profit of a tranche as of the repayment date. */
  const unpaidProfit = useCallback((t: Tranche) => round2(trancheAccrued(t, date) - (profitPaidByTranche.get(t.id) ?? 0)), [date, profitPaidByTranche]);

  const eligible = useMemo(
    () => (type === 'principal' ? finTranches.filter((t) => t.status === 'active' && trancheRemaining(t) > 0) : finTranches.filter((t) => unpaidProfit(t) > 0.004)),
    [finTranches, type, unpaidProfit],
  );
  const capacity = round2(eligible.filter((t) => !trancheId || t.id === trancheId).reduce((s, t) => s + (type === 'principal' ? trancheRemaining(t) : unpaidProfit(t)), 0));
  const currency = (trancheId ? finTranches.find((t) => t.id === trancheId)?.currency : eligible[0]?.currency) ?? 'SAR';

  /** Builds the allocation plan (FIFO oldest first, or a single chosen tranche). */
  const plan = useMemo((): { allocations: Allocation[]; error: string } => {
    const amt = round2(num(amount));
    if (amt <= 0) return { allocations: [], error: '' };
    const pool = trancheId ? eligible.filter((t) => t.id === trancheId) : eligible;
    if (!pool.length) return { allocations: [], error: type === 'principal' ? 'No active principal to repay.' : 'No unpaid profit to repay.' };
    if (amt > capacity + 0.004) {
      return { allocations: [], error: `Amount exceeds the ${type === 'principal' ? 'remaining principal' : 'unpaid profit'} of ${fmtMoney(capacity, currency)}.` };
    }
    let left = amt;
    const out: Allocation[] = [];
    for (const t of pool) {
      if (left <= 0.004) break;
      const room = type === 'principal' ? trancheRemaining(t) : unpaidProfit(t);
      const take = round2(Math.min(room, left));
      if (take <= 0) continue;
      let frozenAdd = 0;
      let settles = false;
      if (type === 'principal') {
        const start = trancheAccrualStart(t);
        if (daysBetween(start, date) < 0) {
          return { allocations: [], error: `Repayment date is before the last profit calculation date (${fmtDate(start)}) of tranche ${t.reference || fmtDate(t.funding_date)}.` };
        }
        // Lock in profit earned on the OLD remaining principal from last_calc_date → repayment date.
        frozenAdd = round2((trancheRemaining(t) * t.profit_rate * daysBetween(start, date)) / 100 / 365);
        settles = round2(t.repaid_principal + take) >= t.principal_amount - 0.004;
      }
      out.push({ tranche: t, amount: take, frozenAdd, settles });
      left = round2(left - take);
    }
    return { allocations: out, error: '' };
  }, [amount, trancheId, eligible, capacity, type, unpaidProfit, date, currency]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!finId) return setError('Select a financier.');
    if (plan.error) return setError(plan.error);
    if (!plan.allocations.length) return setError('Enter an amount greater than zero.');
    if (daysBetween(todayISO(), date) > 0 && !window.confirm('The repayment date is in the future. Continue?')) return;
    setBusy(true);
    setError('');
    const done: string[] = [];
    for (const a of plan.allocations) {
      if (type === 'principal') {
        const repaid = round2(a.tranche.repaid_principal + a.amount);
        const { error: upErr } = await supabase
          .from(T.tranches)
          .update({
            accrued_profit_frozen: round2(a.tranche.accrued_profit_frozen + a.frozenAdd),
            last_calc_date: date,
            repaid_principal: Math.min(repaid, a.tranche.principal_amount),
            status: a.settles ? 'settled' : 'active',
            settled_at: a.settles ? date : null,
          })
          .eq('id', a.tranche.id);
        if (upErr) {
          setBusy(false);
          setError(`Failed on tranche ${a.tranche.reference || fmtDate(a.tranche.funding_date)}: ${upErr.message}${done.length ? ` (already applied: ${done.join(', ')})` : ''}`);
          void ctx.reload();
          return;
        }
      }
      const { error: insErr } = await supabase.from(T.repayments).insert({
        company_id: ctx.companyId,
        financier_id: finId,
        tranche_id: a.tranche.id,
        repayment_type: type,
        amount: a.amount,
        repayment_date: date,
        notes: notes.trim() || (plan.allocations.length > 1 ? 'Auto-allocated (FIFO)' : null),
        created_by: ctx.userId,
      });
      if (insErr) {
        setBusy(false);
        setError(`Tranche updated but the repayment log failed: ${insErr.message}. Please refresh and verify.`);
        void ctx.reload();
        return;
      }
      done.push(a.tranche.reference || fmtDate(a.tranche.funding_date));
    }
    setBusy(false);
    const settled = plan.allocations.filter((a) => a.settles).length;
    ctx.notify(`${type === 'principal' ? 'Principal' : 'Profit'} repayment recorded across ${plan.allocations.length} tranche(s)${settled ? ` · ${settled} settled` : ''}`);
    void ctx.reload();
    onClose();
  };

  return (
    <Modal title="Record Repayment" icon={<HandCoins className="h-5 w-5 text-teal-700" />} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Financier *">
            <select
              className={inputCls}
              value={finId}
              onChange={(e) => {
                setFinId(e.target.value);
                setTrancheId('');
              }}
            >
              {withTranches.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Repayment Type *">
            <div className="grid grid-cols-2 gap-2">
              {(['principal', 'profit'] as RepaymentType[]).map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => {
                    setType(t);
                    setTrancheId('');
                  }}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium ${type === t ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}
                >
                  {t === 'principal' ? 'Principal Repayment' : 'Profit Repayment'}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Tranche" hint="Leave on Auto to allocate FIFO to the oldest tranche first">
            <select className={inputCls} value={trancheId} onChange={(e) => setTrancheId(e.target.value)}>
              <option value="">Auto (FIFO — oldest first)</option>
              {eligible.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.reference || 'Tranche'} · {fmtDate(t.funding_date)} · {type === 'principal' ? `remaining ${fmtNum(trancheRemaining(t))}` : `unpaid profit ${fmtNum(unpaidProfit(t))}`} {t.currency}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Repayment Date *">
            <input type="date" required className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label={`Amount (${currency}) *`} hint={`Maximum: ${fmtMoney(capacity, currency)}`}>
            <div className="flex gap-2">
              <input type="number" step="0.01" min="0" required className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} />
              <button type="button" className={btnSecondary} onClick={() => setAmount(String(capacity))}>
                Max
              </button>
            </div>
          </Field>
          <Field label="Notes">
            <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>

        {plan.allocations.length > 0 && (
          <div className="rounded-xl border border-slate-200">
            <p className="border-b border-slate-100 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Allocation preview</p>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500">
                  <th className="px-3 py-1.5">Tranche</th>
                  <th className="px-3 py-1.5 text-right">Applied</th>
                  {type === 'principal' && <th className="px-3 py-1.5 text-right">Profit locked in</th>}
                  <th className="px-3 py-1.5">Result</th>
                </tr>
              </thead>
              <tbody>
                {plan.allocations.map((a) => (
                  <tr key={a.tranche.id} className="border-t border-slate-100">
                    <td className="px-3 py-1.5">
                      {a.tranche.reference || 'Tranche'} · {fmtDate(a.tranche.funding_date)}
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{fmtNum(a.amount)}</td>
                    {type === 'principal' && <td className="px-3 py-1.5 text-right tabular-nums">+{fmtNum(a.frozenAdd)}</td>}
                    <td className="px-3 py-1.5">
                      {type === 'profit' ? (
                        <Badge tone="amber">profit paid</Badge>
                      ) : a.settles ? (
                        <Badge tone="green">settled — accrual stops</Badge>
                      ) : (
                        <Badge tone="blue">remaining {fmtNum(trancheRemaining(a.tranche) - a.amount)}</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {type === 'principal' && (
              <p className="border-t border-slate-100 px-3 py-2 text-[11px] text-slate-500">
                Profit on the old remaining principal is frozen up to the repayment date, then accrual restarts on the reduced principal.
              </p>
            )}
          </div>
        )}
        <ErrorText msg={error || plan.error} />
        <FormActions busy={busy} onCancel={onClose} label="Record Repayment" />
      </form>
    </Modal>
  );
}

