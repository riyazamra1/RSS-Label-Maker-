import React from 'react';
import {
  ArrowRight,
  Building2,
  FileSpreadsheet,
  LayoutTemplate,
  Package,
  Palette,
  Plus,
  Printer,
} from 'lucide-react';
import {
  CompanyProfile,
  LabelTemplate,
  NavPage,
  Product,
  SheetLayoutSettings,
} from '../types';
import { calculateSheetLayout, getPaperDimensions } from '../services/layoutEngine';

interface DashboardPageProps {
  products: Product[];
  companies: CompanyProfile[];
  templates: LabelTemplate[];
  activeTemplate: LabelTemplate;
  sheetLayout: SheetLayoutSettings;
  onNavigate: (page: NavPage) => void;
  onOpenProductInDesigner: (productId: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  products,
  companies,
  templates,
  activeTemplate,
  sheetLayout,
  onNavigate,
  onOpenProductInDesigner,
}) => {
  const paper = getPaperDimensions(sheetLayout);
  const calc = calculateSheetLayout(sheetLayout);

  return (
    <div className="space-y-6">
      {/* RSS Dark Hero Banner */}
      <div className="rounded-xl bg-[#20242B] text-white p-7 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-[#323842]">
        <div className="max-w-2xl">
          <div className="text-[11px] font-bold tracking-[0.14em] text-[#D5AD5B]">
            WELCOME TO RSS LABEL MAKER
          </div>
          <h2 className="text-3xl font-bold tracking-tight mt-2 text-balance">
            Design. Arrange. Print.
          </h2>
          <p className="text-sm text-[#C4CAD2] mt-2 leading-relaxed">
            Create accurate multilingual product labels with Sinhala &amp; Tamil scripts,
            custom millimetre dimensions, nutrition panels, and 100% scale sheet printing.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('Designer')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C69A43] hover:bg-[#b58b38] text-[#20242B] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Label Designer
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('Products')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2E343E] hover:bg-[#3A414E] text-white font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </div>
        </div>
        <div className="hidden md:flex w-24 h-24 rounded-full bg-[#343A43] border border-[#464D59] items-center justify-center shrink-0">
          <span className="text-2xl font-bold text-[#D5AD5B] tracking-tight">RSS</span>
        </div>
      </div>

      {/* Workspace Overview */}
      <div>
        <div className="text-xs font-semibold tracking-wider text-[#77808C] dark:text-slate-400 mb-3">
          WORKSPACE OVERVIEW
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5">
            <div className="flex items-center justify-between text-[#77808C] dark:text-slate-400">
              <span className="text-[11px] font-semibold tracking-wide">PRODUCTS</span>
              <Package className="w-4 h-4" />
            </div>
            <div className="text-3xl font-bold text-[#20242B] dark:text-white mt-2 tabular-nums">
              {products.length}
            </div>
            <div className="text-xs text-[#77808C] dark:text-slate-400 mt-1">
              Saved in local workspace
            </div>
          </div>

          <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5">
            <div className="flex items-center justify-between text-[#77808C] dark:text-slate-400">
              <span className="text-[11px] font-semibold tracking-wide">ACTIVE TEMPLATE</span>
              <LayoutTemplate className="w-4 h-4" />
            </div>
            <div className="text-lg font-bold text-[#20242B] dark:text-white mt-3 truncate">
              {activeTemplate.name}
            </div>
            <div className="text-xs text-[#77808C] dark:text-slate-400 mt-1 tabular-nums">
              {activeTemplate.widthMm} × {activeTemplate.heightMm} mm · {templates.length} templates
            </div>
          </div>

          <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5">
            <div className="flex items-center justify-between text-[#77808C] dark:text-slate-400">
              <span className="text-[11px] font-semibold tracking-wide">PAPER PROFILE</span>
              <Printer className="w-4 h-4" />
            </div>
            <div className="text-2xl font-bold text-[#20242B] dark:text-white mt-2 tabular-nums">
              {sheetLayout.paperPreset}
            </div>
            <div className="text-xs text-[#77808C] dark:text-slate-400 mt-1 tabular-nums">
              {paper.widthMm} × {paper.heightMm} mm · {calc.valid ? `${calc.labelsPerSheet}/sheet` : 'Check fit'}
            </div>
          </div>

          <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5">
            <div className="flex items-center justify-between text-[#77808C] dark:text-slate-400">
              <span className="text-[11px] font-semibold tracking-wide">COMPANY RECORDS</span>
              <Building2 className="w-4 h-4" />
            </div>
            <div className="text-3xl font-bold text-[#20242B] dark:text-white mt-2 tabular-nums">
              {companies.length}
            </div>
            <div className="text-xs text-[#77808C] dark:text-slate-400 mt-1">
              Import By &amp; Distributed By profiles
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <div className="text-xs font-semibold tracking-wider text-[#77808C] dark:text-slate-400 mb-3">
          QUICK ACTIONS
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('Products')}
            className="flex items-center gap-3 p-4 rounded-lg bg-white dark:bg-[#1E222A] border border-[#E6E8EB] dark:border-[#2E3440] hover:border-[#C69A43] text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#F8F2E6] dark:bg-[#2A261D] text-[#98702B] dark:text-[#D5AD5B] flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#20242B] dark:text-white truncate">
                Add Product
              </div>
              <div className="text-xs text-[#77808C] dark:text-slate-400 truncate">
                Names, dates, pricing &amp; nutrition
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('Designer')}
            className="flex items-center gap-3 p-4 rounded-lg bg-white dark:bg-[#1E222A] border border-[#E6E8EB] dark:border-[#2E3440] hover:border-[#C69A43] text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#F8F2E6] dark:bg-[#2A261D] text-[#98702B] dark:text-[#D5AD5B] flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#20242B] dark:text-white truncate">
                Design Label
              </div>
              <div className="text-xs text-[#77808C] dark:text-slate-400 truncate">
                Edit layout, fonts &amp; dimensions
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('Print')}
            className="flex items-center gap-3 p-4 rounded-lg bg-white dark:bg-[#1E222A] border border-[#E6E8EB] dark:border-[#2E3440] hover:border-[#C69A43] text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#F8F2E6] dark:bg-[#2A261D] text-[#98702B] dark:text-[#D5AD5B] flex items-center justify-center shrink-0">
              <Printer className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#20242B] dark:text-white truncate">
                Print Labels
              </div>
              <div className="text-xs text-[#77808C] dark:text-slate-400 truncate">
                100% scale sheet preview &amp; PDF
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('Import')}
            className="flex items-center gap-3 p-4 rounded-lg bg-white dark:bg-[#1E222A] border border-[#E6E8EB] dark:border-[#2E3440] hover:border-[#C69A43] text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#F8F2E6] dark:bg-[#2A261D] text-[#98702B] dark:text-[#D5AD5B] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#20242B] dark:text-white truncate">
                Bulk Import
              </div>
              <div className="text-xs text-[#77808C] dark:text-slate-400 truncate">
                Excel &amp; CSV field mapping
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Products Table */}
      <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6E8EB] dark:border-[#2E3440] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#20242B] dark:text-white">
              Recent Products
            </h3>
            <p className="text-xs text-[#77808C] dark:text-slate-400 mt-0.5">
              Select a product to open directly in the Label Designer.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('Products')}
            className="text-xs font-semibold text-[#98702B] dark:text-[#D5AD5B] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            View all products
          </button>
        </div>
        {products.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-[#77808C] dark:text-slate-400">
              No products saved yet. Add your first product to preview and print labels.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('Products')}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C69A43] text-[#20242B] text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create First Product
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E8EB] dark:border-[#2E3440] text-[11px] font-semibold text-[#77808C] dark:text-slate-400 bg-[#F9FAFB] dark:bg-[#252A34]">
                  <th className="py-2.5 px-4">Product Name</th>
                  <th className="py-2.5 px-4">Sinhala / Tamil</th>
                  <th className="py-2.5 px-4">Batch</th>
                  <th className="py-2.5 px-4 text-right">M.R.P. (Rs.)</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E8EB] dark:divide-[#2E3440] text-sm">
                {products.slice(0, 5).map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-[#F9FAFB] dark:hover:bg-[#252A34]/60 transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#20242B] dark:text-white">
                        {p.englishName}
                      </div>
                      <div className="text-xs text-[#77808C] dark:text-slate-400">
                        {p.category}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#4A525E] dark:text-slate-300">
                      {[p.sinhalaName, p.tamilName].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-mono-tabular text-[#4A525E] dark:text-slate-300">
                      {p.printBatchOnPack ? 'Printed on Pack' : p.batch || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular font-medium text-[#20242B] dark:text-white">
                      {p.boxPrice || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenProductInDesigner(p.id)}
                        className="px-3 py-1.5 rounded-md bg-[#F0F1F3] dark:bg-[#2E3440] hover:bg-[#C69A43] hover:text-[#20242B] text-xs font-semibold text-[#20242B] dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Design
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
