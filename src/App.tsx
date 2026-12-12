tsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Building2, CreditCard, Wallet, Plus, Trash2, CheckCircle2, Clock,
  AlertTriangle, Search, Filter, LogOut, Users, Shield, ChevronDown,
  RefreshCw, ArrowUpRight, DollarSign, Calendar, Layers, X, Check
} from 'lucide-react';

// ==========================================
// SUPABASE CLIENT INITIALIZATION
// ==========================================
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ==========================================
// TYPES & INTERFACES
// ==========================================
type Role = 'Admin' | 'Finance' | 'Viewer';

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

interface Payee {
  id: string;
  company_id: string;
  name: string;
}

interface PaymentCategory {
  id: string;
  company_id: string;
  name: string;
}

interface Payable {
  id: string;
  company_id: string;
  payee_id: string;
  category_id: string | null;
  due_date: string;
  total_amount: number;
  paid_amount: number;
  currency: string;
  description: string;
  status: 'Unpaid' | 'Partial' | 'Paid';
  is_recurring: boolean;
  recurring_interval: 'Monthly' | 'Quarterly' | 'Yearly' | null;
}

interface CreditFacility {
  id: string;
  company_id: string;
  lender_name: string;
  total_limit: number;
  admin_fee_rate: number;
  currency: string;
}

interface FacilityDrawdown {
  id: string;
  company_id: string;
  facility_id: string;
  grant_date: string;
  principal_amount: number;
  repayment_date: string;
  repayment_amount: number;
  is_repaid: boolean;
  notes: string;
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================
const formatCurrency = (amount: number, currency = 'SAR') => {
  return (
    new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount) + ` ${currency}`
  );
};

const getDaysRemaining = (dueDateStr: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDateStr);
  due.setHours(0, 0, 0, 0);
  const diffTime = due.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const getDaysBetween = (startStr: string, endStr: string) => {
  const start = new Date(startStr);
  const end = new Date(endStr);
  const diffTime = end.getTime() - start.getTime();
  return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
};

const getNextRecurringDate = (currentDue: string, interval: string | null) => {
  const date = new Date(currentDue);
  if (interval === 'Monthly') date.setMonth(date.getMonth() + 1);
  else if (interval === 'Quarterly') date.setMonth(date.getMonth() + 3);
  else if (interval === 'Yearly') date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().split('T')[0];
};

