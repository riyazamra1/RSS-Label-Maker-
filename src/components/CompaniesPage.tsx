import React, { useMemo, useState } from 'react';
import { Building2, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { CompanyProfile, CompanyRole, Product } from '../types';
import { generateId } from '../services/storage';

interface CompaniesPageProps {
  companies: CompanyProfile[];
  products: Product[];
  onSaveCompany: (company: CompanyProfile) => void;
  onDeleteCompany: (companyId: string) => void;
}

const ROLE_LABELS: Record<CompanyRole, string> = {
  import: 'Import By',
  distribute: 'Distributed By',
  both: 'Import By & Distributed By',
};

export const CompaniesPage: React.FC<CompaniesPageProps> = ({
  companies,
  products,
  onSaveCompany,
  onDeleteCompany,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [role, setRole] = useState<CompanyRole>('import');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | CompanyRole>('all');
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setRole('import');
    setName('');
    setAddress('');
    setPhone('');
  };

  const handleEdit = (c: CompanyProfile) => {
    setEditingId(c.id);
    setRole(c.role);
    setName(c.name);
    setAddress(c.address);
    setPhone(c.phone ?? '');
    setStatusMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setStatusMsg({ text: 'Company or person name is required.', isError: true });
      return;
    }
    if (!address.trim()) {
      setStatusMsg({ text: 'Full address is required for label output.', isError: true });
      return;
    }
    const now = new Date().toISOString();
    const existing = editingId ? companies.find((c) => c.id === editingId) : null;
    const record: CompanyProfile = {
      id: existing?.id ?? generateId('comp'),
      role,
      name: name.trim(),
      address: address.trim(),
      phone: phone.trim() || undefined,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    onSaveCompany(record);
    setStatusMsg({
      text: existing
        ? `Updated "${record.name}". Existing product-level overrides remain untouched.`
        : `Saved "${record.name}" to company records.`,
    });
    resetForm();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => {
      if (filterRole !== 'all' && c.role !== filterRole && c.role !== 'both') return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        (c.phone ?? '').toLowerCase().includes(q)
      );
    });
  }, [companies, search, filterRole]);

  const countUsage = (companyId: string) =>
    products.filter(
      (p) => p.importByCompanyId === companyId || p.distributedByCompanyId === companyId
    ).length;

  return (
    <div className="space-y-5">
      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
              {editingId ? 'EDIT COMPANY / PERSON RECORD' : 'ADD IMPORT BY / DISTRIBUTED BY RECORD'}
            </h3>
            <p className="text-xs text-[#77808C] dark:text-slate-400 mt-1">
              Saved records auto-populate name and full address when assigned to a product.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#F0F1F3] dark:bg-[#2E3440] text-xs font-medium text-[#20242B] dark:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Record Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as CompanyRole)}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            >
              <option value="import">Import By</option>
              <option value="distribute">Distributed By</option>
              <option value="both">Both (Import &amp; Distributed)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Company / Person Name <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Razeen Trading & Imports (Pvt) Ltd"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Contact Phone (optional)
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+94 11 234 5678"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Full Address <span className="text-red-600">*</span>
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="No. 142, Main Street, Pettah, Colombo 11, Sri Lanka"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#C69A43] hover:bg-[#b58b38] text-[#20242B] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'Update Record' : 'Save Record'}
          </button>
        </div>

        {statusMsg && (
          <div
            className={`mt-3 text-xs font-medium ${
              statusMsg.isError ? 'text-red-600 dark:text-red-400' : 'text-[#4E7B5C] dark:text-emerald-400'
            }`}
          >
            {statusMsg.text}
          </div>
        )}
      </form>

      {/* Saved Companies List */}
      <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] overflow-hidden">
        <div className="p-4 border-b border-[#E6E8EB] dark:border-[#2E3440] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F0F1F3] dark:bg-[#161920] rounded-lg self-start">
            {(['all', 'import', 'distribute'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterRole(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filterRole === tab
                    ? 'bg-white dark:bg-[#2A303B] text-[#20242B] dark:text-white shadow-xs'
                    : 'text-[#77808C] dark:text-slate-400 hover:text-[#20242B] dark:hover:text-white'
                }`}
              >
                {tab === 'all' ? 'All Records' : tab === 'import' ? 'Import By' : 'Distributed By'}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#77808C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company name or address..."
              className="w-full pl-9 pr-3 py-1.5 rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#77808C] dark:text-slate-400">
            <Building2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
            No saved Import By or Distributed By records match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E8EB] dark:border-[#2E3440] text-[11px] font-semibold text-[#77808C] dark:text-slate-400 bg-[#F9FAFB] dark:bg-[#252A34]">
                  <th className="py-2.5 px-4">Company / Person Name</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">Full Address</th>
                  <th className="py-2.5 px-4 text-right">Assigned Products</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E8EB] dark:divide-[#2E3440] text-sm">
                {filtered.map((c) => {
                  const usedCount = countUsage(c.id);
                  return (
                    <tr key={c.id} className="hover:bg-[#F9FAFB] dark:hover:bg-[#252A34]/50">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#20242B] dark:text-white">{c.name}</div>
                        {c.phone && (
                          <div className="text-xs text-[#77808C] dark:text-slate-400 tabular-nums">
                            {c.phone}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4A525E] dark:text-slate-300">
                        {ROLE_LABELS[c.role]}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4A525E] dark:text-slate-300 max-w-md">
                        {c.address}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs text-[#4A525E] dark:text-slate-300">
                        {usedCount}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEdit(c)}
                            className="p-1.5 rounded-md hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] text-[#4A525E] dark:text-slate-300 cursor-pointer"
                            title="Edit company record"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCompany(c.id)}
                            className="p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 cursor-pointer"
                            title="Delete company record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