// ==========================================
// SEARCHABLE PAYEE SELECT COMPONENT
// ==========================================
function SearchablePayeeSelect({
  payees,
  selectedId,
  onSelect,
  onAddPayee,
  onDeletePayee,
  usedPayeeIds,
  canEdit,
}: {
  payees: Payee[];
  selectedId: string;
  onSelect: (id: string) => void;
  onAddPayee: (name: string) => Promise<string | null>;
  onDeletePayee: (id: string) => Promise<void>;
  usedPayeeIds: Set<string>;
  canEdit: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedPayee = payees.find((p) => p.id === selectedId);
  const filtered = payees.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase())
  );
  const exactMatch = payees.some(
    (p) => p.name.toLowerCase() === query.trim().toLowerCase()
  );

  const handleCreate = async () => {
    if (!query.trim()) return;
    setAdding(true);
    const newId = await onAddPayee(query.trim());
    setAdding(false);
    if (newId) {
      onSelect(newId);
      setQuery('');
      setOpen(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-left focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <span className={selectedPayee ? 'text-slate-900 font-medium' : 'text-slate-400'}>
          {selectedPayee ? selectedPayee.name : 'Select or add payee...'}
        </span>
        <ChevronDown className="w-4 h-4 text-slate-400" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search or type new payee..."
              className="w-full text-sm focus:outline-none"
              autoFocus
            />
          </div>

          <div className="max-h-48 overflow-y-auto divide-y divide-slate-50">
            {filtered.map((p) => {
              const isUsed = usedPayeeIds.has(p.id);
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between px-3 py-2 text-sm hover:bg-indigo-50 cursor-pointer ${
                    p.id === selectedId ? 'bg-indigo-50 font-semibold text-indigo-700' : 'text-slate-700'
                  }`}
                  onClick={() => {
                    onSelect(p.id);
                    setOpen(false);
                  }}
                >
                  <span>{p.name}</span>
                  {canEdit && !isUsed && (
                    <button
                      type="button"
                      title="Delete unused payee"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePayee(p.id);
                      }}
                      className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}

            {filtered.length === 0 && !query.trim() && (
              <div className="px-3 py-3 text-xs text-slate-400 text-center">
                No payees found. Type to add one.
              </div>
            )}
          </div>

          {canEdit && query.trim() && !exactMatch && (
            <div className="p-2 bg-slate-50 border-t border-slate-100">
              <button
                type="button"
                disabled={adding}
                onClick={handleCreate}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-md hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                {adding ? 'Adding...' : `Add "${query.trim()}"`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ==========================================
// MAIN APPLICATION COMPONENT
// ==========================================
export default function App() {
  // Auth & User State
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [authLoading, setAuthLoading] = useState(true);

  // Auth Form State
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authError, setAuthError] = useState('');

  // Navigation & UI Modals
  const [activeTab, setActiveTab] = useState<'payables' | 'facilities'>('payables');
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Domain Data State
  const [payees, setPayees] = useState<Payee[]>([]);
  const [categories, setCategories] = useState<PaymentCategory[]>([]);
  const [payables, setPayables] = useState<Payable[]>([]);
  const [facilities, setFacilities] = useState<CreditFacility[]>([]);
  const [drawdowns, setDrawdowns] = useState<FacilityDrawdown[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Accounts Payable Filters & Forms
  const [hidePaid, setHidePaid] = useState(true);
  const [searchPayable, setSearchPayable] = useState('');
  const [newPayeeId, setNewPayeeId] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newAmount, setNewAmount] = useState('');
Use code with caution.
const [newCurrency, setNewCurrency] = useState('SAR');
const [newDescription, setNewDescription] = useState('');
const [newIsRecurring, setNewIsRecurring] = useState(false);
const [newInterval, setNewInterval] = useState<'Monthly' | 'Quarterly' | 'Yearly'>('Monthly');
const [newCategoryName, setNewCategoryName] = useState('');
// Partial Payment Modal State
const [payingItem, setPayingItem] = useState<Payable | null>(null);
const [paymentInput, setPaymentInput] = useState('');
// Credit Facilities Forms
const [selectedFacilityId, setSelectedFacilityId] = useState('ALL');
const [showFacilityForm, setShowFacilityForm] = useState(false);
const [lenderName, setLenderName] = useState('');
const [totalLimit, setTotalLimit] = useState('');
const [adminFeeRate, setAdminFeeRate] = useState('');
const [facilityCurrency, setFacilityCurrency] = useState('SAR');
// Drawdown Form
const [drawFacilityId, setDrawFacilityId] = useState('');
const [grantDate, setGrantDate] = useState('');
const [principalAmount, setPrincipalAmount] = useState('');
const [repaymentDate, setRepaymentDate] = useState('');
const [repaymentAmount, setRepaymentAmount] = useState('');
const [drawNotes, setDrawNotes] = useState('');
// Admin Company Form
const [newCompName, setNewCompName] = useState('');
const [newCompCode, setNewCompCode] = useState('');
const notify = (msg: string, type: 'success' | 'error' = 'success') => {
setToast({ msg, type });
setTimeout(() => setToast(null), 3500);
};
// ==========================================
// AUTH & INITIAL PROFILE LOAD
// ==========================================
useEffect(() => {
supabase.auth.getSession().then(({ data: { session } }) => {
setSession(session);
if (session) loadUserContext(session.user.id);
else setAuthLoading(false);
});
const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
setSession(session);
if (session) loadUserContext(session.user.id);
else {
setProfile(null);
setAuthLoading(false);
}
});
return () => subscription.unsubscribe();
}, []);
const loadUserContext = async (userId: string) => {
setAuthLoading(true);
const { data: prof } = await supabase
.from('profiles')
.select('*')
.eq('id', userId)
.single();
if (prof) {
setProfile(prof);
const { data: comps } = await supabase.from('companies').select('*').order('name');
const companyList = comps || [];
setCompanies(companyList);
if (prof.company_id) {
setSelectedCompanyId(prof.company_id);
} else if (companyList.length > 0) {
setSelectedCompanyId(companyList[0].id);
}
if (prof.role === 'Admin') {
const { data: users } = await supabase.from('profiles').select('*').order('email');
setAllProfiles(users || []);
}
}
setAuthLoading(false);
};
// ==========================================
// FETCH COMPANY DATA
// ==========================================
useEffect(() => {
if (selectedCompanyId && profile) {
fetchCompanyData();
}
}, [selectedCompanyId, profile]);
const fetchCompanyData = async () => {
setDataLoading(true);
const [
{ data: payeesData },
{ data: catData },
{ data: payablesData },
{ data: facData },
{ data: drawData },
] = await Promise.all([
supabase.from('payees').select('').eq('company_id', selectedCompanyId).order('name'),
supabase.from('payment_categories').select('').eq('company_id', selectedCompanyId).order('name'),
supabase.from('payables').select('').eq('company_id', selectedCompanyId),
supabase.from('credit_facilities').select('').eq('company_id', selectedCompanyId).order('lender_name'),
supabase.from('facility_drawdowns').select('*').eq('company_id', selectedCompanyId).order('repayment_date', { ascending: true }),
]);
setPayees(payeesData || []);
setCategories(catData || []);
setPayables(payablesData || []);
setFacilities(facData || []);
setDrawdowns(drawData || []);
setDataLoading(false);
};
const canEdit = profile?.role === 'Admin' || profile?.role === 'Finance';
const isAdmin = profile?.role === 'Admin';
// ==========================================
// AUTH ACTIONS
// ==========================================
const handleAuth = async (e: React.FormEvent) => {
e.preventDefault();
setAuthError('');
if (isSignUp) {
const { error } = await supabase.auth.signUp({
email,
password,
options: { data: { full_name: fullName } },
});
if (error) setAuthError(error.message);
else notify('Account created! Please sign in or check your email if confirmation is enabled.');
} else {
const { error } = await supabase.auth.signInWithPassword({ email, password });
if (error) setAuthError(error.message);
}
};
const handleLogout = async () => {
await supabase.auth.signOut();
};
// ==========================================
// PAYEES & CATEGORIES ACTIONS
// ==========================================
const handleAddPayee = async (name: string): Promise<string | null> => {
if (!canEdit || !selectedCompanyId) return null;
const { data, error } = await supabase
.from('payees')
.insert({ company_id: selectedCompanyId, name })
.select()
.single();
if (error) {
notify(error.message, 'error');
return null;
}
setPayees((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
notify(Payee "${name}" added);
return data.id;
};
const handleDeletePayee = async (id: string) => {
if (!canEdit) return;
const { error } = await supabase.from('payees').delete().eq('id', id);
if (error) {
notify('Cannot delete payee linked to existing payables.', 'error');
return;
}
setPayees((prev) => prev.filter((p) => p.id !== id));
if (newPayeeId === id) setNewPayeeId('');
notify('Unused payee deleted');
};
const handleAddCategory = async (e: React.FormEvent) => {
e.preventDefault();
if (!canEdit || !newCategoryName.trim() || !selectedCompanyId) return;
const { data, error } = await supabase
.from('payment_categories')
.insert({ company_id: selectedCompanyId, name: newCategoryName.trim() })
.select()
.single();
if (error) {
notify(error.message, 'error');
return;
}
setCategories((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
setNewCategoryName('');
notify('Category added');
};
const handleDeleteCategory = async (id: string) => {
if (!canEdit) return;
const { error } = await supabase.from('payment_categories').delete().eq('id', id);
if (error) {
notify(error.message, 'error');
return;
}
setCategories((prev) => prev.filter((c) => c.id !== id));
if (newCategoryId === id) setNewCategoryId('');
notify('Category deleted');
};
// ==========================================
// ACCOUNTS PAYABLE ACTIONS
// ==========================================
const handleAddPayable = async (e: React.FormEvent) => {
e.preventDefault();
if (!canEdit || !newPayeeId || !newDueDate || !newAmount) {
notify('Please fill Payee, Due Date, and Amount.', 'error');
return;
}
const { data, error } = await supabase
.from('payables')
.insert({
company_id: selectedCompanyId,
payee_id: newPayeeId,
category_id: newCategoryId || null,
due_date: newDueDate,
total_amount: parseFloat(newAmount),
paid_amount: 0,
currency: newCurrency,
description: newDescription.trim(),
status: 'Unpaid',
is_recurring: newIsRecurring,
recurring_interval: newIsRecurring ? newInterval : null,
created_by: session?.user?.id,
})
.select()
.single();
if (error) {
notify(error.message, 'error');
return;
}
setPayables((prev) => [...prev, data]);
setNewAmount('');
setNewDescription('');
setNewIsRecurring(false);
notify('Payable added successfully');
};
const openPaymentModal = (item: Payable) => {
const remaining = Number(item.total_amount) - Number(item.paid_amount);
setPayingItem(item);
setPaymentInput(remaining.toFixed(2));
};
const handleRecordPayment = async (e: React.FormEvent) => {
e.preventDefault();
if (!canEdit || !payingItem) return;
const addPayment = parseFloat(paymentInput);
if (isNaN(addPayment) || addPayment <= 0) {
notify('Enter a valid payment amount.', 'error');
return;
}
const total = Number(payingItem.total_amount);
const updatedPaid = Math.min(total, Number(payingItem.paid_amount) + addPayment);
const newStatus: 'Unpaid' | 'Partial' | 'Paid' =
updatedPaid >= total ? 'Paid' : updatedPaid > 0 ? 'Partial' : 'Unpaid';
const { data, error } = await supabase
.from('payables')
.update({
paid_amount: updatedPaid,
status: newStatus,
updated_at: new Date().toISOString(),
})
.eq('id', payingItem.id)
.select()
.single();
if (error) {
notify(error.message, 'error');
return;
}
setPayables((prev) => prev.map((p) => (p.id === payingItem.id ? data : p)));
// Auto-generate next recurring payable when fully paid
if (newStatus === 'Paid' && payingItem.is_recurring && payingItem.recurring_interval) {
const nextDate = getNextRecurringDate(payingItem.due_date, payingItem.recurring_interval);
const { data: nextItem } = await supabase
.from('payables')
.insert({
company_id: payingItem.company_id,
payee_id: payingItem.payee_id,
category_id: payingItem.category_id,
due_date: nextDate,
total_amount: payingItem.total_amount,
paid_amount: 0,
currency: payingItem.currency,
description: payingItem.description,
status: 'Unpaid',
is_recurring: true,
recurring_interval: payingItem.recurring_interval,
created_by: session?.user?.id,
})
.select()
.single();
if (nextItem) {
setPayables((prev) => [...prev, nextItem]);
notify(Payment recorded & next ${payingItem.recurring_interval} schedule created (${nextDate}));
}
} else {
notify(newStatus === 'Paid' ? 'Marked as fully paid' : 'Partial payment recorded');
}
setPayingItem(null);
};
const handleDeletePayable = async (id: string) => {
if (!canEdit) return;
const { error } = await supabase.from('payables').delete().eq('id', id);
if (!error) {
setPayables((prev) => prev.filter((p) => p.id !== id));
notify('Payable deleted');
}
};
// ==========================================
// CREDIT FACILITIES & DRAWDOWNS ACTIONS
// ==========================================
const handleAddFacility = async (e: React.FormEvent) => {
e.preventDefault();
if (!canEdit || !lenderName.trim() || !totalLimit) return;
const { data, error } = await supabase
.from('credit_facilities')
.insert({
company_id: selectedCompanyId,
lender_name: lenderName.trim(),
total_limit: parseFloat(totalLimit),
admin_fee_rate: parseFloat(adminFeeRate || '0'),
currency: facilityCurrency,
})
.select()
.single();
if (error) {
notify(error.message, 'error');
return;
}
setFacilities((prev) => [...prev, data]);
setLenderName('');
setTotalLimit('');
setAdminFeeRate('');
setShowFacilityForm(false);
notify('Credit facility added');
};
const handleDeleteFacility = async (id: string) => {
if (!canEdit) return;
const { error } = await supabase.from('credit_facilities').delete().eq('id', id);
if (!error) {
setFacilities((prev) => prev.filter((f) => f.id !== id));
setDrawdowns((prev) => prev.filter((d) => d.facility_id !== id));
if (selectedFacilityId === id) setSelectedFacilityId('ALL');
notify('Credit facility removed');
}
};
const handleAddDrawdown = async (e: React.FormEvent) => {
e.preventDefault();
if (!canEdit || !drawFacilityId || !grantDate || !principalAmount || !repaymentDate || !repaymentAmount) {
notify('Please complete all drawdown fields.', 'error');
return;
}
const { data, error } = await supabase
.from('facility_drawdowns')
.insert({
company_id: selectedCompanyId,
facility_id: drawFacilityId,
grant_date: grantDate,
principal_amount: parseFloat(principalAmount),
repayment_date: repaymentDate,
repayment_amount: parseFloat(repaymentAmount),
is_repaid: false,
notes: drawNotes.trim(),
created_by: session?.user?.id,
})
.select()
.single();
if (error) {
notify(error.message, 'error');
return;
}
setDrawdowns((prev) => [...prev, data]);
setPrincipalAmount('');
setRepaymentAmount('');
setDrawNotes('');
notify('Facility drawdown recorded');
};
const handleToggleRepaid = async (draw: FacilityDrawdown) => {
if (!canEdit) return;
const nextStatus = !draw.is_repaid;
const { data, error } = await supabase
.from('facility_drawdowns')
.update({ is_repaid: nextStatus })
.eq('id', draw.id)
.select()
.single();
if (!error && data) {
setDrawdowns((prev) => prev.map((d) => (d.id === draw.id ? data : d)));
notify(
nextStatus
? 'Drawdown marked as repaid — Limit restored!'
: 'Drawdown reopened — Limit utilized'
);
}
};
const handleDeleteDrawdown = async (id: string) => {
if (!canEdit) return;
const { error } = await supabase.from('facility_drawdowns').delete().eq('id', id);
if (!error) {
setDrawdowns((prev) => prev.filter((d) => d.id !== id));
notify('Drawdown record deleted');
}
};
// ==========================================
// ADMIN MANAGEMENT ACTIONS
// ==========================================
const handleCreateCompany = async (e: React.FormEvent) => {
e.preventDefault();
if (!isAdmin || !newCompName.trim()) return;
const { data, error } = await supabase
.from('companies')
.insert({ name: newCompName.trim(), code: newCompCode.trim().toUpperCase() || null })
.select()
.single();
if (error) {
notify(error.message, 'error');
return;
}
setCompanies((prev) => [...prev, data]);
setNewCompName('');
setNewCompCode('');
notify('New company added');
};
const handleUpdateUserProfile = async (userId: string, role: Role, company_id: string | null) => {
if (!isAdmin) return;
const { error } = await supabase
.from('profiles')
.update({ role, company_id })
.eq('id', userId);
if (!error) {
setAllProfiles((prev) =>
prev.map((u) => (u.id === userId ? { ...u, role, company_id } : u))
);
if (userId === profile?.id) {
setProfile((prev) => (prev ? { ...prev, role, company_id } : null));
}
notify('User permissions updated');
}
};
// ==========================================
// COMPUTED METRICS & SORTING
// ==========================================
const usedPayeeIds = useMemo(() => new Set(payables.map((p) => p.payee_id)), [payables]);
const sortedFilteredPayables = useMemo(() => {
return payables
.filter((p) => (hidePaid ? p.status !== 'Paid' : true))
.filter((p) => {
if (!searchPayable.trim()) return true;
const payeeName = payees.find((x) => x.id === p.payee_id)?.name || '';
const catName = categories.find((x) => x.id === p.category_id)?.name || '';
const q = searchPayable.toLowerCase();
return (
payeeName.toLowerCase().includes(q) ||
catName.toLowerCase().includes(q) ||
(p.description || '').toLowerCase().includes(q)
);
})
.sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());
}, [payables, hidePaid, searchPayable, payees, categories]);
const facilitySummaries = useMemo(() => {
return facilities.map((fac) => {
const facDraws = drawdowns.filter((d) => d.facility_id === fac.id);
const activeUtilized = facDraws
.filter((d) => !d.is_repaid)
.reduce((sum, d) => sum + Number(d.principal_amount), 0);
const availableBalance = Number(fac.total_limit) - activeUtilized;
const totalProfitMargin = facDraws.reduce(
(sum, d) => sum + (Number(d.repayment_amount) - Number(d.principal_amount)),
0
);
return {
...fac,
activeUtilized,
availableBalance,
totalProfitMargin,
};
});
}, [facilities, drawdowns]);
const filteredDrawdowns = useMemo(() => {
return drawdowns.filter((d) =>
selectedFacilityId === 'ALL' ? true : d.facility_id === selectedFacilityId
);
}, [drawdowns, selectedFacilityId]);
// 30-Day Liquidity Coverage KPIs
const totalAvailableCredit = useMemo(
() => facilitySummaries.reduce((sum, f) => sum + Math.max(0, f.availableBalance), 0),
[facilitySummaries]
);
const next30DaysPayables = useMemo(() => {
return payables
.filter((p) => p.status !== 'Paid' && getDaysRemaining(p.due_date) <= 30)
.reduce((sum, p) => sum + (Number(p.total_amount) - Number(p.paid_amount)), 0);
}, [payables]);
const liquidityGap = totalAvailableCredit - next30DaysPayables;
// ==========================================
// RENDER: LOADING & AUTH SCREEN
// ==========================================
if (authLoading) {
return (



Loading Salaba Treasury...


);
}
if (!session) {
return (






Salaba Treasury
Accounts Payable & Credit Facilities Tracker
{authError && (

{authError}

)}
{isSignUp && (
Full Name
<input
type="text"
required
value={fullName}
onChange={(e) => setFullName(e.target.value)}
placeholder="Ahmed Khalifa"
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
/>

)}
Email Address
<input
type="email"
required
value={email}
onChange={(e) => setEmail(e.target.value)}
placeholder="name@company.com"
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
/>

Password
<input
type="password"
required
value={password}
onChange={(e) => setPassword(e.target.value)}
placeholder="••••••••"
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
/>


{isSignUp ? 'Create Account' : 'Sign In'}

<button
type="button"
onClick={() => {
setIsSignUp(!isSignUp);
setAuthError('');
}}
className="text-xs text-indigo-600 hover:underline font-medium"
>
{isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}


Developed by Ahmed Khalifa


);
}
// Unassigned non-admin state
if (!isAdmin && !profile?.company_id) {
return (



Account Pending Company Assignment
Your account ({profile?.email}) is active with {profile?.role} role. Please ask an Administrator to assign you to a company.
Sign Out



);
}
// ==========================================
// RENDER: MAIN TREASURY DASHBOARD
// ==========================================
return (

{/* Toast Notification */}
{toast && (
<div
className={fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white flex items-center gap-2 ${ toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600' }}
>
{toast.type === 'error' ?  : }
{toast.msg}

)}
{/* Top Navigation Header */}
Salaba Treasury & Payments



{profile?.role}

•
{profile?.full_name || profile?.email}


{/* Company Selector (Admins can switch across all companies) */}


{isAdmin ? (
<select
value={selectedCompanyId}
onChange={(e) => setSelectedCompanyId(e.target.value)}
className="bg-transparent text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none"
>
{companies.map((c) => (

{c.name}

))}

) : (

{companies.find((c) => c.id === selectedCompanyId)?.name || 'Company'}

)}
{isAdmin && (
<button
onClick={() => setShowAdminModal(true)}
className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium rounded-lg transition"
>

Admin Panel

)}
{/* Liquidity & 30-Day Coverage KPI Bar */}




TOTAL AVAILABLE CREDIT FACILITIES



{formatCurrency(totalAvailableCredit)}


Across {facilities.length} active banking facilities

UPCOMING PAYABLES (NEXT 30 DAYS)



{formatCurrency(next30DaysPayables)}


Includes overdue & due within 30 days

<div
className={p-4 rounded-xl border shadow-sm ${ liquidityGap >= 0 ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50/70 border-rose-200' }}
>

= 0 ? 'text-emerald-800' : 'text-rose-800'}>
30-DAY LIQUIDITY COVERAGE INDICATOR

{liquidityGap >= 0 ? (

) : (

)}

<div
className={mt-2 text-xl font-bold ${ liquidityGap >= 0 ? 'text-emerald-700' : 'text-rose-700' }}
>
{liquidityGap >= 0 ? '+' : ''}
{formatCurrency(liquidityGap)}

<div className={mt-1 text-xs ${liquidityGap >= 0 ? 'text-emerald-700' : 'text-rose-700'}}>
{liquidityGap >= 0
? 'Surplus credit limit covers all 30-day obligations'
: 'Shortfall: 30-day payables exceed available credit limits'}


{/* Module Navigation Tabs */}

<button
onClick={() => setActiveTab('payables')}
className={flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition ${ activeTab === 'payables' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800' }}
>

Accounts Payable

{payables.filter((p) => p.status !== 'Paid').length}

<button
onClick={() => setActiveTab('facilities')}
className={flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition ${ activeTab === 'facilities' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800' }}
>

Credit Facilities & Drawdowns

{facilities.length}



{/* Main Content Body /}

{dataLoading ? (
Loading financial records...
) : activeTab === 'payables' ? (
/ ==========================================
SECTION 1: ACCOUNTS PAYABLE
========================================== /

{/ Add New Payable Card */}
{canEdit && (




Schedule New Payment Obligation

<button
type="button"
onClick={() => setShowCategoryModal(true)}
className="text-xs text-indigo-600 hover:underline font-medium flex items-center gap-1"
>

Manage Categories

Payee / Beneficiary *
Category
<select
value={newCategoryId}
onChange={(e) => setNewCategoryId(e.target.value)}
className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
>
-- Select Category --
{categories.map((c) => (

{c.name}

))}

Due Date *
<input
type="date"
required
value={newDueDate}
onChange={(e) => setNewDueDate(e.target.value)}
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
/>
Amount *
<input
type="number"
step="0.01"
min="0.01"
required
value={newAmount}
onChange={(e) => setNewAmount(e.target.value)}
placeholder="0.00"
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
/>
Currency
<select
value={newCurrency}
onChange={(e) => setNewCurrency(e.target.value)}
className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
>
SAR
USD
EUR
AED

Description / Payment Statement
<input
type="text"
value={newDescription}
onChange={(e) => setNewDescription(e.target.value)}
placeholder="Invoice #1042, Monthly office lease, etc."
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
/>
{newIsRecurring && (
<select
value={newInterval}
onChange={(e) => setNewInterval(e.target.value as any)}
className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
>
Monthly
Quarterly
Yearly

)}
Add Payable




)}
{/* Payables Filter & Table */}




<input
type="text"
value={searchPayable}
onChange={(e) => setSearchPayable(e.target.value)}
placeholder="Filter by payee, category, or statement..."
className="w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
/>
{canEdit && Actions}
{sortedFilteredPayables.length === 0 ? (
) : (
sortedFilteredPayables.map((item) => {
const days = getDaysRemaining(item.due_date);
const payeeName = payees.find((p) => p.id === item.payee_id)?.name || 'Unknown';
const categoryName = categories.find((c) => c.id === item.category_id)?.name || '-';
const remaining = Number(item.total_amount) - Number(item.paid_amount);
// Alert badge styling
let alertClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
let alertText = ${days} days left;
if (item.status === 'Paid') {
alertClass = 'bg-slate-100 text-slate-500 border-slate-200';
alertText = 'Settled';
} else if (days < 0) {
alertClass = 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
alertText = Overdue by ${Math.abs(days)}d;
} else if (days === 0) {
alertClass = 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
alertText = 'Due Today';
} else if (days <= 7) {
alertClass = 'bg-amber-100 text-amber-800 border-amber-300 font-semibold';
alertText = ${days} days left;
}
return (
{canEdit && (
)}
);})
)}

Due Date	Countdown	Payee	Category	Statement	Total / Paid	Remaining	Status
No payables matching your filter.
		{payeeName}		{item.description || '-'}	{Number(item.paid_amount) > 0 && item.status !== 'Paid' && (
)}
	{formatCurrency(remaining, item.currency)}		

) : (
/* ==========================================
SECTION 2: CREDIT FACILITIES & DRAWDOWNS
========================================== /

{/ Credit Facilities Summary Table */}




Credit Facilities Summary by Lender
Click any lender row to filter drawdowns below
{canEdit && (
<button
onClick={() => setShowFacilityForm(!showFacilityForm)}
className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
>

New Facility

)}
{showFacilityForm && canEdit && (

Lender / Bank Name *
<input
type="text"
required
value={lenderName}
onChange={(e) => setLenderName(e.target.value)}
placeholder="Al Rajhi Bank, SNB..."
className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm"
/>

Total Facility Limit *
<input
type="number"
step="0.01"
required
value={totalLimit}
onChange={(e) => setTotalLimit(e.target.value)}
placeholder="5000000"
className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm"
/>

Admin Fee Rate (%)
<input
type="number"
step="0.001"
value={adminFeeRate}
onChange={(e) => setAdminFeeRate(e.target.value)}
placeholder="1.5"
className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm"
/>

Currency
<select
value={facilityCurrency}
onChange={(e) => setFacilityCurrency(e.target.value)}
className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm"
>
SAR
USD
EUR
AED




Save

<button
type="button"
onClick={() => setShowFacilityForm(false)}
className="px-3 py-1.5 bg-white border border-slate-300 text-slate-600 text-sm rounded-lg"
>
Cancel



)}
{canEdit && Action}
{facilitySummaries.length === 0 ? (
) : (
facilitySummaries.map((fac) => {
const isSelected = selectedFacilityId === fac.id;
const utilizationPct =
fac.total_limit > 0
? Math.min(100, Math.round((fac.activeUtilized / fac.total_limit) * 100))
: 0;
return (setSelectedFacilityId(isSelected ? 'ALL' : fac.id)}
className={cursor-pointer transition ${ isSelected ? 'bg-indigo-50/80' : 'hover:bg-slate-50' }}
{canEdit && (
)}
);})
)}

Lender Name	General Limit	Active Utilized	Available Balance	Admin Fee %	Total Profit Margin
No credit facilities configured yet.
	{formatCurrency(Number(fac.total_limit), fac.currency)}	{formatCurrency(fac.activeUtilized, fac.currency)}	{formatCurrency(fac.availableBalance, fac.currency)}	{Number(fac.admin_fee_rate).toFixed(2)}%	{formatCurrency(fac.totalProfitMargin, fac.currency)}	e.stopPropagation()}
>

{/* Record New Drawdown Form */}
{canEdit && facilities.length > 0 && (



Record New Facility Drawdown


Lender Facility *
<select
required
value={drawFacilityId}
onChange={(e) => setDrawFacilityId(e.target.value)}
className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
>
-- Select Lender --
{facilities.map((f) => (

{f.lender_name} ({f.currency})

))}

Grant Date *
<input
type="date"
required
value={grantDate}
onChange={(e) => setGrantDate(e.target.value)}
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
/>
Principal Amount *
<input
type="number"
step="0.01"
min="0.01"
required
value={principalAmount}
onChange={(e) => setPrincipalAmount(e.target.value)}
placeholder="1000000"
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
/>
Repayment Date *
<input
type="date"
required
value={repaymentDate}
onChange={(e) => setRepaymentDate(e.target.value)}
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
/>
Repayment Amount *
<input
type="number"
step="0.01"
min="0.01"
required
value={repaymentAmount}
onChange={(e) => setRepaymentAmount(e.target.value)}
placeholder="1025000"
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
/>
Add Drawdown




)}
{/* Drawdowns Table */}



Facility Drawdowns Schedule{' '}
{selectedFacilityId !== 'ALL' && (

({facilities.find((f) => f.id === selectedFacilityId)?.lender_name})

)}

{selectedFacilityId !== 'ALL' && (
<button
onClick={() => setSelectedFacilityId('ALL')}
className="text-xs text-indigo-600 hover:underline font-medium"
>
Show All Lenders

)}
{canEdit && Actions}
{filteredDrawdowns.length === 0 ? (
) : (
filteredDrawdowns.map((draw) => {
const fac = facilities.find((f) => f.id === draw.facility_id);
const currency = fac?.currency || 'SAR';
const profitMargin =
Number(draw.repayment_amount) - Number(draw.principal_amount);
const durationDays = getDaysBetween(draw.grant_date, draw.repayment_date);
return ({canEdit && (
)}
);})
)}

Lender	Grant Date	Principal	Repayment Date	Repayment Value	Profit Margin	Duration	Status
No drawdowns recorded for this selection.
{fac?.lender_name || 'Unknown'}
	{draw.grant_date}	{formatCurrency(Number(draw.principal_amount), currency)}	{draw.repayment_date}	{formatCurrency(Number(draw.repayment_amount), currency)}	{formatCurrency(profitMargin, currency)}			

)}
{/* Footer Signature */}

Salaba Treasury & Payments Tracker • Developed by Ahmed Khalifa
{/* ==========================================
MODAL: RECORD PARTIAL / FULL PAYMENT
========================================== */}
{payingItem && (



Record Payment
<button onClick={() => setPayingItem(null)} className="text-slate-400 hover:text-slate-600">


Payee:

{payees.find((p) => p.id === payingItem.payee_id)?.name}



Total Amount:

{formatCurrency(Number(payingItem.total_amount), payingItem.currency)}



Remaining Balance:

{formatCurrency(
Number(payingItem.total_amount) - Number(payingItem.paid_amount),
payingItem.currency
)}


Payment Amount ({payingItem.currency})
<input
type="number"
step="0.01"
min="0.01"
max={Number(payingItem.total_amount) - Number(payingItem.paid_amount)}
required
value={paymentInput}
onChange={(e) => setPaymentInput(e.target.value)}
className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
/>
Enter full remaining amount to settle completely, or a smaller value for partial payment.
<button
type="button"
onClick={() => setPayingItem(null)}
className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200"
>
Cancel


Confirm Payment





)}
{/* ==========================================
MODAL: MANAGE PAYMENT CATEGORIES
========================================== */}
{showCategoryModal && (



Manage Payment Categories
<button onClick={() => setShowCategoryModal(false)} className="text-slate-400 hover:text-slate-600">


<input
type="text"
required
value={newCategoryName}
onChange={(e) => setNewCategoryName(e.target.value)}
placeholder="New category name..."
className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
/>

Add

{categories.map((cat) => (

{cat.name}
<button
onClick={() => handleDeleteCategory(cat.id)}
className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50"
>



))}



)}
{/* ==========================================
MODAL: ADMIN PANEL (COMPANIES & USERS)
========================================== */}
{showAdminModal && isAdmin && (





System Administration (Companies & Roles)

<button onClick={() => setShowAdminModal(false)} className="text-slate-400 hover:text-slate-600">


{/* Add New Company */}

Add New Company

<input
type="text"
required
value={newCompName}
onChange={(e) => setNewCompName(e.target.value)}
placeholder="Company Name (e.g. Salaba Logistics)"
className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
/>
<input
type="text"
value={newCompCode}
onChange={(e) => setNewCompCode(e.target.value)}
placeholder="Code (e.g. SAL-LOG)"
className="w-full sm:w-36 px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
/>

Create


{/* Manage User Roles & Assignments */}


User Permissions & Company Access

{allProfiles.map((u) => (
))}

User	Role	Assigned Company		

)}

);
}
